import io
import os
import logging
import uuid
import random
import numpy as np
from PIL import Image
import cv2
import torch
import torch.nn as nn
from datetime import datetime

from utils.preprocessing import load_image
from utils.quality_check import check_image_quality
from services.explainability import generate_gradcam_heatmap, get_target_layer
from services.validation import (
    format_ml_output, 
    validate_cross_modality, 
    validate_confidence, 
    calculate_severity_advanced
)

logger = logging.getLogger(__name__)

MODELS_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "models")
LOGS_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "logs")

# ---------------------------------------------------------------------------
# OOD Detection
# ---------------------------------------------------------------------------
def is_out_of_distribution(img_np: np.ndarray, max_softmax_conf: float = 1.0) -> bool:
    """
    Checks if image is out of distribution (OOD) using Entropy and Softmax Confidence.
    """
    # 1. Entropy-based check
    img_uint8 = img_np
    if img_np.dtype != np.uint8:
        img_uint8 = (np.clip(img_np, 0, 1) * 255).astype(np.uint8)

    hist = cv2.calcHist([img_uint8], [0], None, [256], [0, 256])
    hist = hist / (hist.sum() + 1e-8)
    entropy = -np.sum(hist * np.log2(hist + 1e-7))

    if entropy < 0.5 or entropy > 7.95:
        logger.warning(f"OOD detected (Entropy: {entropy:.3f})")
        return True
    
    # 2. Softmax confidence-based check (only if model was run)
    if max_softmax_conf < 0.45:
        logger.warning(f"OOD detected (Low Softmax Confidence: {max_softmax_conf:.3f})")
        return True

    return False

def _model_unavailable(modality: str, path: str):
    logger.error(f"Model weights for {modality} not found at: {os.path.abspath(path)}")
    return {"status": "unavailable", "error": f"Model for {modality} not available on server. Please run download_model.py."}

# ---------------------------------------------------------------------------
# Model Architectures
# ---------------------------------------------------------------------------
class ModalityCNN(nn.Module):
    def __init__(self):
        super(ModalityCNN, self).__init__()
        import torchvision.models as tv_models
        self.base = tv_models.mobilenet_v2(weights=None)
        self.base.classifier[1] = nn.Linear(self.base.last_channel, 3)  # xray, ct, mri

    def forward(self, x):
        return self.base(x)

class ChestXrayDenseNet(nn.Module):
    def __init__(self):
        super(ChestXrayDenseNet, self).__init__()
        # We'll initialize the actual architecture inside process_xray
        # because it might be torchxrayvision or standalone
        pass
    def forward(self, x):
        return x # Placeholder

class _ChestXrayAdapter(nn.Module):
    def __init__(self):
        super().__init__()
        self.fc = nn.Linear(18, 4)
    def forward(self, x):
        return self.fc(x)

class BrainMRIUNetClass(nn.Module):
    def __init__(self):
        super(BrainMRIUNetClass, self).__init__()
        import torchvision.models as tv_models
        self.base = tv_models.efficientnet_b0(weights=None)
        self.base.classifier[1] = nn.Linear(self.base.classifier[1].in_features, 4)

    def forward(self, x):
        return self.base(x)

class HeadCTDenseNet(nn.Module):
    def __init__(self):
        super(HeadCTDenseNet, self).__init__()
        import torchvision.models as tv_models
        self.base = tv_models.densenet121(weights=None)
        self.base.classifier = nn.Linear(self.base.classifier.in_features, 4)

    def forward(self, x):
        return self.base(x)

# ---------------------------------------------------------------------------
# Simulation helpers (used when real weights are not available)
# ---------------------------------------------------------------------------
# Removed simulation helpers.

# ---------------------------------------------------------------------------
# Modality Classifier
# ---------------------------------------------------------------------------
def detect_scan_type(img_np: np.ndarray) -> str:
    """
    Attempts to classify scan modality using the trained classifier.
    Falls back to 'unavailable' if weights are missing (non-fatal).
    """
    weights_path = os.path.join(MODELS_DIR, "modality_classifier", "modality.pth")
    if not os.path.exists(weights_path):
        logger.warning("Modality classifier weights not found. Will trust user-selected type.")
        return "unavailable"

    try:
        checkpoint = torch.load(weights_path, map_location="cpu")
        model = ModalityCNN()
        if isinstance(checkpoint, dict) and "state_dict" in checkpoint:
            model.load_state_dict(checkpoint["state_dict"])
        else:
            model.load_state_dict(checkpoint)
        model.eval()

        # Prepare 3-channel tensor
        img_3ch = np.stack([img_np] * 3, axis=0).astype(np.float32) / 255.0
        tensor = torch.tensor(img_3ch).unsqueeze(0)

        with torch.no_grad():
            output = model(tensor)
        idx = output.argmax(dim=1).item()
        return ["xray", "ct", "mri"][idx]

    except Exception as e:
        logger.warning(f"Modality classifier inference failed: {e}. Falling back.")
        return "unavailable"

# ---------------------------------------------------------------------------
# Domain Processors
# ---------------------------------------------------------------------------
def process_xray(img_np: np.ndarray) -> dict:
    weights_path = os.path.join(MODELS_DIR, "xray", "chest_xray.pth")
    if not os.path.exists(weights_path):
        return _model_unavailable("Chest X-ray", weights_path)

    try:
        checkpoint = torch.load(weights_path, map_location="cpu")
        mode = checkpoint.get("mode", "standalone")

        if mode == "torchxrayvision":
            import torchxrayvision as xrv
            model = xrv.models.DenseNet(weights=checkpoint["xrv_weights"])
            adapter = _ChestXrayAdapter()
            adapter.load_state_dict(checkpoint["adapter_state"])
            model.eval()
            adapter.eval()
            
            img_normalized = img_np.astype(np.float32) / 255.0
            img_normalized = (img_normalized - 0.5) / 0.5 # XRV normalization
            tensor = torch.tensor(img_normalized).unsqueeze(0).unsqueeze(0)
            
            with torch.no_grad():
                features = model(tensor)
                output = torch.softmax(adapter(features), dim=1)[0]
        else:
            import torchvision.models as tv_models
            model = tv_models.densenet121(weights=None)
            model.classifier = nn.Linear(model.classifier.in_features, 4)
            model.load_state_dict(checkpoint["state_dict"])
            model.eval()
            
            img_3ch = np.stack([img_np] * 3, axis=0).astype(np.float32) / 255.0
            tensor = torch.tensor(img_3ch).unsqueeze(0)
            with torch.no_grad():
                output = torch.softmax(model(tensor), dim=1)[0]

        labels = ["Normal", "Pneumonia", "Infiltration", "Pleural Effusion"]
        return {
            "predictions": {label: float(output[i]) for i, label in enumerate(labels)},
            "model": model if mode != "torchxrayvision" else model, # for gradcam
            "target_layer": "base.features" if mode != "torchxrayvision" else "features"
        }

    except Exception as e:
        logger.error(f"Chest X-ray inference failed: {e}")
        return {"error": str(e)}

def process_ct(img_np: np.ndarray) -> dict:
    weights_path = os.path.join(MODELS_DIR, "ct", "head_ct.pth")
    if not os.path.exists(weights_path):
        return _model_unavailable("Head CT", weights_path)

    try:
        checkpoint = torch.load(weights_path, map_location="cpu")
        model = HeadCTDenseNet()
        model.load_state_dict(checkpoint["state_dict"] if "state_dict" in checkpoint else checkpoint)
        model.eval()

        img_3ch = np.stack([img_np] * 3, axis=0).astype(np.float32) / 255.0
        tensor = torch.tensor(img_3ch).unsqueeze(0)

        with torch.no_grad():
            output = torch.softmax(model(tensor), dim=1)[0]

        labels = ["Normal", "Epidural", "Subdural", "Subarachnoid"]
        return {
            "predictions": {label: float(output[i]) for i, label in enumerate(labels)},
            "model": model,
            "target_layer": "base.features"
        }

    except Exception as e:
        logger.error(f"Head CT inference failed: {e}")
        return {"error": str(e)}

def process_mri(img_np: np.ndarray) -> dict:
    weights_path = os.path.join(MODELS_DIR, "mri", "brain_mri.pth")
    if not os.path.exists(weights_path):
        return _model_unavailable("Brain MRI", weights_path)

    try:
        checkpoint = torch.load(weights_path, map_location="cpu")
        model = BrainMRIUNetClass()
        model.load_state_dict(checkpoint["state_dict"] if "state_dict" in checkpoint else checkpoint)
        model.eval()

        img_3ch = np.stack([img_np] * 3, axis=0).astype(np.float32) / 255.0
        tensor = torch.tensor(img_3ch).unsqueeze(0)

        with torch.no_grad():
            output = torch.softmax(model(tensor), dim=1)[0]

        labels = ["Normal", "Glioma", "Meningioma", "Pituitary Tumor"]
        return {
            "predictions": {label: float(output[i]) for i, label in enumerate(labels)},
            "model": model,
            "target_layer": "base.features"
        }

    except Exception as e:
        logger.error(f"Brain MRI inference failed: {e}")
        return {"error": str(e)}

# ---------------------------------------------------------------------------
# Logging
# ---------------------------------------------------------------------------
def log_edge_case(img_np: np.ndarray, reason: str, metadata: dict):
    try:
        case_id = str(uuid.uuid4())
        dir_path = os.path.join(LOGS_DIR, "misclassified")
        os.makedirs(dir_path, exist_ok=True)
        img_path = os.path.join(dir_path, f"{case_id}.jpg")

        img_save = img_np
        if img_np.dtype != np.uint8:
            img_save = (np.clip(img_np, 0, 1) * 255).astype(np.uint8)
        cv2.imwrite(img_path, img_save)

        log_path = os.path.join(dir_path, f"{case_id}.txt")
        with open(log_path, "w") as f:
            f.write(f"Reason: {reason}\n")
            f.write(f"Timestamp: {datetime.now().isoformat()}\n")
            for k, v in metadata.items():
                f.write(f"{k}: {v}\n")
    except Exception as e:
        logger.error(f"Failed to log edge case: {e}")

# ---------------------------------------------------------------------------
# Main Entrypoint
# ---------------------------------------------------------------------------
def analyze_image(image_bytes: bytes, user_selected_type: str):
    """
    Main pipeline entrypoint executing the strict multi-stage workflow.
    Gracefully degrades to simulation when trained weights are unavailable.
    """
    user_selected_type = user_selected_type.strip().lower()

    # Normalize frontend inputs to backend identifiers
    if "ct" in user_selected_type:
        user_selected_type = "ct"
    elif "mri" in user_selected_type:
        user_selected_type = "mri"
    elif "xray" in user_selected_type or "x-ray" in user_selected_type or "x ray" in user_selected_type:
        user_selected_type = "xray"

    try:
        # 1. Load and normalize
        try:
            img_np = load_image(image_bytes, target_size=(224, 224))
        except ValueError as e:
            return {"error": str(e)}, None

        # 2. Quality Check
        try:
            check_image_quality(img_np)
        except ValueError as e:
            return {"error": str(e)}, None

        # 3. OOD Detection
        if is_out_of_distribution(img_np):
            return {"error": "Input does not appear to be a valid medical scan. Please upload a proper X-Ray, CT, or MRI image."}, None

        # 4. Modality Classification (non-fatal fallback)
        detected_modality = detect_scan_type(img_np)

        # 5. Resolve active modality
        if user_selected_type in ("auto", ""):
            if detected_modality == "unavailable":
                return {"error": "Please select a scan type (X-Ray, CT, or MRI) before uploading."}, None
            active_modality = detected_modality
        else:
            # Cross-modality validation only when classifier is available
            if detected_modality not in ("unavailable", "unknown"):
                try:
                    validate_cross_modality(user_selected_type, detected_modality)
                except ValueError as e:
                    return {"error": str(e)}, None
            active_modality = user_selected_type

        # 6. Domain Model Processing
        try:
            if active_modality == "xray":
                ml_res = process_xray(img_np)
            elif active_modality == "ct":
                ml_res = process_ct(img_np)
            elif active_modality == "mri":
                ml_res = process_mri(img_np)
            else:
                return {"error": f"Unsupported scan type: '{active_modality}'. Use xray, ct, or mri."}, None
        except Exception as e:
            logger.error(f"Domain processor error: {e}", exc_info=True)
            return {"error": "Analysis pipeline error. Please try again."}, None

        if "status" in ml_res and ml_res["status"] == "unavailable":
            return ml_res, None
        
        if "error" in ml_res:
            return ml_res, None

        predictions = ml_res["predictions"]
        model = ml_res["model"]
        
        # 7. OOD Detection Stage 2 (Softmax Confidence)
        top_disease = max(predictions, key=predictions.get)
        max_conf = predictions[top_disease]
        
        if is_out_of_distribution(img_np, max_softmax_conf=max_conf):
            log_edge_case(img_np, "OOD (Softmax)", {"modality": active_modality, "conf": max_conf})
            return {"error": "Input does not appear to be a valid medical scan. Please upload a proper X-Ray, CT, or MRI image."}, None

        # 8. Generate Heatmap (Real Grad-CAM)
        try:
            target_layer = get_target_layer(model, active_modality)
            heatmap_bytes = generate_gradcam_heatmap(img_np, model, target_layer, active_modality)
        except Exception as e:
            logger.warning(f"Grad-CAM failed: {e}. Using simulated fallback.")
            from services.explainability import simulated_heatmap
            heatmap_bytes = simulated_heatmap(img_np)

        # 9. Confidence Safety Layer
        is_reliable = validate_confidence(max_conf, top_disease)

        # Map to pretty names for frontend display
        display_names = {"xray": "X-Ray", "ct": "CT Scan", "mri": "MRI Scan"}
        pretty_type = display_names.get(active_modality, active_modality.capitalize())

        if not is_reliable:
            log_edge_case(img_np, "Low Confidence", {
                "scan_type": active_modality,
                "top_disease": top_disease,
                "conf": max_conf
            })
            return format_ml_output(
                scan_type=pretty_type,
                detected_issue="Inconclusive",
                severity="N/A",
                confidence=max_conf,
                status="low_confidence",
                message="Prediction confidence is below threshold. Expert review recommended."
            ), heatmap_bytes

        severity = calculate_severity_advanced(active_modality, top_disease, max_conf)

        # Map to pretty names for frontend display
        display_names = {"xray": "X-Ray", "ct": "CT Scan", "mri": "MRI Scan"}
        pretty_type = display_names.get(active_modality, active_modality.capitalize())

        result = format_ml_output(
            scan_type=pretty_type,
            detected_issue=top_disease,
            severity=severity,
            confidence=max_conf,
            status="valid",
            message="AI-generated result. This is not a medical diagnosis. Consult a qualified physician."
        )

        return result, heatmap_bytes

    except Exception as e:
        logger.error(f"Pipeline crashed unexpectedly: {e}", exc_info=True)
        return {"error": "Unexpected system error during analysis. Please try again."}, None
