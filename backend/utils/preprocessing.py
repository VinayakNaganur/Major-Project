import io
import logging
import numpy as np
from PIL import Image
import cv2

try:
    import pydicom
except ImportError:
    pydicom = None

logger = logging.getLogger(__name__)

def load_image(image_bytes: bytes, target_size=(224, 224)) -> np.ndarray:
    """
    Unified loader that accepts JPG, PNG, DICOM.
    Converts to a normalized grayscale numpy array, resized to target_size.
    Returns the normalized float32 numpy array (H, W) in range [0, 1].
    """
    # Try DICOM first
    if image_bytes.startswith(b'\x00' * 128 + b'DICM'):
        if pydicom is None:
            logger.error("pydicom is not installed. Cannot process DICOM images.")
            raise ValueError("Invalid or corrupted image")
        
        try:
            dicom = pydicom.dcmread(io.BytesIO(image_bytes))
            pixel_array = dicom.pixel_array
            
            # Normalize DICOM to [0, 1] float32
            pixel_array = pixel_array.astype(np.float32)
            if pixel_array.max() > pixel_array.min():
                pixel_array = (pixel_array - pixel_array.min()) / (pixel_array.max() - pixel_array.min())
            else:
                pixel_array = np.zeros_like(pixel_array)
            
            # Resize
            img_resized = cv2.resize(pixel_array, target_size)
            return img_resized
        except Exception as e:
            logger.error(f"Failed to load DICOM: {e}")
            raise ValueError("Invalid or corrupted image")

    # Fallback to standard image (JPG, PNG) via PIL
    try:
        img = Image.open(io.BytesIO(image_bytes)).convert("L")
        img_np = np.array(img, dtype=np.float32) / 255.0
        img_resized = cv2.resize(img_np, target_size)
        return img_resized
    except Exception as e:
        logger.error(f"Failed to load image via PIL: {e}")
        raise ValueError("Invalid or corrupted image")
