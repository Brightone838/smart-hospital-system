from pydantic import BaseModel, EmailStr, Field
from datetime import datetime, date
from typing import Optional, List
from enum import Enum

# ==================== ENUMS ====================

class UserRole(str, Enum):
    ADMIN = "admin"
    DOCTOR = "doctor"
    NURSE = "nurse"
    LAB_TECH = "lab_tech"
    PHARMACIST = "pharmacist"
    BILLER = "biller"
    RADIOLOGIST = "radiologist"
    TRIAGE = "triage"

class PatientPriority(str, Enum):
    EMERGENCY = "emergency"
    URGENT = "urgent"
    NORMAL = "normal"

# ==================== BATCH 1 - AUTH SCHEMAS ====================

class Token(BaseModel):
    access_token: str
    token_type: str
    requires_2fa: bool = False
    user_id: Optional[int] = None

class LoginRequest(BaseModel):
    phone: str
    password: str

class TwoFactorVerify(BaseModel):
    user_id: int
    code: str

class UserResponse(BaseModel):
    id: int
    email: Optional[str]
    phone: str
    full_name: str
    role: UserRole
    is_active: bool
    
    class Config:
        from_attributes = True

# ==================== BATCH 1 - PATIENT SCHEMAS ====================

class PatientCreate(BaseModel):
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    date_of_birth: date
    gender: str
    phone: str
    email: Optional[EmailStr] = None
    id_number: Optional[str] = None
    blood_type: Optional[str] = None
    allergies: Optional[str] = None
    address: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    symptoms: Optional[str] = None

class PatientResponse(BaseModel):
    id: int
    mrn: str
    first_name: str
    last_name: str
    date_of_birth: date
    gender: str
    phone: str
    email: Optional[str]
    blood_type: Optional[str]
    created_at: datetime
    
    class Config:
        from_attributes = True

# ==================== BATCH 1 - AI TRIAGE SCHEMAS ====================

class TriageRequest(BaseModel):
    symptoms: str
    age: Optional[int] = None
    temperature: Optional[float] = None

class TriageResponse(BaseModel):
    priority: PatientPriority
    confidence: float
    reasoning: str
    recommended_action: str

# ==================== BATCH 1 - QUEUE SCHEMAS ====================

class QueueEntryResponse(BaseModel):
    id: int
    patient_id: int
    patient_name: str
    priority: PatientPriority
    symptoms: Optional[str]
    check_in_time: datetime
    status: str
    position: int
    
    class Config:
        from_attributes = True

class CallNextResponse(BaseModel):
    queue_id: int
    patient_id: int
    patient_name: str
    priority: PatientPriority

# ==================== BATCH 2 - MATERNAL SCHEMAS ====================

class PregnancyCreate(BaseModel):
    patient_id: int
    lmp: date
    parity: Optional[int] = 0
    gravida: Optional[int] = 1
    is_high_risk: Optional[bool] = False
    risk_factors: Optional[str] = None

class PregnancyResponse(BaseModel):
    id: int
    patient_id: int
    patient_name: Optional[str] = None
    lmp: date
    edd: Optional[date] = None
    current_week: int
    current_trimester: int
    is_high_risk: bool
    risk_factors: Optional[str]
    status: str
    
    class Config:
        from_attributes = True

class ANCVisitCreate(BaseModel):
    pregnancy_id: int
    visit_week: int
    weight: Optional[float] = None
    blood_pressure_systolic: Optional[int] = None
    blood_pressure_diastolic: Optional[int] = None
    fundal_height: Optional[float] = None
    fetal_heart_rate: Optional[int] = None
    notes: Optional[str] = None

class ANCVisitResponse(BaseModel):
    id: int
    pregnancy_id: int
    visit_week: int
    visit_date: datetime
    weight: Optional[float]
    blood_pressure: Optional[str]
    fundal_height: Optional[float]
    fetal_heart_rate: Optional[int]
    notes: Optional[str]
    
    class Config:
        from_attributes = True

class ChildCreate(BaseModel):
    first_name: str
    last_name: str
    date_of_birth: date
    gender: str
    birth_weight: Optional[float] = None
    birth_height: Optional[float] = None
    blood_type: Optional[str] = None
    mother_phone: str

class ChildResponse(BaseModel):
    id: int
    first_name: str
    last_name: str
    date_of_birth: date
    gender: str
    birth_weight: Optional[float]
    birth_certificate_number: Optional[str]
    
    class Config:
        from_attributes = True

# ==================== BATCH 2 - VACCINATION SCHEMAS ====================

class VaccineResponse(BaseModel):
    id: int
    name: str
    age_days: int
    dose_number: int
    description: Optional[str]
    
    class Config:
        from_attributes = True

class VaccineScheduleResponse(BaseModel):
    vaccine_name: str
    due_date: date
    dose_number: int
    status: str

# ==================== BATCH 2 - COMMUNICATION SCHEMAS ====================

class SMSRequest(BaseModel):
    phone: str
    message: str
    language: str = "en"

class SMSLogResponse(BaseModel):
    id: int
    recipient_phone: str
    message: str
    language: str
    type: str
    status: str
    sent_at: Optional[datetime]
    created_at: datetime
    
    class Config:
        from_attributes = True

class USSDMenuRequest(BaseModel):
    session_id: str
    phone_number: str
    text: str
    network_code: Optional[str] = None

class USSDMenuResponse(BaseModel):
    response: str
    should_close: bool = False

# ==================== BATCH 7 - BOOKING SCHEMAS ====================

class AppointmentCreate(BaseModel):
    patient_id: int
    doctor_id: Optional[int] = None
    department: str
    appointment_type: str
    appointment_date: datetime
    duration_minutes: int = 30
    symptoms: Optional[str] = None
    notes: Optional[str] = None

class AppointmentResponse(BaseModel):
    id: int
    patient_id: int
    patient_name: Optional[str] = None
    doctor_id: Optional[int] = None
    doctor_name: Optional[str] = None
    department: str
    appointment_type: str
    appointment_date: datetime
    duration_minutes: int
    status: str
    symptoms: Optional[str]
    notes: Optional[str]
    created_at: datetime
    
    class Config:
        from_attributes = True

class AppointmentUpdate(BaseModel):
    appointment_date: Optional[datetime] = None
    status: Optional[str] = None
    notes: Optional[str] = None

class DoctorScheduleCreate(BaseModel):
    day_of_week: int
    start_time: str
    end_time: str
    slot_duration: int = 30

class DoctorScheduleResponse(BaseModel):
    id: int
    doctor_id: int
    day_of_week: int
    start_time: str
    end_time: str
    slot_duration: int
    is_available: bool
    
    class Config:
        from_attributes = True

class AvailableSlotResponse(BaseModel):
    start_time: str
    end_time: str