from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from typing import List, Optional

from app.database import get_db
from app.models import Child, Vaccine, ChildVaccination, User, AuditLog
from app.schemas import VaccineScheduleResponse
from app.security.auth import get_current_user

# Import vaccination services
from app.vaccination.coverage import vaccination_coverage_service
from app.vaccination.stock import vaccine_stock_service
from app.vaccination.reminders import vaccine_reminder_service

router = APIRouter(prefix="/vaccinations", tags=["Vaccinations"])

# Kenya National Immunization Schedule (17 vaccines)
KENYA_VACCINE_SCHEDULE = [
    {"name": "BCG", "age_days": 0, "dose": 1, "description": "Tuberculosis"},
    {"name": "Polio 0 (OPV)", "age_days": 0, "dose": 1, "description": "Polio"},
    {"name": "Hepatitis B (Birth dose)", "age_days": 0, "dose": 1, "description": "Hepatitis B"},
    {"name": "DPT-HepB-Hib 1", "age_days": 42, "dose": 1, "description": "Diphtheria, Tetanus, Pertussis, Hepatitis B, Hib"},
    {"name": "Pneumococcal 1 (PCV10)", "age_days": 42, "dose": 1, "description": "Pneumonia"},
    {"name": "Rotavirus 1", "age_days": 42, "dose": 1, "description": "Rotavirus"},
    {"name": "DPT-HepB-Hib 2", "age_days": 70, "dose": 2, "description": "Diphtheria, Tetanus, Pertussis, Hepatitis B, Hib"},
    {"name": "Pneumococcal 2 (PCV10)", "age_days": 70, "dose": 2, "description": "Pneumonia"},
    {"name": "Rotavirus 2", "age_days": 70, "dose": 2, "description": "Rotavirus"},
    {"name": "DPT-HepB-Hib 3", "age_days": 98, "dose": 3, "description": "Diphtheria, Tetanus, Pertussis, Hepatitis B, Hib"},
    {"name": "Pneumococcal 3 (PCV10)", "age_days": 98, "dose": 3, "description": "Pneumonia"},
    {"name": "Rotavirus 3", "age_days": 98, "dose": 3, "description": "Rotavirus"},
    {"name": "Measles-Rubella 1", "age_days": 270, "dose": 1, "description": "Measles and Rubella"},
    {"name": "Yellow Fever", "age_days": 270, "dose": 1, "description": "Yellow Fever"},
    {"name": "Measles-Rubella 2", "age_days": 540, "dose": 2, "description": "Measles and Rubella"},
    {"name": "Typhoid", "age_days": 730, "dose": 1, "description": "Typhoid"},
    {"name": "HPV (Girls)", "age_days": 3650, "dose": 2, "description": "Human Papillomavirus"}
]

# ==================== BASIC VACCINATION ENDPOINTS ====================

@router.get("/schedule/{child_id}", response_model=List[VaccineScheduleResponse])
def get_vaccine_schedule(
    child_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    child = db.query(Child).filter(Child.id == child_id).first()
    if not child:
        raise HTTPException(status_code=404, detail="Child not found")
    
    schedule = []
    birth_date = child.date_of_birth
    
    for vaccine in KENYA_VACCINE_SCHEDULE:
        due_date = birth_date + timedelta(days=vaccine["age_days"])
        
        # Check if already administered
        existing = db.query(ChildVaccination).filter(
            ChildVaccination.child_id == child_id,
            ChildVaccination.vaccine_name == vaccine["name"]
        ).first()
        
        status = "administered" if existing and existing.administered_date else "scheduled"
        
        schedule.append(VaccineScheduleResponse(
            vaccine_name=vaccine["name"],
            due_date=due_date,
            dose_number=vaccine["dose"],
            status=status
        ))
    
    return schedule

@router.post("/administer/{child_id}/{vaccine_name}")
def administer_vaccine(
    child_id: int,
    vaccine_name: str,
    batch_number: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    child = db.query(Child).filter(Child.id == child_id).first()
    if not child:
        raise HTTPException(status_code=404, detail="Child not found")
    
    # Find the vaccine in schedule
    vaccine_info = None
    for v in KENYA_VACCINE_SCHEDULE:
        if v["name"].lower() == vaccine_name.lower():
            vaccine_info = v
            break
    
    if not vaccine_info:
        raise HTTPException(status_code=404, detail="Vaccine not found in schedule")
    
    # Check if already administered
    existing = db.query(ChildVaccination).filter(
        ChildVaccination.child_id == child_id,
        ChildVaccination.vaccine_name == vaccine_name
    ).first()
    
    if existing and existing.administered_date:
        raise HTTPException(status_code=400, detail="Vaccine already administered")
    
    # Deduct from stock
    stock_result = vaccine_stock_service.deduct_stock(vaccine_name, 1)
    if "error" in stock_result:
        raise HTTPException(status_code=400, detail=stock_result["error"])
    
    if existing:
        vaccination = existing
        vaccination.administered_date = datetime.now()
        vaccination.batch_number = batch_number
        vaccination.status = "administered"
        vaccination.administered_by = current_user.id
    else:
        vaccination = ChildVaccination(
            child_id=child_id,
            vaccine_name=vaccine_name,
            scheduled_date=child.date_of_birth + timedelta(days=vaccine_info["age_days"]),
            administered_date=datetime.now(),
            batch_number=batch_number,
            status="administered",
            administered_by=current_user.id
        )
        db.add(vaccination)
    
    db.commit()
    
    # Log action
    audit = AuditLog(
        user_id=current_user.id,
        action="VACCINE_ADMINISTERED",
        resource="vaccination",
        resource_id=f"{child_id}-{vaccine_name}"
    )
    db.add(audit)
    db.commit()
    
    return {"message": f"{vaccine_name} administered successfully to {child.first_name} {child.last_name}"}

@router.get("/upcoming")
def get_upcoming_vaccinations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get all children with vaccines due in next 30 days"""
    today = datetime.now().date()
    next_month = today + timedelta(days=30)
    
    upcoming = []
    children = db.query(Child).all()
    
    for child in children:
        for vaccine in KENYA_VACCINE_SCHEDULE:
            due_date = child.date_of_birth + timedelta(days=vaccine["age_days"])
            
            if today <= due_date <= next_month:
                # Check if not already administered
                existing = db.query(ChildVaccination).filter(
                    ChildVaccination.child_id == child.id,
                    ChildVaccination.vaccine_name == vaccine["name"]
                ).first()
                
                if not existing or not existing.administered_date:
                    upcoming.append({
                        "child_name": f"{child.first_name} {child.last_name}",
                        "child_id": child.id,
                        "vaccine": vaccine["name"],
                        "due_date": due_date,
                        "days_until_due": (due_date - today).days,
                        "mother_phone": child.mother.phone if child.mother else None
                    })
    
    return upcoming

# ==================== VACCINATION COVERAGE ENDPOINTS ====================

@router.get("/coverage")
def get_vaccination_coverage(
    region: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get vaccination coverage rates"""
    return vaccination_coverage_service.calculate_coverage(db, region)

@router.get("/coverage/dropout")
def get_dropout_rate(
    vaccine_series: List[str],
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Calculate dropout rate between vaccine doses"""
    return vaccination_coverage_service.get_dropout_rate(db, vaccine_series)

@router.get("/coverage/trend")
def get_coverage_trend(
    months: int = 12,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get vaccination coverage trend"""
    return vaccination_coverage_service.get_coverage_trend(db, months)

# ==================== VACCINE STOCK ENDPOINTS ====================

@router.get("/stock")
def get_vaccine_stock(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get current vaccine inventory"""
    return vaccine_stock_service.vaccine_stock

@router.post("/stock/add")
def add_vaccine_stock(
    vaccine_name: str,
    quantity: int,
    batch_number: str,
    expiry_date: str,
    unit_cost: float,
    reorder_level: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Add new vaccine stock"""
    return vaccine_stock_service.add_stock(vaccine_name, quantity, batch_number, expiry_date, unit_cost, reorder_level)

@router.post("/stock/deduct")
def deduct_vaccine_stock(
    vaccine_name: str,
    quantity: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Deduct vaccine stock when administered"""
    return vaccine_stock_service.deduct_stock(vaccine_name, quantity)

@router.get("/stock/alerts/low")
def get_low_stock_alerts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get low stock alerts"""
    return vaccine_stock_service.get_low_stock_alerts()

@router.get("/stock/alerts/expiring")
def get_expiring_stock(
    days: int = 90,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get expiring stock alerts"""
    return vaccine_stock_service.get_expiring_stock(days)

@router.get("/stock/summary")
def get_inventory_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get inventory summary"""
    return vaccine_stock_service.get_inventory_summary()

# ==================== VACCINE REMINDER ENDPOINTS ====================

@router.get("/reminders/due")
def get_due_vaccinations(
    days_ahead: int = 30,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get vaccinations due in the next X days"""
    return vaccine_reminder_service.get_due_vaccinations(db, days_ahead)

@router.get("/reminders/overdue")
def get_overdue_vaccinations(
    max_days_overdue: int = 90,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get overdue vaccinations"""
    return vaccine_reminder_service.get_overdue_vaccinations(db, max_days_overdue)

@router.post("/reminders/send/{child_id}/{vaccine_name}")
def send_vaccine_reminder(
    child_id: int,
    vaccine_name: str,
    language: str = "en",
    background_tasks: BackgroundTasks = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Send vaccine reminder to parent"""
    
    child = db.query(Child).filter(Child.id == child_id).first()
    if not child:
        raise HTTPException(status_code=404, detail="Child not found")
    
    # Find due date
    due_date = None
    for vaccine in KENYA_VACCINE_SCHEDULE:
        if vaccine["name"].lower() == vaccine_name.lower():
            due_date = child.date_of_birth + timedelta(days=vaccine["age_days"])
            break
    
    if not due_date:
        raise HTTPException(status_code=404, detail="Vaccine not found in schedule")
    
    mother_phone = child.mother.phone if child.mother else None
    if not mother_phone:
        raise HTTPException(status_code=404, detail="Mother's phone not found")
    
    message = vaccine_reminder_service.generate_reminder_message(
        f"{child.first_name} {child.last_name}", vaccine_name, due_date, language
    )
    
    # Log reminder
    vaccine_reminder_service.log_reminder(child_id, vaccine_name, mother_phone, message)
    
    # Send SMS in background
    if background_tasks:
        from app.communication.sms_service import sms_service
        background_tasks.add_task(sms_service.send_sms, mother_phone, message)
    
    return {"message": f"Reminder sent to {mother_phone}", "message_content": message}

@router.get("/reminders/logs")
def get_reminder_logs(
    child_id: Optional[int] = None,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get vaccine reminder logs"""
    return vaccine_reminder_service.get_reminder_logs(child_id, limit)

@router.get("/reminders/statistics")
def get_reminder_statistics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get reminder statistics"""
    return vaccine_reminder_service.get_reminder_statistics(db)

# ==================== VACCINE CATALOG ENDPOINTS ====================

@router.get("/catalog")
def get_vaccine_catalog(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get complete vaccine catalog with schedule"""
    return KENYA_VACCINE_SCHEDULE

@router.get("/catalog/{vaccine_name}")
def get_vaccine_details(
    vaccine_name: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get details of a specific vaccine"""
    for vaccine in KENYA_VACCINE_SCHEDULE:
        if vaccine["name"].lower() == vaccine_name.lower():
            return vaccine
    raise HTTPException(status_code=404, detail="Vaccine not found")