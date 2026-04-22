import os
import uuid
import json
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
import models, schemas
from database import get_db
from security import get_current_user
from services.ml_service import analyze_image, detect_scan_type
from services.report_generator import generate_pdf

router = APIRouter(
    prefix="/reports",
    tags=["Reports"]
)

UPLOAD_DIR = "uploads"
REPORTS_DIR = "reports_pdf"

os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(REPORTS_DIR, exist_ok=True)

@router.post("/analyze", response_model=schemas.ReportResponse)
async def create_analysis(
    file: UploadFile = File(...),
    scan_type: str = Form(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file uploaded")
    
    # Read file and process
    image_bytes = await file.read()

    # Auto-detect scan type if not explicitly specified
    resolved_scan_type = scan_type.strip().lower()
    if resolved_scan_type in ("auto", ""):
        resolved_scan_type = detect_scan_type(image_bytes)

    # Run ML analysis
    predictions, heatmap_bytes = analyze_image(image_bytes, resolved_scan_type)

    if "error" in predictions:
        raise HTTPException(status_code=500, detail=predictions["error"])

    # Basic logic to decide normal/abnormal and top disease
    # If any prediction > 50% it's abnormal
    top_disease = max(predictions, key=predictions.get)
    max_conf = predictions[top_disease]
    
    is_abnormal = max_conf > 0.5
    prediction_label = "abnormal" if is_abnormal else "normal"
    
    # Calculate severity and priority based on confidence
    if max_conf > 0.8:
        severity, priority = "critical", "high"
    elif max_conf > 0.5:
        severity, priority = "high", "medium"
    else:
        severity, priority = "low", "low"

    # Save original image
    file_ext = os.path.splitext(file.filename)[1] or ".jpg"
    unique_id = str(uuid.uuid4())
    img_filename = f"{unique_id}_orig{file_ext}"
    img_path = os.path.join(UPLOAD_DIR, img_filename)
    with open(img_path, "wb") as f:
        f.write(image_bytes)
        
    # Save heatmap
    heatmap_filename = f"{unique_id}_heatmap.jpg"
    heatmap_path = os.path.join(UPLOAD_DIR, heatmap_filename)
    if heatmap_bytes:
        with open(heatmap_path, "wb") as f:
            f.write(heatmap_bytes)

    report_data = {
        "scan_type": resolved_scan_type,
        "prediction": prediction_label,
        "confidence": float(max_conf * 100),
        "disease_detected": top_disease if is_abnormal else "None",
        "findings": predictions,
        "severity": severity,
        "priority": priority
    }

    # Generate PDF Report
    pdf_filename = f"{unique_id}_report.pdf"
    pdf_path = os.path.join(REPORTS_DIR, pdf_filename)
    generate_pdf(report_data, pdf_path)

    # Save to database
    db_report = models.Report(
        user_id=current_user.id,
        image_filename=img_filename,
        heatmap_filename=heatmap_filename if heatmap_bytes else None,
        scan_type=resolved_scan_type,
        prediction=prediction_label,
        confidence=float(max_conf * 100),
        disease_detected=top_disease if is_abnormal else "None",
        findings=predictions, # JSON column
        severity=severity,
        priority=priority,
        pdf_filename=pdf_filename
    )
    db.add(db_report)
    db.commit()
    db.refresh(db_report)

    return db_report

@router.get("", response_model=list[schemas.ReportResponse])
def get_user_reports(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    reports = db.query(models.Report).filter(models.Report.user_id == current_user.id).all()
    return reports

@router.get("/{report_id}", response_model=schemas.ReportResponse)
def get_report(report_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    report = db.query(models.Report).filter(models.Report.id == report_id, models.Report.user_id == current_user.id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return report

@router.get("/{report_id}/download-pdf")
def download_report_pdf(report_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    report = db.query(models.Report).filter(models.Report.id == report_id, models.Report.user_id == current_user.id).first()
    if not report or not report.pdf_filename:
        raise HTTPException(status_code=404, detail="Report PDF not found")
    
    pdf_path = os.path.join(REPORTS_DIR, report.pdf_filename)
    if not os.path.exists(pdf_path):
        raise HTTPException(status_code=404, detail="PDF file missing on server")
        
    return FileResponse(pdf_path, media_type="application/pdf", filename=f"Instadex_Report_{report_id}.pdf")
