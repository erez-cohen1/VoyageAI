"""Travel-photo tagging via Google Gemini (Gemini Flash) through Google AI Studio.

History: earlier iterations ran tagging *locally* - first CLIP zero-shot
classification (whole-image similarity against a few category prompts, which
suffered from "scene dominance": a small subject in a big landscape scored
below threshold), then YOLOv8 object detection (only 80 COCO classes, no scene
awareness), then RAM++ multi-label tagging (accurate but ~3GB of weights that
pinned RAM and froze low-memory machines, and a keyword fold-down that still
mislabelled things - e.g. a pair of glasses folding into "People").

We now hand the whole image to a vision LLM (Gemini Flash) with a strict prompt
that asks for the 1-3 *dominant* album categories. The model reasons about the
core subject of the photo (a wide landscape with a tiny person is Scenery, not
People; a close-up coffee is Food & Drinks), which is exactly the context the
keyword approach lacked.

Cost/latency: before sending, the image is downscaled to <=1024px and re-encoded
as JPEG (see `_MAX_DIMENSION`), so requests are small and fast regardless of the
original's resolution. The Gemini free tier allows 1,500 requests/day but only
15 requests/minute, so callers must pace requests (the upload route tags photos
in a background task with a fixed delay between calls - see main.py).

The API key is read from the `GEMINI_API_KEY` environment variable (load it from
`backend/.env`; main.py calls `load_dotenv()` on startup). The client is built
lazily and cached as a module global behind a lock. Each call performs blocking
network + Pillow work, so route handlers must invoke `predict_categories` off
the event loop (the background task already runs in a worker thread).
"""

from __future__ import annotations

import io
import os
import threading

from google import genai
from google.genai import types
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

# gemini-2.5-flash is fast, cheap, and its free tier allows 15 RPM /
# 1,500 RPD (which the upload route paces against). Swap for another Flash
# model here if needed.
_GEMINI_MODEL = "gemini-2.5-flash"

# Downscale the longest edge to this before uploading - keeps requests small
# and fast (and well under any request-size/timeout limits) while leaving more
# than enough detail for the model to recognise the scene.
_MAX_DIMENSION = 1024
_JPEG_QUALITY = 85

# The strict classification prompt. It pins the output to our label set, tells
# the model to judge by the dominant subject AND look for secondary elements
# (not incidental details), and asks for a single clean comma-separated line so
# the reply is trivial to parse.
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
    "  * Glasses, sunglasses, a reflection, or a face on a sign are NOT "
    "'People'. Use People only when one or more people are clearly a subject "
    "(a portrait, group, selfie, or someone prominent in the frame).\n"
    "  * Use Cityscape for general city/street/skyline views; use Architecture "
    "for a specific notable building, monument, or landmark.\n"
    "- THEN actively look for up to two more SECONDARY categories that also "
    "clearly apply, and include them too. Multi-category photos are common and "
    "you MUST report all of them - examples:\n"
    "  * A person standing on a beach -> Beaches, People\n"
    "  * Food or drinks on a table with a scenic view in the background -> "
    "Food & Drinks, Scenery (or Cityscape, etc.)\n"
    "  * A street performer in a city square -> Performances, Cityscape, "
    "People\n"
    "  * A plate of food at an outdoor cafe with people visible -> "
    "Food & Drinks, People\n"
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
_client: genai.Client | None = None
_client_lock = threading.Lock()


def _get_client() -> genai.Client:
    global _client
    if _client is None:
        with _client_lock:
            if _client is None:
                api_key = os.getenv("GEMINI_API_KEY")
                if not api_key:
                    raise RuntimeError(
                        "GEMINI_API_KEY is not set. Add it to backend/.env "
                        "(get a free key at https://aistudio.google.com/apikey)."
                    )
                _client = genai.Client(api_key=api_key)
    return _client


def _optimized_jpeg_bytes(image_path: str) -> bytes:
    """Open the image, apply EXIF orientation, downscale its longest edge to
    `_MAX_DIMENSION`, and return JPEG-encoded bytes - the small payload we send
    to Gemini instead of the multi-MB original. Blocking Pillow work."""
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
    categories using Gemini Flash. Downscales the image, sends it with a strict
    prompt, and folds the reply onto `CATEGORIES`. Raises on a hard API/runtime
    error (the caller marks the photo's tagging as failed); otherwise always
    returns at least one category so a photo is never left untagged.

    Blocking (network + Pillow) - never call this on the asyncio event loop.
    """
    image_bytes = _optimized_jpeg_bytes(image_path)
    client = _get_client()

    response = client.models.generate_content(
        model=_GEMINI_MODEL,
        contents=[
            types.Part.from_bytes(data=image_bytes, mime_type="image/jpeg"),
            _PROMPT,
        ],
        config=types.GenerateContentConfig(
            temperature=0.0,
            max_output_tokens=100,
            # gemini-2.5-flash "thinks" before answering by default, and those
            # thinking tokens are deducted from max_output_tokens - at the
            # default budget they consumed nearly the whole response, leaving
            # the actual answer truncated to a single word. This is a plain
            # classification task, so thinking adds latency/cost with no
            # benefit; disable it entirely.
            thinking_config=types.ThinkingConfig(thinking_budget=0),
        ),
    )

    return _parse_categories(response.text or "")
