from pathlib import Path
from urllib.request import urlretrieve

folder = Path(__file__).parent / "models"
folder.mkdir(exist_ok=True)
for name in ("kokoro-v1.0.int8.onnx", "voices-v1.0.bin"):
    urlretrieve("https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/" + name, folder / name)
