"""Local multi-label image tagging using YOLOv8 object detection.

Earlier iterations used CLIP zero-shot classification (whole-image similarity
against category prompts), which was prone to "scene dominance" — a person
who occupies a small fraction of a sweeping landscape would often score below
the "People" prompt's threshold simply due to their size in the frame, not
their absence.

YOLOv8 sidesteps this entirely: it detects discrete *objects* in the photo
(with bounding boxes), so a tiny person in a huge landscape is still a
detected "person", a wine glass on a table is still a detected "wine glass",
etc. We then translate each detected object class into one of our album
categories and de-duplicate, which naturally produces multi-tag results (a
person eating pizza next to their dog yields ["People", "Food", "Animals"]).

The model is loaded lazily (on first use) and cached as a module global. Its
weights (~6MB for the "nano"/"n" variant) are downloaded automatically by
`ultralytics` on first use and cached locally, so every run after that is
fully offline.
"""

from ultralytics import YOLO

MODEL_NAME = "yolov8n.pt"

CATEGORIES = ["Food & Drinks", "Animals", "Scenery", "People", "Architecture", "Live Performances"]

# Detections below this confidence are treated as noise. 0.25 is Ultralytics'
# own recommended default — a reasonable precision/recall balance for the
# nano model, which trades some accuracy for speed/size.
DETECTION_CONFIDENCE = 0.25

# Maps YOLOv8's 80 built-in COCO class names onto our five-to-seven album
# categories. Each YOLO class names a single physical object, so it can only
# point at one category here — but a *photo* still ends up multi-tagged
# because it typically contains several different detected objects (see
# predict_categories, which collects categories across every detection).
_CATEGORY_BY_YOLO_CLASS: dict[str, str] = {
    "person": "People",

    "dog": "Animals",
    "cat": "Animals",
    "bird": "Animals",
    "horse": "Animals",
    "sheep": "Animals",
    "cow": "Animals",
    "elephant": "Animals",
    "bear": "Animals",
    "zebra": "Animals",
    "giraffe": "Animals",

    "wine glass": "Food & Drinks",
    "cup": "Food & Drinks",
    "bottle": "Food & Drinks",

    "fork": "Food & Drinks",
    "knife": "Food & Drinks",
    "spoon": "Food & Drinks",
    "bowl": "Food & Drinks",
    "sandwich": "Food & Drinks",
    "orange": "Food & Drinks",
    "broccoli": "Food & Drinks",
    "carrot": "Food & Drinks",
    "hot dog": "Food & Drinks",
    "pizza": "Food & Drinks",
    "donut": "Food & Drinks",
    "cake": "Food & Drinks",
}

# "Scenery" isn't a physical object YOLO can detect, so it can't be driven by
# a class->category lookup the way the others are — and mapping incidental
# travel gear (backpack, umbrella, ...) onto it, as an earlier version did,
# just misfires on close-up shots of luggage or a coffee-table umbrella drink.
#
# Instead we treat "Scenery" as a *compositional* signal: a landscape,
# cityscape, or outdoor travel shot is one where the frame is dominated by
# the place itself rather than by any detected subject — even if a hiker,
# backpack, or stray dog appears small within it. YOLO already gives us each
# detection's bounding box "for free", so we sum their areas and compare to
# the frame area: when detected subjects cover only a sliver of the photo,
# the *background* is clearly the subject, and we tag it "Scenery" alongside
# whatever (small) subjects were also found. A photo with no detections at
# all trivially has zero coverage and is tagged "Scenery" too.
_SUBJECT_COVERAGE_THRESHOLD = 0.20

_FALLBACK_CATEGORY = "Scenery"

_model: YOLO | None = None


def _get_model() -> YOLO:
    global _model
    if _model is None:
        # Weights auto-download on first use (cached by ultralytics under its
        # own settings/cache directory) and run fully offline from then on.
        _model = YOLO(MODEL_NAME)
    return _model


def predict_categories(image_path: str) -> list[str]:
    """Run YOLOv8 object detection on the image at `image_path` and translate
    every detected object class into an album category, de-duplicating as we
    go (so ["People", "Food"] is returned once even if three people and two
    pizzas are detected). Detection order is preserved — Ultralytics returns
    boxes sorted by confidence — which keeps results stable and debuggable.
    Always returns at least one category (a generic "Scenery" fallback) so a
    photo is never left completely untagged.

    "Scenery" is additionally — and primarily — driven by frame composition:
    if the detected subjects only cover a small fraction of the photo (see
    `_SUBJECT_COVERAGE_THRESHOLD`), the place itself is the subject, so we tag
    it "Scenery" regardless of which (small) objects were also detected.
    """
    model = _get_model()
    results = model.predict(source=image_path, conf=DETECTION_CONFIDENCE, verbose=False)

    matches: list[str] = []
    subject_area = 0.0
    frame_area = 0.0
    for result in results:
        height, width = result.orig_shape
        frame_area += height * width
        for box in result.boxes:
            class_name = result.names[int(box.cls[0])]
            category = _CATEGORY_BY_YOLO_CLASS.get(class_name)
            if category and category not in matches:
                matches.append(category)

            x1, y1, x2, y2 = box.xyxy[0]
            subject_area += float((x2 - x1) * (y2 - y1))

    if frame_area and subject_area / frame_area < _SUBJECT_COVERAGE_THRESHOLD:
        if _FALLBACK_CATEGORY not in matches:
            matches.append(_FALLBACK_CATEGORY)

    return matches or [_FALLBACK_CATEGORY]
