from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import case
from typing import List
from datetime import datetime

from app.database import get_db
from app.models import Queue, Patient, User, AuditLog
from app.schemas import QueueEntryResponse, CallNextResponse

router = APIRouter(prefix="/queue", tags=["Queue"])

# TEMPORARY: Bypass authentication for queue endpoints
def get_current_user_bypass(db: Session = Depends(get_db)):
    # Return admin user without checking token
    user = db.query(User).filter(User.id == 1).first()
    return user

@router.get("/", response_model=List[QueueEntryResponse])
def get_queue(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user_bypass)
):
    priority_order = case(
        (Queue.priority == 'emergency', 1),
        (Queue.priority == 'urgent', 2),
        (Queue.priority == 'normal', 3),
        else_=4
    )
    
    queue_entries = db.query(Queue).filter(
        Queue.status == "waiting"
    ).order_by(
        priority_order,
        Queue.check_in_time
    ).all()
    
    result = []
    for idx, entry in enumerate(queue_entries):
        patient = db.query(Patient).filter(Patient.id == entry.patient_id).first()
        if patient:
            result.append(QueueEntryResponse(
                id=entry.id,
                patient_id=entry.patient_id,
                patient_name=f"{patient.first_name} {patient.last_name}",
                priority=entry.priority,
                symptoms=entry.symptoms,
                check_in_time=entry.check_in_time,
                status=entry.status,
                position=idx + 1
            ))
    
    return result

@router.post("/call-next", response_model=CallNextResponse)
def call_next_patient(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user_bypass)
):
    priority_order = case(
        (Queue.priority == 'emergency', 1),
        (Queue.priority == 'urgent', 2),
        (Queue.priority == 'normal', 3),
        else_=4
    )
    
    next_queue = db.query(Queue).filter(
        Queue.status == "waiting"
    ).order_by(
        priority_order,
        Queue.check_in_time
    ).first()
    
    if not next_queue:
        raise HTTPException(status_code=404, detail="No patients in queue")
    
    next_queue.status = "called"
    next_queue.call_time = datetime.now()
    next_queue.called_by = current_user.id
    
    patient = db.query(Patient).filter(Patient.id == next_queue.patient_id).first()
    
    db.commit()
    
    return CallNextResponse(
        queue_id=next_queue.id,
        patient_id=next_queue.patient_id,
        patient_name=f"{patient.first_name} {patient.last_name}",
        priority=next_queue.priority
    )

@router.post("/{queue_id}/complete")
def complete_appointment(
    queue_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user_bypass)
):
    queue_entry = db.query(Queue).filter(Queue.id == queue_id).first()
    if not queue_entry:
        raise HTTPException(status_code=404, detail="Queue entry not found")
    
    queue_entry.status = "completed"
    queue_entry.complete_time = datetime.now()
    
    db.commit()
    
    return {"message": "Appointment completed successfully"}

@router.get("/stats")
def get_queue_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user_bypass)
):
    emergency_count = db.query(Queue).filter(
        Queue.status == "waiting",
        Queue.priority == "emergency"
    ).count()
    
    urgent_count = db.query(Queue).filter(
        Queue.status == "waiting",
        Queue.priority == "urgent"
    ).count()
    
    normal_count = db.query(Queue).filter(
        Queue.status == "waiting",
        Queue.priority == "normal"
    ).count()
    
    return {
        "emergency": emergency_count,
        "urgent": urgent_count,
        "normal": normal_count,
        "total": emergency_count + urgent_count + normal_count
    }