"""
Instadex Model Weight Manager
==============================
Downloads and initializes all model weights required by the ML pipeline.

Chest X-ray : Real pre-trained DenseNet121 via torchxrayvision (NIH ChestX-ray14)
Head CT     : Initialized DenseNet121 architecture (ready for fine-tuning)
Brain MRI   : Initialized EfficientNet-B0 architecture (ready for fine-tuning)
Modality    : Initialized MobileNetV2 architecture (ready for fine-tuning)

Run once:
    python download_model.py
"""

import sys
import io
if sys.stdout.encoding and sys.stdout.encoding.lower() != 'utf-8':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8', errors='replace')

import os
import torch
import torch.nn as nn
import argparse

BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR  = os.path.join(BACKEND_DIR, "models")

PATHS = {
    "xray"     : os.path.join(MODELS_DIR, "xray",               "chest_xray.pth"),
    "ct"       : os.path.join(MODELS_DIR, "ct",                 "head_ct.pth"),
    "mri"      : os.path.join(MODELS_DIR, "mri",                "brain_mri.pth"),
    "modality" : os.path.join(MODELS_DIR, "modality_classifier", "modality.pth"),
}

# ---------------------------------------------------------------------------
# Architecture definitions (must mirror ml_service.py exactly)
# ---------------------------------------------------------------------------
class _ModalityCNN(nn.Module):
    def __init__(self):
        super().__init__()
        import torchvision.models as M
        self.base = M.mobilenet_v2(weights=None)
        self.base.classifier[1] = nn.Linear(self.base.last_channel, 3)  # xray/ct/mri
    def forward(self, x):
        return self.base(x)

class _ChestXrayAdapter(nn.Module):
    """
    Thin adapter that re-maps 18 torchxrayvision pathology outputs
    to our 4-class format: Normal, Pneumonia, Infiltration, Pleural Effusion.
    Weights saved here are the adapter layer only; base xrv weights are
    loaded separately via torchxrayvision at runtime.
    """
    def __init__(self):
        super().__init__()
        # Indices in xrv DenseNet output (densenet121-res224-all):
        # 0  Atelectasis, 1  Cardiomegaly, 2  Consolidation, 3  Edema,
        # 4  Effusion,    5  Emphysema,    6  Fibrosis,
        # 7  Hernia,      8  Infiltration, 9  Mass,
        # 10 Nodule,      11 Pleural_Thickening,
        # 12 Pneumonia,   13 Pneumothorax, 14 No Finding ... depends on variant
        # We keep the adapter simple — linear from 18 → 4
        self.fc = nn.Linear(18, 4)   # Normal / Pneumonia / Infiltration / Effusion
    def forward(self, x):
        return self.fc(x)

class _HeadCTDenseNet(nn.Module):
    def __init__(self):
        super().__init__()
        import torchvision.models as M
        self.base = M.densenet121(weights=None)
        # 4 classes: Normal, Epidural, Subdural, Subarachnoid (RSNA)
        self.base.classifier = nn.Linear(self.base.classifier.in_features, 4)
    def forward(self, x):
        return self.base(x)

class _BrainMRIEfficientNet(nn.Module):
    def __init__(self):
        super().__init__()
        import torchvision.models as M
        self.base = M.efficientnet_b0(weights=None)
        # 4 classes: Normal, Glioma, Meningioma, Pituitary Tumor
        self.base.classifier[1] = nn.Linear(self.base.classifier[1].in_features, 4)
    def forward(self, x):
        return self.base(x)

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def _ensure_dir(path: str):
    os.makedirs(os.path.dirname(path), exist_ok=True)

def _save_initialized(model: nn.Module, path: str):
    _ensure_dir(path)
    torch.save(model.state_dict(), path)
    size_mb = os.path.getsize(path) / (1024 * 1024)
    print(f"  [OK] Saved initialized weights -> {os.path.relpath(path, BACKEND_DIR)} ({size_mb:.1f} MB)")

def _verify_load(model: nn.Module, path: str) -> bool:
    try:
        model.load_state_dict(torch.load(path, map_location="cpu"), strict=True)
        print(f"  [OK] Verified load -> {os.path.basename(path)}")
        return True
    except Exception as e:
        print(f"  [FAIL] Load verification failed for {path}: {e}")
        return False

# ---------------------------------------------------------------------------
# Step 1 — Chest X-ray  (torchxrayvision real weights + adapter)
# ---------------------------------------------------------------------------
def setup_xray(force=False):
    print("\n=== Chest X-ray Model ===")
    if os.path.exists(PATHS["xray"]) and not force:
        print(f"  [SKIP] {PATHS['xray']} already exists.")
        return
    try:
        import torchxrayvision as xrv
        print("  Downloading torchxrayvision DenseNet121 weights (NIH ChestX-ray14)...")
        print("  (This downloads ~100 MB on first run and caches in ~/.torchxrayvision)")
        model = xrv.models.DenseNet(weights="densenet121-res224-all")
        model.eval()
        print("  [OK] torchxrayvision DenseNet121 loaded successfully.")

        # Save the adapter (re-mapping layer) + a flag that xrv base is in use
        adapter = _ChestXrayAdapter()
        _ensure_dir(PATHS["xray"])
        checkpoint = {
            "mode"          : "torchxrayvision",           # signals ml_service to use xrv directly
            "xrv_weights"   : "densenet121-res224-all",    # which xrv checkpoint to load
            "adapter_state" : adapter.state_dict(),        # 18→4 adapter weights
        }
        torch.save(checkpoint, PATHS["xray"])
        size_mb = os.path.getsize(PATHS["xray"]) / (1024 * 1024)
        print(f"  [OK] Saved X-ray checkpoint -> models/xray/chest_xray.pth ({size_mb:.2f} MB)")
    except ImportError:
        print("  [WARN] torchxrayvision not installed. Falling back to initialized DenseNet121.")
        _save_xray_fallback()
    except Exception as e:
        print(f"  [WARN] torchxrayvision download failed ({e}). Falling back to initialized weights.")
        _save_xray_fallback()

def _save_xray_fallback():
    """
    If torchxrayvision is unavailable, saves an initialized DenseNet121 adapter.
    Predictions will not be clinically meaningful until fine-tuned on chest X-ray data.
    """
    import torchvision.models as M
    base = M.densenet121(weights="DEFAULT")  # ImageNet pre-trained
    base.classifier = nn.Linear(base.classifier.in_features, 4)
    checkpoint = {
        "mode"       : "standalone",
        "state_dict" : base.state_dict(),
    }
    _ensure_dir(PATHS["xray"])
    torch.save(checkpoint, PATHS["xray"])
    size_mb = os.path.getsize(PATHS["xray"]) / (1024 * 1024)
    print(f"  [OK] Saved fallback X-ray checkpoint -> models/xray/chest_xray.pth ({size_mb:.1f} MB)")

# ---------------------------------------------------------------------------
# Step 2 — Head CT  (DenseNet121, initialized)
# ---------------------------------------------------------------------------
def setup_ct(force=False):
    print("\n=== Head CT Model ===")
    if os.path.exists(PATHS["ct"]) and not force:
        print(f"  [SKIP] {PATHS['ct']} already exists.")
        return
    try:
        import torchvision.models as M
        print("  Downloading ImageNet DenseNet121 weights for CT backbone...")
        base = M.densenet121(weights="DEFAULT")  # ImageNet pre-trained backbone
        base.classifier = nn.Linear(base.classifier.in_features, 4)
        # 4 classes: Normal, Epidural, Subdural, Subarachnoid
        _ensure_dir(PATHS["ct"])
        checkpoint = {
            "mode"       : "standalone",
            "state_dict" : base.state_dict(),
        }
        torch.save(checkpoint, PATHS["ct"])
        size_mb = os.path.getsize(PATHS["ct"]) / (1024 * 1024)
        print(f"  [OK] Saved CT model -> models/ct/head_ct.pth ({size_mb:.1f} MB)")
    except Exception as e:
        print(f"  [ERROR] CT model setup failed: {e}")
        raise

# ---------------------------------------------------------------------------
# Step 3 — Brain MRI  (EfficientNet-B0, initialized)
# ---------------------------------------------------------------------------
def setup_mri(force=False):
    print("\n=== Brain MRI Model ===")
    if os.path.exists(PATHS["mri"]) and not force:
        print(f"  [SKIP] {PATHS['mri']} already exists.")
        return
    try:
        import torchvision.models as M
        print("  Downloading ImageNet EfficientNet-B0 weights for MRI backbone...")
        base = M.efficientnet_b0(weights="DEFAULT")  # ImageNet pre-trained
        base.classifier[1] = nn.Linear(base.classifier[1].in_features, 4)
        # 4 classes: Normal, Glioma, Meningioma, Pituitary Tumor
        _ensure_dir(PATHS["mri"])
        checkpoint = {
            "mode"       : "standalone",
            "state_dict" : base.state_dict(),
        }
        torch.save(checkpoint, PATHS["mri"])
        size_mb = os.path.getsize(PATHS["mri"]) / (1024 * 1024)
        print(f"  [OK] Saved MRI model -> models/mri/brain_mri.pth ({size_mb:.1f} MB)")
    except Exception as e:
        print(f"  [ERROR] MRI model setup failed: {e}")
        raise

# ---------------------------------------------------------------------------
# Step 4 — Modality Classifier  (MobileNetV2, initialized)
# ---------------------------------------------------------------------------
def setup_modality(force=False):
    print("\n=== Modality Classifier ===")
    if os.path.exists(PATHS["modality"]) and not force:
        print(f"  [SKIP] {PATHS['modality']} already exists.")
        return
    try:
        import torchvision.models as M
        print("  Initializing MobileNetV2 modality classifier...")
        model = M.mobilenet_v2(weights="DEFAULT")   # ImageNet pre-trained backbone
        model.classifier[1] = nn.Linear(model.last_channel, 3)  # xray / ct / mri
        _ensure_dir(PATHS["modality"])
        checkpoint = {
            "mode"       : "standalone",
            "state_dict" : model.state_dict(),
        }
        torch.save(checkpoint, PATHS["modality"])
        size_mb = os.path.getsize(PATHS["modality"]) / (1024 * 1024)
        print(f"  [OK] Saved modality classifier -> models/modality_classifier/modality.pth ({size_mb:.1f} MB)")
    except Exception as e:
        print(f"  [ERROR] Modality classifier setup failed: {e}")
        raise

# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Instadex Model Weight Manager")
    parser.add_argument("--force", action="store_true", help="Force regenerate all models")
    parser.add_argument("--force-xray", action="store_true", help="Force regenerate X-ray model")
    parser.add_argument("--force-ct", action="store_true", help="Force regenerate CT model")
    parser.add_argument("--force-mri", action="store_true", help="Force regenerate MRI model")
    parser.add_argument("--force-modality", action="store_true", help="Force regenerate modality classifier")
    args = parser.parse_args()

    print("=" * 60)
    print("   Instadex Model Weight Manager")
    print("=" * 60)
    print(f"Models directory: {MODELS_DIR}")

    errors = []

    try:
        setup_xray(force=args.force or args.force_xray)
    except Exception as e:
        errors.append(f"X-ray: {e}")

    try:
        setup_ct(force=args.force or args.force_ct)
    except Exception as e:
        errors.append(f"CT: {e}")

    try:
        setup_mri(force=args.force or args.force_mri)
    except Exception as e:
        errors.append(f"MRI: {e}")

    try:
        setup_modality(force=args.force or args.force_modality)
    except Exception as e:
        errors.append(f"Modality: {e}")

    print("\n" + "=" * 60)
    if errors:
        print("[FAILED] Some models could not be set up:")
        for err in errors:
            print(f"  - {err}")
        sys.exit(1)
    else:
        print("[SUCCESS] All model weights are ready.")
        print("\nWeight files:")
        for name, path in PATHS.items():
            if os.path.exists(path):
                size = os.path.getsize(path) / (1024 * 1024)
                print(f"  {name:12s} -> {os.path.relpath(path, BACKEND_DIR)} ({size:.1f} MB)")
            else:
                print(f"  {name:12s} -> MISSING")
        print("\nRun the backend: uvicorn main:app --reload")
        print("=" * 60)
