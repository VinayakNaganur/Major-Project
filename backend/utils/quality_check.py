import cv2
import numpy as np
import logging

logger = logging.getLogger(__name__)

def check_image_quality(img_np: np.ndarray, min_resolution=(100, 100), blur_threshold=50.0):
    """
    Checks the quality of the image based on resolution and blurriness (variance of Laplacian).
    img_np: 2D numpy array (grayscale)
    """
    # 1. Check Resolution
    h, w = img_np.shape[:2]
    if h < min_resolution[0] or w < min_resolution[1]:
        logger.warning(f"Image resolution too low: {w}x{h}")
        raise ValueError("Image quality too low for analysis")

    # 2. Check Blur (Variance of Laplacian)
    # Ensure image is in uint8 for Laplacian to avoid format compatibility issues
    if img_np.dtype != np.uint8:
        img_uint8 = (np.clip(img_np, 0, 1) * 255).astype(np.uint8)
    else:
        img_uint8 = img_np
        
    laplacian_var = cv2.Laplacian(img_uint8, cv2.CV_64F).var()
    if laplacian_var < blur_threshold:
        logger.warning(f"Image is too blurry. Laplacian variance: {laplacian_var:.2f} < {blur_threshold}")
        raise ValueError("Image quality too low for analysis")
    
    return True
