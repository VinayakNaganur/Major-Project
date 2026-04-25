from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime, Text, JSON
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    role = Column(String, default="user")

    reports = relationship("Report", back_populates="owner")

class Report(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime, default=datetime.utcnow)
    
    image_filename = Column(String)
    heatmap_filename = Column(String, nullable=True)
    scan_type = Column(String) # xray, ct, mri
    
    prediction = Column(String) # normal, abnormal
    confidence = Column(Float)
    disease_detected = Column(String) # pneumonia, effusion, etc.
    findings = Column(JSON)
    severity = Column(String) # critical, high, medium, low
    priority = Column(String)
    explanation = Column(String, nullable=True)
    
    pdf_filename = Column(String)

    owner = relationship("User", back_populates="reports")
