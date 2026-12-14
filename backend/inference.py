
"""STAND-IN MODEL. Picks a class from the file name, like the frontend mock; it ignores the pixels.

Replace `predict` with the trained model. Keep the signature: return (crop, disease, confidence 0-1),
using names that exist in diseases.json.
"""
import json
import random
from pathlib import Path

from PIL import Image

DISEASES = json.loads((Path(__file__).parent / "diseases.json").read_text(encoding="utf-8"))


def predict(image: Image.Image, filename: str) -> tuple[str, str, float]:
    name = filename.lower()
    crops = [c for c in ("tomato", "potato", "corn") if c in name]
    candidates = [d for d in DISEASES if not crops or d["crop"].lower() in crops]
    if "healthy" in name:
        candidates = [d for d in candidates if d["is_healthy"]]
    choice = random.choice(candidates or DISEASES)
    low, high = (0.41, 0.62) if "uncertain" in name else (0.78, 0.98)
    return choice["crop"], choice["disease"], round(random.uniform(low, high), 4)
