from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from datetime import datetime
from typing import Optional

from app.database import get_db
from app.models import User, AuditLog
from app.security.auth import get_current_user, get_current_doctor, get_current_admin
from app.emergency.ambulance_tracker import ambulance_tracker, AmbulanceStatus
from app.emergency.dispatch import dispatch_service
from app.emergency.er_prep import er_prep_service
from app.emergency.trauma import trauma_service

router = APIRouter(prefix="/emergency", tags=["Emergency"])

# ==================== AMBULANCE ENDPOINTS ====================

@router.get("/ambulances")
def get_all_ambulances(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get all ambulances with current status"""
    return ambulance_tracker.get_all_ambulances()

@router.get("/ambulances/{ambulance_id}")
def get_ambulance(
    ambulance_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get specific ambulance by ID"""
    ambulance = ambulance_tracker.get_ambulance(ambulance_id)
    if not ambulance:
        raise HTTPException(status_code=404, detail="Ambulance not found")
    return ambulance

@router.put("/ambulances/{ambulance_id}/location")
def update_ambulance_location(
    ambulance_id: int,
    latitude: float,
    longitude: float,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update ambulance GPS location"""
    result = ambulance_tracker.update_location(ambulance_id, latitude, longitude)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result

@router.put("/ambulances/{ambulance_id}/status")
def update_ambulance_status(
    ambulance_id: int,
    status: str,
    patient_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update ambulance status"""
    try:
        ambulance_status = AmbulanceStatus(status)
        result = ambulance_tracker.update_status(ambulance_id, ambulance_status, patient_id)
        if "error" in result:
            raise HTTPException(status_code=404, detail=result["error"])
        return result
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid status")

@router.get("/ambulances/nearest")
def get_nearest_ambulance(
    latitude: float,
    longitude: float,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Find nearest available ambulance"""
    result = ambulance_tracker.get_nearest_ambulance(latitude, longitude)
    if not result:
        raise HTTPException(status_code=404, detail="No available ambulances")
    return result

# ==================== DISPATCH ENDPOINTS ====================

@router.post("/dispatch")
def dispatch_ambulance(
    patient_id: int,
    patient_name: str,
    patient_phone: str,
    location_lat: float,
    location_lon: float,
    symptoms: str,
    priority: str = "emergency",
    background_tasks: BackgroundTasks = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Dispatch nearest ambulance to emergency"""
    
    result = dispatch_service.dispatch_ambulance(
        patient_id, patient_name, patient_phone,
        location_lat, location_lon, symptoms, priority
    )
    
    if not result["success"]:
        raise HTTPException(status_code=404, detail=result["message"])
    
    # Log action
    audit = AuditLog(
        user_id=current_user.id,
        action="AMBULANCE_DISPATCHED",
        resource="emergency",
        resource_id=str(result["dispatch_id"])
    )
    db.add(audit)
    db.commit()
    
    # Prepare ER in background
    if background_tasks:
        background_tasks.add_task(
            er_prep_service.prepare_er,
            patient_id, patient_name, symptoms, priority,
            result["eta_minutes"]
        )
    
    return result

@router.get("/dispatch/active")
def get_active_dispatches(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get all active dispatches"""
    return dispatch_service.get_all_active_dispatches()

@router.get("/dispatch/{dispatch_id}")
def get_dispatch(
    dispatch_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get specific dispatch"""
    dispatch = dispatch_service.get_active_dispatch(dispatch_id)
    if not dispatch:
        raise HTTPException(status_code=404, detail="Dispatch not found")
    return dispatch

@router.put("/dispatch/{dispatch_id}/cancel")
def cancel_dispatch(
    dispatch_id: int,
    reason: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Cancel active dispatch"""
    result = dispatch_service.cancel_dispatch(dispatch_id, reason)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result

# ==================== ER PREPARATION ENDPOINTS ====================

@router.post("/er/prepare")
def prepare_er(
    patient_id: int,
    patient_name: str,
    symptoms: str,
    priority: str,
    eta_minutes: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Prepare ER for incoming emergency patient"""
    result = er_prep_service.prepare_er(
        patient_id, patient_name, symptoms, priority, eta_minutes
    )
    return result

@router.get("/er/preparation/{prep_id}")
def get_er_preparation(
    prep_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get ER preparation by ID"""
    prep = er_prep_service.get_preparation(prep_id)
    if not prep:
        raise HTTPException(status_code=404, detail="Preparation not found")
    return prep

# ==================== TRAUMA CODE ENDPOINTS ====================

@router.post("/trauma/activate")
def activate_trauma_code(
    patient_id: int,
    patient_name: str,
    symptoms: str,
    heart_rate: Optional[int] = None,
    oxygen_saturation: Optional[int] = None,
    temperature: Optional[float] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_doctor)
):
    """Activate trauma code for emergency patient"""
    
    vitals = {}
    if heart_rate:
        vitals["heart_rate"] = heart_rate
    if oxygen_saturation:
        vitals["oxygen_saturation"] = oxygen_saturation
    if temperature:
        vitals["temperature"] = temperature
    
    result = trauma_service.activate_trauma_code(
        patient_id, patient_name, symptoms, vitals
    )
    
    # Log action
    audit = AuditLog(
        user_id=current_user.id,
        action="TRAUMA_CODE_ACTIVATED",
        resource="emergency",
        resource_id=str(result["code_id"])
    )
    db.add(audit)
    db.commit()
    
    return result

@router.get("/trauma/active")
def get_active_trauma_codes(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get all active trauma codes"""
    return trauma_service.get_all_active_codes()

@router.put("/trauma/{code_id}/resolve")
def resolve_trauma_code(
    code_id: int,
    outcome: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_doctor)
):
    """Resolve active trauma code"""
    result = trauma_service.resolve_code(code_id, outcome)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result