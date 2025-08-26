from __future__ import annotations

from pathlib import Path
from typing import List, Dict, Tuple

import numpy as np  # type: ignore


YOLO_DIR = Path(__file__).resolve().parent.parent / "models" / "yolo"
CFG_PATH = YOLO_DIR / "yolov3-tiny.cfg"
WEIGHTS_PATH = YOLO_DIR / "yolov3-tiny.weights"
NAMES_PATH = YOLO_DIR / "coco.names"


def _load_classes() -> List[str]:
    if NAMES_PATH.exists():
        return [c.strip() for c in NAMES_PATH.read_text().splitlines() if c.strip()]
    # minimal fallback
    return [
        "person","bicycle","car","motorbike","aeroplane","bus","train","truck","boat","traffic light"
    ]


def model_available() -> bool:
    return CFG_PATH.exists() and WEIGHTS_PATH.exists()


def load_net():
    # Lazy import to avoid failing when OpenCV is unavailable
    import cv2  # type: ignore
    net = cv2.dnn.readNetFromDarknet(str(CFG_PATH), str(WEIGHTS_PATH))
    net.setPreferableBackend(cv2.dnn.DNN_BACKEND_OPENCV)
    net.setPreferableTarget(cv2.dnn.DNN_TARGET_CPU)
    layer_names = net.getLayerNames()
    output_layers = [layer_names[i - 1] for i in net.getUnconnectedOutLayers().flatten()]
    classes = _load_classes()
    return net, output_layers, classes


def run_yolo_on_frame(
    net, output_layers: List[str], classes: List[str], frame: np.ndarray, conf_threshold: float = 0.4, nms_threshold: float = 0.4
) -> List[Dict]:
    # Lazy import to avoid import errors if OpenCV is not installed at startup
    import cv2  # type: ignore
    (H, W) = frame.shape[:2]
    blob = cv2.dnn.blobFromImage(frame, 1/255.0, (416, 416), swapRB=True, crop=False)
    net.setInput(blob)
    layer_outputs = net.forward(output_layers)

    boxes: List[Tuple[int,int,int,int]] = []
    confidences: List[float] = []
    class_ids: List[int] = []

    for output in layer_outputs:
        for detection in output:
            scores = detection[5:]
            class_id = int(np.argmax(scores))
            confidence = float(scores[class_id])
            if confidence > conf_threshold:
                box = detection[0:4] * np.array([W, H, W, H])
                (centerX, centerY, width, height) = box.astype("int")
                x = int(centerX - (width / 2))
                y = int(centerY - (height / 2))
                boxes.append((x, y, int(width), int(height)))
                confidences.append(confidence)
                class_ids.append(class_id)

    idxs = cv2.dnn.NMSBoxes(boxes, confidences, conf_threshold, nms_threshold)
    detections: List[Dict] = []
    if len(idxs) > 0:
        for i in idxs.flatten():
            (x, y, w, h) = boxes[i]
            cls = classes[class_ids[i]] if class_ids[i] < len(classes) else str(class_ids[i])
            detections.append({
                "class": cls,
                "confidence": round(confidences[i], 3),
                "bbox": {
                    "x": max(0.0, x / float(W)),
                    "y": max(0.0, y / float(H)),
                    "w": min(1.0, w / float(W)),
                    "h": min(1.0, h / float(H)),
                },
            })
    return detections


