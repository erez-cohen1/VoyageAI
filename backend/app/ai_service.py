"""Travel-photo tagging via Groq (Llama 4 Scout vision) through the Groq API.

History: earlier iterations ran tagging *locally* - first CLIP zero-shot
classification (whole-image similarity against a few category prompts, which
suffered from "scene dominance": a small subject in a big landscape scored
below threshold), then YOLOv8 object detection (only 80 COCO classes, no scene
awareness), then RAM++ multi-label tagging (accurate but ~3GB of weights that
pinned RAM and froze low-memory machines, and a keyword fold-down that still
mislabelled things - e.g. a pair of glasses folding into "People"). We also used
Google Gemini Flash, but its free tier was too stingy (~5 req/min and a very low
daily cap) for bulk-tagging real trips.

We now hand the whole image to a vision LLM (Llama 4 Scout, hosted on Groq) with
a strict prompt that asks for the 1-3 *dominant* album categories. The model
reasons about the core subject of the photo (a wide landscape with a tiny person
is Scenery, not People; a close-up coffee is Food & Drinks), which is exactly the
context the keyword approach lacked.

Cost/latency: before sending, the image is downscaled to <=768px and re-encoded
as JPEG (see `_MAX_DIMENSION`), then base64-encoded into a data URI - this keeps
both the request size (Groq caps base64 image requests at 4MB) and the per-image
token cost small. Groq's free tier for llama-4-scout allows 30 requests/minute,
30,000 tokens/minute, 1,000 requests/day, and 500,000 tokens/day. At ~1,540
tokens/image the token caps bind first: ~19 images/minute and ~324 images/day, so
callers must pace requests (the upload route tags photos in a background task with
rate limiting - see rate_limiter.py).

The API key is read from the `GROQ_API_KEY` environment variable (load it from
`backend/.env`; main.py calls `load_dotenv()` on startup). The client is built
lazily and cached as a module global behind a lock. Each call performs blocking
network + Pillow work, so route handlers must invoke `predict_categories` off
the event loop (the background task already runs in a worker thread).
"""

from __future__ import annotations

import base64
import io
import os
import threading

from groq import Groq
from PIL import Image, ImageOps

# Curated, travel-oriented album categories. This is the AI's exposed label set
# and also the gallery filter-pill order - it MUST stay in sync with
# `frontend/src/api.js` (CATEGORIES) and the icon/label maps in
# `frontend/src/ui.jsx`.
CATEGORIES = [
    "Scenery",
    "Beaches",
    "Architecture",
    "Cityscape",
    "People",
    "Food & Drinks",
    "Nightlife",
    "Performances",
    "Animals",
    "Transport",
]

# Lower-cased category -> canonical category, for tolerant matching of the
# model's reply (it may vary case or spacing).
_CATEGORY_BY_LOWER = {category.lower(): category for category in CATEGORIES}

# Returned when the model replies but none of its picks map onto a curated
# category (rare), so a photo is never left completely untagged.
_FALLBACK_CATEGORY = "Scenery"

# Llama 4 Scout is Groq's vision model; its free tier allows 30 RPM / 1,000 RPD /
# 30,000 TPM / 500,000 TPD (which the upload route paces against). Swap for another
# Groq vision model here if needed.
_GROQ_MODEL = "meta-llama/llama-4-scout-17b-16e-instruct"

# Downscale the longest edge to this before uploading - keeps the request small
# (Groq caps base64 image requests at 4MB) and, more importantly, keeps the
# per-image token cost low so more photos fit under the 6k tokens/minute cap,
# while leaving enough detail for the model to recognise the scene.
_MAX_DIMENSION = 768
_JPEG_QUALITY = 85

# The strict classification prompt. It pins the output to our label set, tells
# the model to judge by the dominant subject AND look for secondary elements
# (not incidental details), and asks for a single clean comma-separated line so
# the reply is trivial to parse. The People label is intentionally strict: it is
# applied only when a person/people are an *intended subject* of the shot, never
# for incidental, distant, blurry, or partial-body people that happen to be in
# the frame (this was the most common over-tagging case).
_PROMPT = (
    "You are an expert travel-photo classifier. Look at the photo and decide "
    "which of these album categories apply to it:\n\n"
    "Scenery, Beaches, Architecture, Cityscape, People, Food & Drinks, "
    "Nightlife, Performances, Animals, Transport\n\n"
    "Rules:\n"
    "- First identify the MOST dominant category - what the photo is mainly "
    "ABOUT, not tiny incidental details in it.\n"
    "  * A wide landscape or coastline with a small person in it is Scenery or "
    "Beaches, NOT People.\n"
    "  * Use Cityscape for general city/street/skyline views; use Architecture "
    "for a specific notable building, monument, or landmark.\n"
    "- The People category is STRICT. Apply People ONLY when one or more people "
    "are an INTENDED SUBJECT of the photo - a portrait, selfie, group photo, or "
    "someone deliberately posed, prominent, or looking at the camera. A person "
    "posing in front of a landmark or view still counts as People (tag People "
    "AND the landmark/scenery category).\n"
    "  * Do NOT apply People when people are merely incidental: small or distant "
    "figures, bystanders, passers-by or crowd in the background, blurry or "
    "out-of-focus people, or partial body parts (a hand, legs, the back of a "
    "head) that are not the subject. Glasses, sunglasses, a reflection, or a "
    "face on a sign or poster are also NOT People.\n"
    "  * If you are unsure whether the people are an intended subject, do NOT "
    "tag People.\n"
    "- THEN actively look for up to two more SECONDARY categories that also "
    "clearly apply, and include them too. Multi-category photos are common and "
    "you MUST report all of them - examples:\n"
    "  * A person posing on a beach -> Beaches, People\n"
    "  * Food or drinks on a table with a scenic view in the background -> "
    "Food & Drinks, Scenery (or Cityscape, etc.)\n"
    "  * A street performer in a city square -> Performances, Cityscape, "
    "People\n"
    "  * A plate of food at an outdoor cafe with people in the background -> "
    "Food & Drinks (the diners are incidental, so NOT People)\n"
    "- Only add a secondary category if it is clearly and visibly present in "
    "the photo - do not guess or pad the list.\n"
    "- Only use categories from the list above. Never invent new ones.\n\n"
    "Output format: respond with ONLY the chosen category names, comma-"
    "separated, ordered from most to least dominant, on a single line, and "
    "nothing else - no explanation, no punctuation besides the commas. "
    "Example: Food & Drinks, People"
)

# Lazily built + cached. The lock guards the one-time construction so concurrent
# callers don't race to build duplicate clients.
_client: Groq | None = None
_client_lock = threading.Lock()


def _get_client() -> Groq:
    global _client
    if _client is None:
        with _client_lock:
            if _client is None:
                api_key = os.getenv("GROQ_API_KEY")
                if not api_key:
                    raise RuntimeError(
                        "GROQ_API_KEY is not set. Add it to backend/.env "
                        "(get a free key at https://console.groq.com/keys)."
                    )
                _client = Groq(api_key=api_key)
    return _client


def _optimized_jpeg_bytes(image_path: str) -> bytes:
    """Open the image, apply EXIF orientation, downscale its longest edge to
    `_MAX_DIMENSION`, and return JPEG-encoded bytes - the small payload we send
    to Groq instead of the multi-MB original. Blocking Pillow work."""
    with Image.open(image_path) as image:
        image = ImageOps.exif_transpose(image)
        image = image.convert("RGB")
        image.thumbnail((_MAX_DIMENSION, _MAX_DIMENSION))
        buffer = io.BytesIO()
        image.save(buffer, "JPEG", quality=_JPEG_QUALITY, optimize=True)
    return buffer.getvalue()


def _match_category(piece: str) -> str | None:
    """Resolve one comma/newline-separated chunk of the reply to a category.
    Prefers an exact (case-insensitive) match; otherwise falls back to the first
    category name that appears as a substring, which tolerates the occasional
    stray word the model adds (e.g. "Here you go: Cityscape")."""
    lowered = piece.strip().lower()
    if not lowered:
        return None
    exact = _CATEGORY_BY_LOWER.get(lowered)
    if exact is not None:
        return exact
    for canonical_lower, canonical in _CATEGORY_BY_LOWER.items():
        if canonical_lower in lowered:
            return canonical
    return None


def _parse_categories(reply: str) -> list[str]:
    """Map the model's free-text reply onto our curated categories, *preserving
    the order it returned them* - the prompt asks for most-dominant first, and
    the frontend treats `categories[0]` as the photo's primary tag. Splits on
    commas/newlines, resolves each chunk, de-duplicates, and caps at three.
    Always returns at least one category (a generic fallback)."""
    ordered: list[str] = []
    for piece in reply.replace("\n", ",").split(","):
        canonical = _match_category(piece)
        if canonical is not None and canonical not in ordered:
            ordered.append(canonical)

    return ordered[:3] or [_FALLBACK_CATEGORY]


def predict_categories(image_path: str) -> list[str]:
    """Classify the travel photo at `image_path` into 1-3 curated album
    categories using Llama 4 Scout (Groq). Downscales the image, sends it with a
    strict prompt, and folds the reply onto `CATEGORIES`. Raises on a hard
    API/runtime error (the caller marks the photo's tagging as failed); otherwise
    always returns at least one category so a photo is never left untagged.

    Blocking (network + Pillow) - never call this on the asyncio event loop.
    """
    image_bytes = _optimized_jpeg_bytes(image_path)
    data_uri = "data:image/jpeg;base64," + base64.b64encode(image_bytes).decode()
    client = _get_client()

    response = client.chat.completions.create(
        model=_GROQ_MODEL,
        messages=[
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": _PROMPT},
                    {"type": "image_url", "image_url": {"url": data_uri}},
                ],
            }
        ],
        temperature=0.0,
        max_tokens=100,
    )

    return _parse_categories(response.choices[0].message.content or "")
