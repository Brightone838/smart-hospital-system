from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime
import secrets

from app.database import get_db
from app.models import Patient, User, Queue, AuditLog
from app.schemas import PatientCreate, PatientResponse, TriageResponse
from app.ai.triage_engine import triage_engine
from app.security.auth import get_current_user

router = APIRouter(prefix="/patients", tags=["Patients"])

def generate_mrn():
    """Generate unique Medical Record Number"""
    timestamp = datetime.now().strftime("%Y%m%d")
    random_suffix = secrets.token_hex(4).upper()
    return f"MRN-{timestamp}-{random_suffix}"

@router.post("/register", response_model=PatientResponse)
def register_patient(
    patient_data: PatientCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Generate unique MRN
    mrn = generate_mrn()
    while db.query(Patient).filter(Patient.mrn == mrn).first():
        mrn = generate_mrn()
    
    # Create patient
    patient = Patient(
        mrn=mrn,
        first_name=patient_data.first_name,
        last_name=patient_data.last_name,
        date_of_birth=patient_data.date_of_birth,
        gender=patient_data.gender,
        phone=patient_data.phone,
        email=patient_data.email,
        id_number=patient_data.id_number,
        blood_type=patient_data.blood_type,
        allergies=patient_data.allergies,
        address=patient_data.address,
        emergency_contact_name=patient_data.emergency_contact_name,
        emergency_contact_phone=patient_data.emergency_contact_phone,
        registered_by=current_user.id
    )
    
    db.add(patient)
    db.commit()
    db.refresh(patient)
    
    # Run AI Triage if symptoms provided
    triage_result = None
    if patient_data.symptoms:
        triage_result = triage_engine.analyze(patient_data.symptoms)
        
        # Add to queue with AI priority
        queue_entry = Queue(
            patient_id=patient.id,
            priority=triage_result.priority,
            symptoms=patient_data.symptoms,
            ai_priority_score=triage_result.confidence * 100,
            ai_confidence=triage_result.confidence,
            ai_reasoning=triage_result.reasoning,
            status="waiting"
        )
        db.add(queue_entry)
        db.commit()
    
    # Log action
    audit = AuditLog(
        user_id=current_user.id,
        action="PATIENT_REGISTERED",
        resource="patient",
        resource_id=str(patient.id)
    )
    db.add(audit)
    db.commit()
    
    return patient

@router.get("/{patient_id}", response_model=PatientResponse)
def get_patient(
    patient_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

@router.get("/search/by-phone/{phone}")
def search_by_phone(
    phone: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    patients = db.query(Patient).filter(Patient.phone.contains(phone)).limit(10).all()
    return patients

@router.post("/{patient_id}/triage", response_model=TriageResponse)
def triage_patient(
    patient_id: int,
    symptoms: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    result = triage_engine.analyze(symptoms)
    
    # Update or create queue entry
    queue_entry = db.query(Queue).filter(
        Queue.patient_id == patient_id,
        Queue.status == "waiting"
    ).first()
    
    if queue_entry:
        queue_entry.priority = result.priority
        queue_entry.ai_priority_score = result.confidence * 100
        queue_entry.ai_reasoning = result.reasoning
    else:
        queue_entry = Queue(
            patient_id=patient_id,
            priority=result.priority,
            symptoms=symptoms,
            ai_priority_score=result.confidence * 100,
            ai_confidence=result.confidence,
            ai_reasoning=result.reasoning,
            status="waiting"
        )
        db.add(queue_entry)
    
    db.commit()
    
    return result