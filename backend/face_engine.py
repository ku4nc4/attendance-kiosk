import base64
import io
from typing import Optional

import numpy as np

try:
    import cv2
    from PIL import Image

    from insightface.app import FaceAnalysis

    _app = None
    IS_AVAILABLE = True

except ImportError:
    cv2 = None
    Image = None
    FaceAnalysis = None
    _app = None
    IS_AVAILABLE = False


def get_face_app():
    global _app
    if _app is None and IS_AVAILABLE:
        _app = FaceAnalysis(name="buffalo_l", providers=["CPUExecutionProvider"])
        _app.prepare(ctx_id=0)
    return _app


def detect_faces(image: np.ndarray) -> list[dict]:
    app = get_face_app()
    if app is None:
        return []
    faces = app.get(image)
    results = []
    for face in faces:
        results.append({
            "bbox": face.bbox.astype(float).tolist(),
            "det_score": float(face.det_score),
            "landmarks": face.landmark.astype(float).tolist() if face.landmark is not None else None,
        })
    return results


def get_embedding(image: np.ndarray) -> Optional[np.ndarray]:
    app = get_face_app()
    if app is None:
        return None
    faces = app.get(image)
    if not faces:
        return None
    return faces[0].embedding


def validate_quality(image: np.ndarray, blur_threshold: float = 50.0) -> tuple[bool, str]:
    app = get_face_app()
    if app is None:
        return False, "Face engine not available"
    faces = app.get(image)
    if not faces:
        return False, "No face detected"
    gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)
    laplacian_var = cv2.Laplacian(gray, cv2.CV_64F).var()
    if laplacian_var < blur_threshold:
        return False, f"Image too blurry (laplacian variance={laplacian_var:.2f})"
    return True, "OK"


def base64_to_image(b64_str: str) -> np.ndarray:
    if "," in b64_str:
        b64_str = b64_str.split(",", 1)[1]
    decoded = base64.b64decode(b64_str)
    buf = io.BytesIO(decoded)
    pil_image = Image.open(buf).convert("RGB")
    return np.array(pil_image)
