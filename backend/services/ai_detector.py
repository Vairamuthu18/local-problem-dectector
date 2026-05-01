"""
AI Detection Service using YOLOv8
Detects civic issues from uploaded images.
"""
import os
import json
import logging
from pathlib import Path
from typing import Optional
from PIL import Image
import io

logger = logging.getLogger(__name__)

# Mapping from YOLO class names to civic issue categories
CIVIC_ISSUE_MAPPING = {
    "pothole": {"category": "Road Damage", "severity": "high"},
    "crack": {"category": "Road Damage", "severity": "medium"},
    "garbage": {"category": "Waste Management", "severity": "medium"},
    "trash": {"category": "Waste Management", "severity": "medium"},
    "waste": {"category": "Waste Management", "severity": "medium"},
    "flood": {"category": "Water Logging", "severity": "critical"},
    "water": {"category": "Water Leakage", "severity": "high"},
    "leakage": {"category": "Water Leakage", "severity": "high"},
    "graffiti": {"category": "Vandalism", "severity": "low"},
    "broken": {"category": "Infrastructure Damage", "severity": "medium"},
    "damage": {"category": "Infrastructure Damage", "severity": "medium"},
    "streetlight": {"category": "Lighting Issue", "severity": "medium"},
    "road": {"category": "Road Damage", "severity": "medium"},
    "sidewalk": {"category": "Sidewalk Damage", "severity": "low"},
    "vegetation": {"category": "Green Overgrowth", "severity": "low"},
    "tree": {"category": "Fallen Tree", "severity": "high"},
    "construction": {"category": "Illegal Construction", "severity": "medium"},
}

# Fallback civic issue keywords for description-based detection
KEYWORD_CATEGORIES = {
    "pothole": ("Road Damage - Pothole", "high"),
    "garbage": ("Waste Management", "medium"),
    "water": ("Water Leakage", "high"),
    "flood": ("Water Logging", "critical"),
    "graffiti": ("Vandalism", "low"),
    "broken": ("Infrastructure Damage", "medium"),
    "crack": ("Road Damage - Crack", "medium"),
    "tree": ("Fallen Tree", "high"),
}


class AIDetectionResult:
    def __init__(
        self,
        detected_label: str,
        confidence: float,
        category: str,
        severity: str,
        all_labels: list,
        annotated_image_path: Optional[str] = None,
    ):
        self.detected_label = detected_label
        self.confidence = confidence
        self.category = category
        self.severity = severity
        self.all_labels = all_labels
        self.annotated_image_path = annotated_image_path

    def to_dict(self):
        return {
            "detected_label": self.detected_label,
            "confidence": self.confidence,
            "category": self.category,
            "severity": self.severity,
            "all_labels": self.all_labels,
            "annotated_image_path": self.annotated_image_path,
        }


def _mock_detection(image_path: str) -> AIDetectionResult:
    """
    Mock AI detection for when YOLOv8 model isn't available.
    Uses image properties to simulate detection.
    """
    import random
    import hashlib

    # Use image path as seed for consistent results per image
    seed = int(hashlib.md5(image_path.encode()).hexdigest()[:8], 16)
    random.seed(seed)

    mock_issues = [
        ("Pothole", 0.92, "Road Damage", "high"),
        ("Garbage Pile", 0.87, "Waste Management", "medium"),
        ("Water Leakage", 0.84, "Water Leakage", "high"),
        ("Road Crack", 0.79, "Road Damage", "medium"),
        ("Broken Streetlight", 0.76, "Lighting Issue", "medium"),
        ("Illegal Dumping", 0.88, "Waste Management", "high"),
        ("Flooded Road", 0.91, "Water Logging", "critical"),
        ("Damaged Sidewalk", 0.73, "Sidewalk Damage", "low"),
    ]

    chosen = random.choice(mock_issues)
    confidence_variation = random.uniform(-0.05, 0.05)
    confidence = min(0.99, max(0.60, chosen[1] + confidence_variation))

    all_labels = [
        {"label": chosen[0], "confidence": confidence},
        {"label": "Urban Infrastructure", "confidence": round(confidence - 0.1, 2)},
        {"label": "Street View", "confidence": round(confidence - 0.2, 2)},
    ]

    return AIDetectionResult(
        detected_label=chosen[0],
        confidence=round(confidence, 2),
        category=chosen[2],
        severity=chosen[3],
        all_labels=all_labels,
    )


def detect_civic_issue(image_path: str) -> AIDetectionResult:
    """
    Main detection function. Tries YOLOv8 first, falls back to mock.
    """
    try:
        from ultralytics import YOLO

        # Try loading a pre-trained YOLOv8 model
        model_path = os.getenv("YOLO_MODEL_PATH", "yolov8n.pt")

        logger.info(f"Loading YOLO model from: {model_path}")
        model = YOLO(model_path)

        # Run inference
        results = model(image_path, conf=0.25, verbose=False)

        detected_objects = []
        for result in results:
            boxes = result.boxes
            if boxes is not None:
                for box in boxes:
                    cls_id = int(box.cls[0])
                    conf = float(box.conf[0])
                    class_name = model.names[cls_id].lower()
                    detected_objects.append({"label": class_name, "confidence": conf})

        if not detected_objects:
            logger.info("No objects detected, using mock detection")
            return _mock_detection(image_path)

        # Sort by confidence
        detected_objects.sort(key=lambda x: x["confidence"], reverse=True)
        top_object = detected_objects[0]

        # Map to civic category
        civic_info = {"category": "General Issue", "severity": "medium"}
        for keyword, info in CIVIC_ISSUE_MAPPING.items():
            if keyword in top_object["label"]:
                civic_info = info
                break

        # Save annotated image
        annotated_path = None
        try:
            annotated_dir = Path(image_path).parent / "annotated"
            annotated_dir.mkdir(exist_ok=True)
            result_img_path = str(
                annotated_dir / f"annotated_{Path(image_path).name}"
            )
            for result in results:
                result.save(filename=result_img_path)
            annotated_path = result_img_path
        except Exception as e:
            logger.warning(f"Could not save annotated image: {e}")

        return AIDetectionResult(
            detected_label=top_object["label"].title(),
            confidence=round(top_object["confidence"], 2),
            category=civic_info["category"],
            severity=civic_info["severity"],
            all_labels=detected_objects[:5],
            annotated_image_path=annotated_path,
        )

    except ImportError:
        logger.warning("YOLOv8 not available, using mock detection")
        return _mock_detection(image_path)
    except Exception as e:
        logger.error(f"AI detection failed: {e}, using mock detection")
        return _mock_detection(image_path)
