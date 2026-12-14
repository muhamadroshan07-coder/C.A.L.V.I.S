from __future__ import annotations

import base64
import binascii
import os
import threading
from pathlib import Path

import cv2
import numpy as np

from settings import MODELS_DIR

YUNET_FILE = MODELS_DIR / 'face_detection_yunet_2023mar.onnx'
_SFACE_FILE = MODELS_DIR / 'face_recognition_sface_2021dec_int8.onnx'
MAX_IMAGE_BYTES = 1_200_000


class FaceInputError(ValueError):
    pass


class FaceEngine:
    """YuNet detection + SFace embeddings. Raw frames are only processed in memory."""

    def __init__(self) -> None:
        if not YUNET_FILE.is_file() or not _SFACE_FILE.is_file():
            raise RuntimeError('Face model files are missing. Run: python download_models.py')
        if not hasattr(cv2, 'FaceDetectorYN') or not hasattr(cv2, 'FaceRecognizerSF'):
            raise RuntimeError('Installed OpenCV build does not expose FaceDetectorYN / FaceRecognizerSF')

        self.detector = cv2.FaceDetectorYN.create(
            str(YUNET_FILE), '', (320, 320), 0.85, 0.3, 5000
        )
        self.recognizer = cv2.FaceRecognizerSF.create(str(_SFACE_FILE), '')
        self._lock = threading.Lock()

    @staticmethod
    def decode_image(encoded: str) -> np.ndarray:
        if encoded.startswith('data:'):
            try:
                encoded = encoded.split(',', 1)[1]
            except IndexError as exc:
                raise FaceInputError('Invalid camera image data') from exc
        try:
            raw = base64.b64decode(encoded, validate=True)
        except (binascii.Error, ValueError) as exc:
            raise FaceInputError('Image must be valid base64 JPEG data') from exc
        if not raw or len(raw) > MAX_IMAGE_BYTES:
            raise FaceInputError('Image is empty or too large; use a smaller camera frame')
        frame = cv2.imdecode(np.frombuffer(raw, dtype=np.uint8), cv2.IMREAD_COLOR)
        if frame is None:
            raise FaceInputError('Could not decode the camera image')
        height, width = frame.shape[:2]
        if width < 240 or height < 240:
            raise FaceInputError('Camera image is too small; move closer to the camera')
        scale = min(1.0, 1280.0 / max(width, height))
        if scale < 1.0:
            frame = cv2.resize(frame, (int(width * scale), int(height * scale)))
        return frame

    def analyze(self, encoded: str) -> tuple[np.ndarray, float]:
        frame = self.decode_image(encoded)
        height, width = frame.shape[:2]
        with self._lock:
            self.detector.setInputSize((width, height))
            _, faces = self.detector.detect(frame)
            if faces is None or len(faces) == 0:
                raise FaceInputError('No face detected. Center your face and improve the lighting.')
            if len(faces) != 1:
                raise FaceInputError('Show only one face to the camera.')
            face = faces[0].astype(np.float32)
            if float(face[-1]) < 0.85:
                raise FaceInputError('Face detection confidence is too low. Try brighter lighting.')

            # YuNet provides five landmarks: right eye, left eye, nose, and mouth corners.
            right_eye = face[4:6]
            left_eye = face[6:8]
            nose = face[8:10]
            eye_distance = float(np.linalg.norm(right_eye - left_eye))
            if eye_distance < 8:
                raise FaceInputError('Face is too small. Move closer to the camera.')
            eye_mid_x = float((right_eye[0] + left_eye[0]) / 2.0)
            yaw_proxy = float((nose[0] - eye_mid_x) / eye_distance)

            aligned = self.recognizer.alignCrop(frame, face[:-1])
            feature = self.recognizer.feature(aligned)
            vector = np.asarray(feature, dtype=np.float32).reshape(-1)
            norm = float(np.linalg.norm(vector))
            if norm <= 1e-8:
                raise FaceInputError('Could not create a face template. Please try again.')
            vector /= norm
            return vector, yaw_proxy
