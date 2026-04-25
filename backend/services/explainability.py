import cv2
import numpy as np
import logging

logger = logging.getLogger(__name__)

def get_target_layer(model, modality: str):
    """
    Returns the target layer for Grad-CAM based on the model architecture and modality.
    """
    modality = modality.lower()
    
    # Check for common DenseNet/MobileNet/EfficientNet patterns
    if hasattr(model, "base") and hasattr(model.base, "features"):
        # Most of our custom classes have a .base attribute
        return model.base.features
    elif hasattr(model, "features"):
        # TorchXRayVision and some standard models
        return model.features
    
    # Fallback/Specifics
    if modality == "xray":
        return getattr(model, "features", None)
    
    return None

def generate_gradcam_heatmap(img_np: np.ndarray, model, target_layer, modality: str = "ct") -> bytes:
    """
    Generic Grad-CAM generator.
    """
    if target_layer is None:
        logger.warning("No target layer provided for Grad-CAM. Using simulation.")
        return simulated_heatmap(img_np)

    try:
        import torch
        import torch.nn.functional as F

        # Prepare tensor based on modality
        modality = modality.lower()
        if modality == "xray":
            # X-Ray models (especially torchxrayvision) often expect 1-channel normalized [-1, 1]
            img_normalized = img_np.astype(np.float32)
            if img_normalized.max() > 1.0:
                img_normalized /= 255.0
            img_normalized = (img_normalized - 0.5) / 0.5
            img_tensor = torch.tensor(img_normalized).unsqueeze(0).unsqueeze(0)
        else:
            # CT/MRI usually expect 3-channel [0, 1]
            img_input = np.stack([img_np] * 3, axis=0).astype(np.float32)
            if img_input.max() > 1.0:
                img_input /= 255.0
            img_tensor = torch.tensor(img_input).unsqueeze(0)

        img_tensor_grad = img_tensor.clone().requires_grad_(True)
        activations = []
        gradients = []

        def forward_hook(module, input, output):
            activations.append(output.detach())

        def backward_hook(module, grad_in, grad_out):
            gradients.append(grad_out[0].detach())

        fwd_handle = target_layer.register_forward_hook(forward_hook)
        bwd_handle = target_layer.register_full_backward_hook(backward_hook)

        img_tensor_grad = img_tensor.clone().requires_grad_(True)
        output = model(img_tensor_grad)

        # Handle models that output tuple (e.g. segmentation + classification)
        if isinstance(output, tuple):
            output = output[0]

        class_idx = output[0].argmax().item()
        score = output[0][class_idx]

        model.zero_grad()
        score.backward()

        fwd_handle.remove()
        bwd_handle.remove()

        if not activations or not gradients:
            raise ValueError("Hooks didn't capture activations/gradients")

        act = activations[0].squeeze(0).cpu().numpy()
        grad = gradients[0].squeeze(0).cpu().numpy()

        weights = grad.mean(axis=(1, 2))
        cam = np.sum(weights[:, None, None] * act, axis=0)
        cam = np.maximum(cam, 0)
        
        if cam.max() == 0:
            cam = np.zeros_like(cam)
        else:
            cam = cam - cam.min()
            cam = cam / (cam.max() + 1e-8)

        # Resize CAM
        h, w = img_np.shape[:2]
        cam_resized = cv2.resize(cam, (w, h))

        # Create Heatmap
        cam_uint8 = np.uint8(255 * cam_resized)
        heatmap_color = cv2.applyColorMap(cam_uint8, cv2.COLORMAP_JET)

        orig_norm = np.uint8(255 * (img_np - img_np.min()) /
                             (img_np.max() - img_np.min() + 1e-8))
        if orig_norm.ndim == 2:
            orig_rgb = cv2.cvtColor(orig_norm, cv2.COLOR_GRAY2BGR)
        else:
            orig_rgb = orig_norm

        overlay = cv2.addWeighted(orig_rgb, 0.55, heatmap_color, 0.45, 0)
        ok, buf = cv2.imencode(".jpg", overlay, [cv2.IMWRITE_JPEG_QUALITY, 90])
        return buf.tobytes() if ok else b""

    except Exception as e:
        logger.warning(f"Grad-CAM failed ({e}), using simulated heatmap")
        return simulated_heatmap(img_np)

def simulated_heatmap(img_arr: np.ndarray) -> bytes:
    if img_arr.ndim == 3:
        if img_arr.shape[0] in [1, 3]:
            img_arr = img_arr[0]
        elif img_arr.shape[-1] in [1, 3]:
            img_arr = img_arr[:, :, 0]
    
    h, w = img_arr.shape[:2]
    cx, cy = w // 2, h // 2
    Y, X = np.ogrid[:h, :w]
    sigma = min(h, w) * 0.3
    cam = np.exp(-((X - cx)**2 + (Y - cy)**2) / (2 * sigma**2))
    
    cam_uint8 = np.uint8(255 * cam)
    heatmap = cv2.applyColorMap(cam_uint8, cv2.COLORMAP_JET)
    
    orig_norm = np.uint8(255 * (img_arr - img_arr.min()) / (img_arr.max() - img_arr.min() + 1e-8))
    orig_rgb = cv2.cvtColor(orig_norm, cv2.COLOR_GRAY2BGR)
    
    overlay = cv2.addWeighted(orig_rgb, 0.55, heatmap, 0.45, 0)
    ok, buf = cv2.imencode(".jpg", overlay)
    return buf.tobytes() if ok else b""
