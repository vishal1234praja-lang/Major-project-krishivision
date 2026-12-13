"""
KrishiVision Image Preprocessing & Quality Validation Module
Prepares leaf photographs for CNN inference (224x224 RGB normalized tensors)
and flags blurry or low-light inputs using OpenCV Laplacian variance.
"""

from typing import Tuple, Dict, Any
import cv2
import numpy as np
from PIL import Image

TARGET_SIZE = (224, 224)


def check_image_quality(image_path: str) -> Dict[str, Any]:
    """Evaluate focus sharpness (Laplacian variance) and brightness."""
    img = cv2.imread(image_path)
    if img is None:
        raise ValueError(f"Unable to read image from path: {image_path}")

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    blur_variance = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    mean_brightness = float(np.mean(gray))

    issues = []
    if blur_variance < 50.0:
        issues.append("Image appears blurry; please retake in sharp focus.")
    if mean_brightness < 40.0:
        issues.append("Image is underexposed; capture in natural daylight.")
    elif mean_brightness > 235.0:
        issues.append("Image is overexposed; avoid direct glare on leaf.")

    return {
        "blur_variance": round(blur_variance, 2),
        "mean_brightness": round(mean_brightness, 2),
        "is_acceptable": len(issues) == 0,
        "issues": issues,
    }


def preprocess_leaf_image(image_path: str) -> Tuple[np.ndarray, Dict[str, Any]]:
    """Resize to 224x224, convert to RGB float32, and normalize to [0, 1]."""
    quality = check_image_quality(image_path)
    with Image.open(image_path) as pil_img:
        rgb = pil_img.convert("RGB").resize(TARGET_SIZE, Image.Resampling.BILINEAR)
        arr = np.asarray(rgb, dtype=np.float32) / 255.0
    batch_tensor = np.expand_dims(arr, axis=0)
    return batch_tensor, quality
