from sqlalchemy import Column, Integer, String, DateTime, Boolean, Text, Enum, ForeignKey, Float
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database import Base
import enum

# ==================== ENUMS ====================

class UserRole(str, enum.Enum):
    ADMIN = "admin"
    DOCTOR = "doctor"
    NURSE = "nurse"
    LAB_TECH = "lab_tech"
    PHARMACIST = "pharmacist"
    BILLER = "biller"
    RADIOLOGIST = "radiologist"
    TRIAGE = "triage"

class PatientPriority(str, enum.Enum):
    EMERGENCY = "emergency"
    URGENT = "urgent"
    NORMAL = "normal"

# ==================== BATCH 1 - CORE TABLES ====================

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=True)
    phone = Column(String, unique=True, index=True, nullable=False)
    full_name = Column(String, nullable=False)
    role = Column(Enum(UserRole), nullable=False)
    hashed_password = Column(String, nullable=False)
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    two_factor_secret = Column(String, nullable=True)
    two_factor_enabled = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    patients_registered = relationship("Patient", back_populates="registered_by_user")
    queue_actions = relationship("Queue", back_populates="called_by_user")

class Patient(Base):
    __tablename__ = "patients"
    
    id = Column(Integer, primary_key=True, index=True)
    mrn = Column(String, unique=True, index=True, nullable=False)
    first_name = Column(String, nullable=False)
    last_name = Column(String, nullable=False)
    date_of_birth = Column(DateTime, nullable=False)
    gender = Column(String, nullable=False)
    phone = Column(String, nullable=False)
    email = Column(String, nullable=True)
    id_number = Column(String, unique=True, nullable=True)
    blood_type = Column(String, nullable=True)
    allergies = Column(Text, nullable=True)
    address = Column(String, nullable=True)
    emergency_contact_name = Column(String, nullable=True)
    emergency_contact_phone = Column(String, nullable=True)
    registered_by = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    registered_by_user = relationship("User", back_populates="patients_registered")
    queue_entries = relationship("Queue", back_populates="patient")

class Queue(Base):
    __tablename__ = "queue"
    
    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    priority = Column(Enum(PatientPriority), default=PatientPriority.NORMAL)
    symptoms = Column(Text, nullable=True)
    ai_priority_score = Column(Float, default=0.0)
    ai_confidence = Column(Float, default=0.0)
    ai_reasoning = Column(Text, nullable=True)
    status = Column(String, default="waiting")
    check_in_time = Column(DateTime(timezone=True), server_default=func.now())
    call_time = Column(DateTime(timezone=True), nullable=True)
    complete_time = Column(DateTime(timezone=True), nullable=True)
    called_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    
    patient = relationship("Patient", back_populates="queue_entries")
    called_by_user = relationship("User", back_populates="queue_actions")

class AuditLog(Base):
    __tablename__ = "audit_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    action = Column(String, nullable=False)
    resource = Column(String, nullable=False)
    resource_id = Column(String, nullable=True)
    ip_address = Column(String, nullable=True)
    user_agent = Column(String, nullable=True)
    details = Column(Text, nullable=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())

# ==================== BATCH 2 - MATERNAL & CHILD TABLES ====================

class Pregnancy(Base):
    __tablename__ = "pregnancies"
    
    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    lmp = Column(DateTime, nullable=False)
    edd = Column(DateTime, nullable=True)
    current_week = Column(Integer, default=0)
    current_trimester = Column(Integer, default=1)
    parity = Column(Integer, default=0)
    gravida = Column(Integer, default=1)
    is_high_risk = Column(Boolean, default=False)
    risk_factors = Column(Text, nullable=True)
    blood_pressure_issues = Column(Boolean, default=False)
    diabetes = Column(Boolean, default=False)
    previous_csection = Column(Boolean, default=False)
    multiple_pregnancy = Column(Boolean, default=False)
    status = Column(String, default="active")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    patient = relationship("Patient", backref="pregnancies")
    anc_visits = relationship("ANCVisit", back_populates="pregnancy")
    childbirth = relationship("Childbirth", back_populates="pregnancy", uselist=False)

class ANCVisit(Base):
    __tablename__ = "anc_visits"
    
    id = Column(Integer, primary_key=True, index=True)
    pregnancy_id = Column(Integer, ForeignKey("pregnancies.id"), nullable=False)
    visit_week = Column(Integer, nullable=False)
    weight = Column(Float, nullable=True)
    blood_pressure_systolic = Column(Integer, nullable=True)
    blood_pressure_diastolic = Column(Integer, nullable=True)
    fundal_height = Column(Float, nullable=True)
    fetal_heart_rate = Column(Integer, nullable=True)
    fetal_movement = Column(String, nullable=True)
    urine_protein = Column(String, nullable=True)
    blood_sugar = Column(Float, nullable=True)
    hb_level = Column(Float, nullable=True)
    tetanus_toxoid = Column(Boolean, default=False)
    iron_supplement = Column(Boolean, default=False)
    folic_acid = Column(Boolean, default=False)
    next_visit_date = Column(DateTime, nullable=True)
    notes = Column(Text, nullable=True)
    visit_date = Column(DateTime(timezone=True), server_default=func.now())
    conducted_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    
    pregnancy = relationship("Pregnancy", back_populates="anc_visits")

class Childbirth(Base):
    __tablename__ = "childbirths"
    
    id = Column(Integer, primary_key=True, index=True)
    pregnancy_id = Column(Integer, ForeignKey("pregnancies.id"), nullable=False)
    delivery_date = Column(DateTime, nullable=False)
    delivery_method = Column(String, nullable=False)
    delivery_place = Column(String, default="hospital")
    complications = Column(Text, nullable=True)
    apgar_score_1min = Column(Integer, nullable=True)
    apgar_score_5min = Column(Integer, nullable=True)
    maternal_condition = Column(String, nullable=True)
    attended_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    notes = Column(Text, nullable=True)
    
    pregnancy = relationship("Pregnancy", back_populates="childbirth")
    children = relationship("Child", back_populates="birth")

class Child(Base):
    __tablename__ = "children"
    
    id = Column(Integer, primary_key=True, index=True)
    birth_id = Column(Integer, ForeignKey("childbirths.id"), nullable=True)
    first_name = Column(String, nullable=False)
    last_name = Column(String, nullable=False)
    date_of_birth = Column(DateTime, nullable=False)
    gender = Column(String, nullable=False)
    birth_weight = Column(Float, nullable=True)
    birth_height = Column(Float, nullable=True)
    head_circumference = Column(Float, nullable=True)
    blood_type = Column(String, nullable=True)
    birth_certificate_number = Column(String, unique=True, nullable=True)
    mother_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    father_name = Column(String, nullable=True)
    father_phone = Column(String, nullable=True)
    special_conditions = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    birth = relationship("Childbirth", back_populates="children")
    mother = relationship("Patient", backref="children")
    vaccinations = relationship("ChildVaccination", back_populates="child")
    growth_records = relationship("GrowthRecord", back_populates="child")

class GrowthRecord(Base):
    __tablename__ = "growth_records"
    
    id = Column(Integer, primary_key=True, index=True)
    child_id = Column(Integer, ForeignKey("children.id"), nullable=False)
    age_months = Column(Integer, nullable=False)
    weight = Column(Float, nullable=True)
    height = Column(Float, nullable=True)
    head_circumference = Column(Float, nullable=True)
    weight_percentile = Column(Integer, nullable=True)
    height_percentile = Column(Integer, nullable=True)
    milestones = Column(Text, nullable=True)
    recorded_at = Column(DateTime(timezone=True), server_default=func.now())
    recorded_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    
    child = relationship("Child", back_populates="growth_records")

# ==================== BATCH 2 - VACCINATION TABLES ====================

class Vaccine(Base):
    __tablename__ = "vaccines"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    age_days = Column(Integer, nullable=False)
    dose_number = Column(Integer, default=1)
    description = Column(Text, nullable=True)
    is_mandatory = Column(Boolean, default=True)
    can_be_postponed = Column(Boolean, default=True)
    max_postpone_days = Column(Integer, default=30)

class ChildVaccination(Base):
    __tablename__ = "child_vaccinations"
    
    id = Column(Integer, primary_key=True, index=True)
    child_id = Column(Integer, ForeignKey("children.id"), nullable=False)
    vaccine_id = Column(Integer, ForeignKey("vaccines.id"), nullable=True)
    vaccine_name = Column(String, nullable=False)
    scheduled_date = Column(DateTime, nullable=False)
    administered_date = Column(DateTime, nullable=True)
    administered_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    batch_number = Column(String, nullable=True)
    next_due_date = Column(DateTime, nullable=True)
    status = Column(String, default="scheduled")
    reaction_notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    child = relationship("Child", back_populates="vaccinations")

# ==================== BATCH 2 - COMMUNICATION TABLES ====================

class SMSLog(Base):
    __tablename__ = "sms_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    recipient_phone = Column(String, nullable=False)
    recipient_name = Column(String, nullable=True)
    message = Column(Text, nullable=False)
    language = Column(String, default="en")
    type = Column(String, nullable=False)
    status = Column(String, default="pending")
    provider_response = Column(Text, nullable=True)
    sent_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)

class USSDSession(Base):
    __tablename__ = "ussd_sessions"
    
    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String, unique=True, index=True, nullable=False)
    phone_number = Column(String, nullable=False)
    current_menu = Column(String, default="main")
    data = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    expires_at = Column(DateTime(timezone=True), nullable=True)

# ==================== BATCH 4 - SECURITY TABLES ====================

class LoginAttempt(Base):
    __tablename__ = "login_attempts"
    
    id = Column(Integer, primary_key=True, index=True)
    ip_address = Column(String, nullable=False)
    phone = Column(String, nullable=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    success = Column(Boolean, default=False)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())

class BlockedIP(Base):
    __tablename__ = "blocked_ips"
    
    id = Column(Integer, primary_key=True, index=True)
    ip_address = Column(String, unique=True, index=True, nullable=False)
    reason = Column(String, nullable=False)
    blocked_until = Column(DateTime(timezone=True), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

# ==================== BATCH 7 - BOOKING TABLES ====================

class Appointment(Base):
    __tablename__ = "appointments"
    
    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    doctor_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    department = Column(String, nullable=False)
    appointment_type = Column(String, nullable=False)
    appointment_date = Column(DateTime, nullable=False)
    duration_minutes = Column(Integer, default=30)
    status = Column(String, default="scheduled")
    symptoms = Column(Text, nullable=True)
    notes = Column(Text, nullable=True)
    cancellation_reason = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    
    patient = relationship("Patient", backref="appointments")
    doctor = relationship("User", foreign_keys=[doctor_id], backref="doctor_appointments")

class AppointmentReminder(Base):
    __tablename__ = "appointment_reminders"
    
    id = Column(Integer, primary_key=True, index=True)
    appointment_id = Column(Integer, ForeignKey("appointments.id"), nullable=False)
    reminder_type = Column(String, default="sms")
    reminder_time = Column(DateTime, nullable=False)
    sent_at = Column(DateTime, nullable=True)
    status = Column(String, default="pending")
    message = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    appointment = relationship("Appointment", backref="reminders")

class DoctorSchedule(Base):
    __tablename__ = "doctor_schedules"
    
    id = Column(Integer, primary_key=True, index=True)
    doctor_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    day_of_week = Column(Integer, nullable=False)
    start_time = Column(String, nullable=False)
    end_time = Column(String, nullable=False)
    slot_duration = Column(Integer, default=30)
    is_available = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    doctor = relationship("User", foreign_keys=[doctor_id], backref="schedules")

class Holiday(Base):
    __tablename__ = "holidays"
    
    id = Column(Integer, primary_key=True, index=True)
    date = Column(DateTime, nullable=False)
    name = Column(String, nullable=False)
    is_recurring = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

# ==================== PHASE 5 - EMERGENCY TABLES ====================

class Ambulance(Base):
    __tablename__ = "ambulances"
    
    id = Column(Integer, primary_key=True, index=True)
    vehicle_number = Column(String, unique=True, nullable=False)
    driver_name = Column(String, nullable=False)
    driver_phone = Column(String, nullable=False)
    latitude = Column(Float, default=0.0)
    longitude = Column(Float, default=0.0)
    status = Column(String, default="available")
    current_patient_id = Column(Integer, ForeignKey("patients.id"), nullable=True)
    last_update = Column(DateTime(timezone=True), server_default=func.now())
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class EmergencyCall(Base):
    __tablename__ = "emergency_calls"
    
    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=True)
    caller_name = Column(String, nullable=False)
    caller_phone = Column(String, nullable=False)
    location_lat = Column(Float, nullable=False)
    location_lon = Column(Float, nullable=False)
    symptoms = Column(Text, nullable=False)
    priority = Column(String, default="emergency")
    dispatch_id = Column(Integer, nullable=True)
    ambulance_id = Column(Integer, ForeignKey("ambulances.id"), nullable=True)
    status = Column(String, default="pending")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    resolved_at = Column(DateTime(timezone=True), nullable=True)

class TraumaCode(Base):
    __tablename__ = "trauma_codes"
    
    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    code_type = Column(String, nullable=False)
    symptoms = Column(Text, nullable=False)
    vitals = Column(Text, nullable=True)
    responders = Column(Text, nullable=True)
    actions = Column(Text, nullable=True)
    status = Column(String, default="active")
    activated_at = Column(DateTime(timezone=True), server_default=func.now())
    resolved_at = Column(DateTime(timezone=True), nullable=True)
    outcome = Column(String, nullable=True)