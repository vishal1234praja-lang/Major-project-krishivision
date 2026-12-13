"""
KrishiVision Saved CNN Inference Module
Loads trained Keras weights when available; explicitly raises or flags unavailable
status rather than returning random/hardcoded predictions.
"""

import json
from pathlib import Path
from typing import Dict, Any
import numpy as np
import tensorflow as tf
from preprocessing import preprocess_leaf_image

DEFAULT_MODEL_PATH = Path("ml/krishivision_cnn.keras")
CLASS_NAMES_PATH = Path("ml/class_names.json")


def predict_leaf_disease(
    image_path: str,
    model_path: Path = DEFAULT_MODEL_PATH,
    confidence_threshold: float = 0.60,
) -> Dict[str, Any]:
    if not model_path.exists():
        return {
            "status": "model_unavailable",
            "message": (
                f"Trained CNN model file not found at {model_path}. "
                "Run ml/train.py on the PlantVillage dataset or use the server Gemini Vision route."
            ),
        }

    class_names = json.loads(CLASS_NAMES_PATH.read_text())
    tensor, quality = preprocess_leaf_image(image_path)

    model = tf.keras.models.load_model(model_path)
    probs = model.predict(tensor, verbose=0)[0]
    best_idx = int(np.argmax(probs))
    confidence = float(probs[best_idx])
    raw_label = class_names[best_idx]

    crop_name, disease_name = (
        raw_label.split("___", 1) if "___" in raw_label else ("Unknown", raw_label)
    )
    disease_clean = disease_name.replace("_", " ").strip()
    is_healthy = disease_clean.lower() == "healthy"

    return {
        "status": "ok",
        "crop_name": crop_name.replace("_", " ").strip(),
        "predicted_disease": "Healthy Foliage" if is_healthy else disease_clean,
        "is_healthy": is_healthy,
        "confidence_pct": round(confidence * 100.0, 2),
        "low_confidence_warning": confidence < confidence_threshold,
        "image_quality": quality,
    }
