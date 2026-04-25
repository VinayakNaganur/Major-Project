def format_ml_output(scan_type: str, detected_issue: str, severity: str, confidence: float, status: str, message: str) -> dict:
    """
    Formats the AI output into the unified format required by the frontend.
    """
    return {
        "scan_type": scan_type,
        "detected_issue": detected_issue,
        "severity": severity,
        "confidence": confidence,
        "status": status,
        "message": message
    }

def validate_cross_modality(expected: str, detected: str):
    """
    Validates if the user-selected modality matches the detected modality.
    """
    if expected and expected.lower() != "auto":
        if expected.lower() != detected.lower():
            raise ValueError("Uploaded scan does not match selected scan type")

def validate_confidence(confidence: float, pathology: str) -> bool:
    """
    Returns True if the prediction is reliable, False if low confidence.
    """
    thresholds = {
        "Hemorrhage": 0.75,
        "Pneumonia": 0.65,
        "Tumor": 0.70,
        "default": 0.70
    }
    threshold = thresholds.get(pathology, thresholds["default"])
    return confidence >= threshold

def calculate_severity(max_confidence: float) -> str:
    """
    Calculates severity based on the maximum confidence.
    In a real model, this would use lesion size, affected area, and intensity.
    """
    if max_confidence > 0.85:
        return "High"
    elif max_confidence > 0.65:
        return "Moderate"
    else:
        return "Low"

def calculate_severity_advanced(modality: str, issue: str, confidence: float) -> str:
    """
    Advanced severity calculation based on modality, specific issue, and confidence.
    """
    issue = issue.lower()
    
    # Critical issues that warrant "High" severity even at lower confidence
    critical_issues = ["hemorrhage", "tumor", "glioma", "meningioma", "epidural", "subdural", "subarachnoid"]
    
    if any(critical in issue for critical in critical_issues):
        if confidence > 0.60:
            return "High"
        return "Medium"
    
    # Moderate issues
    moderate_issues = ["pneumonia", "infiltration", "pleural effusion", "edema"]
    if any(mod in issue for mod in moderate_issues):
        if confidence > 0.80:
            return "High"
        if confidence > 0.50:
            return "Medium"
        return "Low"
        
    # Default behavior for "Normal" or unknown
    if "normal" in issue:
        return "Low"
        
    return calculate_severity(confidence)
