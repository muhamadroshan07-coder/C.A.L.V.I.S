from __future__ import annotations

import hashlib
import os
import urllib.request
from pathlib import Path

MODELS_DIR = Path(os.getenv('FACE_MODELS_DIR', Path(__file__).with_name('models')))
MODELS_DIR.mkdir(parents=True, exist_ok=True)

MODELS = {
    'face_detection_yunet_2023mar.onnx': {
        'url': 'https://huggingface.co/opencv/opencv_zoo/resolve/main/models/face_detection_yunet/face_detection_yunet_2023mar.onnx',
        'sha256': '8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4',
    },
    'face_recognition_sface_2021dec_int8.onnx': {
        'url': 'https://huggingface.co/opencv/opencv_zoo/resolve/main/models/face_recognition_sface/face_recognition_sface_2021dec_int8.onnx',
        'sha256': '2b0e941e6f16cc048c20aee0c8e31f569118f65d702914540f7bfdc14048d78a',
    },
}


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open('rb') as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b''):
            digest.update(chunk)
    return digest.hexdigest()


def fetch(name: str, metadata: dict[str, str]) -> None:
    destination = MODELS_DIR / name
    if destination.exists() and sha256(destination) == metadata['sha256']:
        print(f'{name}: already present and verified')
        return

    temporary = destination.with_suffix(destination.suffix + '.part')
    request = urllib.request.Request(
        metadata['url'], headers={'User-Agent': 'CALVIS-FaceAuth/1.0'}
    )
    print(f'Downloading {name} from the OpenCV model mirror...')
    with urllib.request.urlopen(request, timeout=90) as response, temporary.open('wb') as output:
        total = 0
        while True:
            chunk = response.read(1024 * 1024)
            if not chunk:
                break
            total += len(chunk)
            if total > 25 * 1024 * 1024:
                raise RuntimeError(f'{name} exceeded the expected download size')
            output.write(chunk)

    actual = sha256(temporary)
    if actual != metadata['sha256']:
        temporary.unlink(missing_ok=True)
        raise RuntimeError(f'SHA-256 verification failed for {name}')
    temporary.replace(destination)
    print(f'{name}: downloaded and SHA-256 verified')


if __name__ == '__main__':
    for model_name, model_info in MODELS.items():
        fetch(model_name, model_info)
    print(f'Face models are ready in {MODELS_DIR}')
