# Face model attribution

The service downloads these models from the OpenCV Zoo project mirror at build time and verifies their SHA-256 checksums. Model weights are not committed to this repository.

- **YuNet**: `face_detection_yunet_2023mar.onnx`, MIT License. The OpenCV Zoo project documents YuNet and its MIT licensing in the [model directory](https://github.com/opencv/opencv_zoo/tree/main/models/face_detection_yunet).
- **SFace**: `face_recognition_sface_2021dec_int8.onnx`, Apache License 2.0. See the [OpenCV Zoo SFace model directory](https://github.com/opencv/opencv_zoo/tree/main/models/face_recognition_sface).

The original package also retains the upstream model notices and license files under `extensions/Mark-LVIII/models/face/`.
