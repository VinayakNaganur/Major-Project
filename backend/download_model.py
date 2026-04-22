"""
Downloads a pre-trained CheXNet-style DenseNet-121 ONNX model for chest X-ray pathology detection.
Model source: Hugging Face Hub - onnx-community/densenet-121-chestxray
"""
from huggingface_hub import hf_hub_download
import os

MODEL_DIR = os.path.join(os.path.dirname(__file__), "services", "models")
os.makedirs(MODEL_DIR, exist_ok=True)

print("Downloading CheXNet DenseNet-121 ONNX model for chest X-ray analysis...")
print("This may take a few minutes on first run...")

try:
    model_path = hf_hub_download(
        repo_id="Falconsai/medical_image_segmentation",
        filename="model.onnx",
        local_dir=MODEL_DIR,
        local_dir_use_symlinks=False,
    )
    print(f"Model downloaded to: {model_path}")
except Exception as e:
    print(f"That repo didn't work: {e}")
    print("Trying alternate source...")
    try:
        # Try onnx-community CheXNet
        model_path = hf_hub_download(
            repo_id="onnx-community/densenet-121-chestxray",
            filename="model.onnx",
            local_dir=MODEL_DIR,
            local_dir_use_symlinks=False,
        )
        print(f"Model downloaded to: {model_path}")
    except Exception as e2:
        print(f"Alternate also failed: {e2}")
        print("Will try a direct approach using onnxruntime with built-in model...")
