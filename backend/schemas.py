from pydantic import BaseModel, EmailStr
from typing import List, Optional, Any
from datetime import datetime

# --- Token Schemas ---
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None

# --- User Schemas ---
class UserBase(BaseModel):
    username: str
    email: EmailStr

class UserCreate(UserBase):
    password: str
    role: Optional[str] = "user"

class UserResponse(UserBase):
    id: int
    role: str

    class Config:
        from_attributes = True

# --- Report Schemas ---
class ReportBase(BaseModel):
    scan_type: str
    prediction: str
    confidence: float
    disease_detected: Optional[str] = None
    findings: Optional[Any] = None
    severity: Optional[str] = None
    priority: Optional[str] = None
    explanation: Optional[str] = None

class ReportCreate(ReportBase):
    image_filename: str
    pdf_filename: Optional[str] = None

class ReportResponse(ReportBase):
    id: int
    user_id: int
    created_at: datetime
    image_filename: str
    heatmap_filename: Optional[str] = None
    pdf_filename: Optional[str] = None

    class Config:
        from_attributes = True
