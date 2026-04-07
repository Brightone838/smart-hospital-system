from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.orm import Session
from datetime import datetime, timedelta, date
from typing import List, Optional

from app.database import get_db
from app.models import User, Patient, Appointment, AppointmentReminder, DoctorSchedule, Holiday, AuditLog
from app.schemas import (
    AppointmentCreate, AppointmentResponse, AppointmentUpdate,
    DoctorScheduleCreate, DoctorScheduleResponse
)
from app.security.auth import get_current_user, get_current_doctor, get_current_admin
from app.communication.sms_service import sms_service

# Import advanced booking modules
from app.booking.scheduler import smart_scheduler
from app.booking.calendar import calendar_service
from app.booking.waitlist import waitlist_service
from app.booking.conflict import conflict_detector
from app.booking.availability import availability_service

router = APIRouter(prefix="/appointments", tags=["Appointments"])

# ==================== BASIC APPOINTMENT ENDPOINTS ====================

@router.post("/book", response_model=AppointmentResponse)
def book_appointment(
    data: AppointmentCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Book a new appointment"""
    
    # Verify patient exists
    patient = db.query(Patient).filter(Patient.id == data.patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Check for conflicts using conflict detector
    has_conflict, conflict = conflict_detector.check_conflict(
        data.doctor_id, data.appointment_date, data.duration_minutes, db
    )
    
    if has_conflict:
        # Suggest alternatives
        alternatives = conflict_detector.suggest_alternatives(
            data.doctor_id, data.appointment_date, data.duration_minutes, db, 3
        )
        raise HTTPException(
            status_code=409,
            detail={
                "message": "Time slot conflict",
                "conflict": conflict,
                "alternatives": alternatives
            }
        )
    
    # Check if holiday
    holiday = db.query(Holiday).filter(
        Holiday.date == data.appointment_date.date()
    ).first()
    
    if holiday:
        raise HTTPException(status_code=400, detail=f"Clinic closed on {holiday.name}")
    
    # Create appointment
    appointment = Appointment(
        patient_id=data.patient_id,
        doctor_id=data.doctor_id,
        department=data.department,
        appointment_type=data.appointment_type,
        appointment_date=data.appointment_date,
        duration_minutes=data.duration_minutes,
        symptoms=data.symptoms,
        notes=data.notes,
        created_by=current_user.id
    )
    
    db.add(appointment)
    db.commit()
    db.refresh(appointment)
    
    # Log action
    audit = AuditLog(
        user_id=current_user.id,
        action="APPOINTMENT_BOOKED",
        resource="appointment",
        resource_id=str(appointment.id)
    )
    db.add(audit)
    db.commit()
    
    # Schedule reminder (24 hours before)
    reminder_time = appointment.appointment_date - timedelta(hours=24)
    if reminder_time > datetime.now():
        reminder = AppointmentReminder(
            appointment_id=appointment.id,
            reminder_type="sms",
            reminder_time=reminder_time
        )
        db.add(reminder)
        db.commit()
    
    # Send confirmation SMS
    def send_confirmation():
        doctor_name = appointment.doctor.full_name if appointment.doctor else "TBD"
        message = f"""Smart Hospital: Appointment confirmed for {appointment.appointment_date.strftime('%Y-%m-%d %H:%M')}.
Department: {appointment.department}
Doctor: Dr. {doctor_name}
Please arrive 15 minutes early. Bring your ID.
Reply HELP for assistance."""
        
        sms_service.send_sms(patient.phone, message)
    
    background_tasks.add_task(send_confirmation)
    
    # Get patient name for response
    appointment.patient_name = f"{patient.first_name} {patient.last_name}"
    if appointment.doctor:
        appointment.doctor_name = appointment.doctor.full_name
    
    return appointment

@router.get("/", response_model=List[AppointmentResponse])
def get_appointments(
    patient_id: Optional[int] = None,
    doctor_id: Optional[int] = None,
    status: Optional[str] = None,
    from_date: Optional[datetime] = None,
    to_date: Optional[datetime] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get appointments with filters"""
    
    query = db.query(Appointment)
    
    if patient_id:
        query = query.filter(Appointment.patient_id == patient_id)
    if doctor_id:
        query = query.filter(Appointment.doctor_id == doctor_id)
    if status:
        query = query.filter(Appointment.status == status)
    if from_date:
        query = query.filter(Appointment.appointment_date >= from_date)
    if to_date:
        query = query.filter(Appointment.appointment_date <= to_date)
    
    appointments = query.order_by(Appointment.appointment_date).all()
    
    # Add names to response
    for apt in appointments:
        patient = db.query(Patient).filter(Patient.id == apt.patient_id).first()
        if patient:
            apt.patient_name = f"{patient.first_name} {patient.last_name}"
        if apt.doctor:
            apt.doctor_name = apt.doctor.full_name
    
    return appointments

@router.get("/upcoming")
def get_upcoming_appointments(
    days: int = 7,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get upcoming appointments for current user"""
    
    today = datetime.now()
    future_date = today + timedelta(days=days)
    
    query = db.query(Appointment).filter(
        Appointment.appointment_date >= today,
        Appointment.appointment_date <= future_date,
        Appointment.status.in_(["scheduled", "confirmed"])
    )
    
    # If doctor, show their appointments
    if current_user.role.value == "doctor":
        query = query.filter(Appointment.doctor_id == current_user.id)
    
    appointments = query.order_by(Appointment.appointment_date).all()
    
    for apt in appointments:
        patient = db.query(Patient).filter(Patient.id == apt.patient_id).first()
        if patient:
            apt.patient_name = f"{patient.first_name} {patient.last_name}"
    
    return appointments

@router.get("/{appointment_id}", response_model=AppointmentResponse)
def get_appointment(
    appointment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    appointment = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    
    patient = db.query(Patient).filter(Patient.id == appointment.patient_id).first()
    if patient:
        appointment.patient_name = f"{patient.first_name} {patient.last_name}"
    if appointment.doctor:
        appointment.doctor_name = appointment.doctor.full_name
    
    return appointment

@router.put("/{appointment_id}/cancel")
def cancel_appointment(
    appointment_id: int,
    reason: str,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    appointment = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    
    appointment.status = "cancelled"
    appointment.cancellation_reason = reason
    db.commit()
    
    # Log action
    audit = AuditLog(
        user_id=current_user.id,
        action="APPOINTMENT_CANCELLED",
        resource="appointment",
        resource_id=str(appointment_id)
    )
    db.add(audit)
    db.commit()
    
    # Send cancellation SMS
    def send_cancellation():
        patient = db.query(Patient).filter(Patient.id == appointment.patient_id).first()
        if patient:
            message = f"""Smart Hospital: Your appointment on {appointment.appointment_date.strftime('%Y-%m-%d %H:%M')} has been cancelled.
Reason: {reason}
Please call us to reschedule."""
            sms_service.send_sms(patient.phone, message)
    
    background_tasks.add_task(send_cancellation)
    
    # Notify waitlist if slot becomes available
    waitlist_service.notify_available_slot(appointment.doctor_id, appointment.appointment_date, db)
    
    return {"message": "Appointment cancelled successfully"}

@router.put("/{appointment_id}/confirm")
def confirm_appointment(
    appointment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_doctor)
):
    appointment = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    
    appointment.status = "confirmed"
    db.commit()
    
    return {"message": "Appointment confirmed"}

@router.put("/{appointment_id}/complete")
def complete_appointment(
    appointment_id: int,
    notes: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_doctor)
):
    appointment = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    
    appointment.status = "completed"
    if notes:
        appointment.notes = notes
    db.commit()
    
    return {"message": "Appointment marked as completed"}

# ==================== DOCTOR SCHEDULE ENDPOINTS ====================

@router.post("/schedules", response_model=DoctorScheduleResponse)
def create_schedule(
    data: DoctorScheduleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_doctor)
):
    """Set doctor's weekly schedule"""
    
    # Check if schedule already exists for this day
    existing = db.query(DoctorSchedule).filter(
        DoctorSchedule.doctor_id == current_user.id,
        DoctorSchedule.day_of_week == data.day_of_week
    ).first()
    
    if existing:
        existing.start_time = data.start_time
        existing.end_time = data.end_time
        existing.slot_duration = data.slot_duration
        existing.is_available = True
        db.commit()
        db.refresh(existing)
        return existing
    
    schedule = DoctorSchedule(
        doctor_id=current_user.id,
        day_of_week=data.day_of_week,
        start_time=data.start_time,
        end_time=data.end_time,
        slot_duration=data.slot_duration
    )
    
    db.add(schedule)
    db.commit()
    db.refresh(schedule)
    
    return schedule

@router.get("/schedules/doctor/{doctor_id}")
def get_doctor_schedule(
    doctor_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    schedules = db.query(DoctorSchedule).filter(
        DoctorSchedule.doctor_id == doctor_id,
        DoctorSchedule.is_available == True
    ).all()
    
    return schedules

@router.get("/available-slots/{doctor_id}")
def get_available_slots(
    doctor_id: int,
    appointment_date: date,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get available time slots for a doctor on a specific date"""
    
    # Use smart scheduler to find slots
    slots = smart_scheduler.find_available_slots(
        doctor_id, 
        datetime(appointment_date.year, appointment_date.month, appointment_date.day),
        30, 
        db
    )
    
    return {"slots": slots, "date": appointment_date.isoformat()}

# ==================== ADVANCED BOOKING ENDPOINTS ====================

@router.get("/calendar/month/{doctor_id}")
def get_month_calendar(
    doctor_id: int,
    year: int,
    month: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get month view calendar for doctor"""
    return calendar_service.get_month_view(doctor_id, year, month, db)

@router.get("/calendar/week/{doctor_id}")
def get_week_calendar(
    doctor_id: int,
    date: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get week view calendar for doctor"""
    target_date = datetime.fromisoformat(date)
    return calendar_service.get_week_view(doctor_id, target_date, db)

@router.get("/calendar/day/{doctor_id}")
def get_day_calendar(
    doctor_id: int,
    date: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get day view calendar for doctor"""
    target_date = datetime.fromisoformat(date)
    return calendar_service.get_day_view(doctor_id, target_date, db)

@router.post("/waitlist/add")
def add_to_waitlist(
    doctor_id: int,
    patient_id: int,
    preferred_date: str,
    reason: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Add patient to waitlist"""
    preferred = datetime.fromisoformat(preferred_date)
    return waitlist_service.add_to_waitlist(doctor_id, patient_id, preferred, reason)

@router.get("/waitlist/{doctor_id}")
def get_waitlist(
    doctor_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get waitlist for doctor"""
    return waitlist_service.get_waitlist(doctor_id)

@router.post("/waitlist/notify/{doctor_id}")
def notify_waitlist(
    doctor_id: int,
    slot_time: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_doctor)
):
    """Notify waitlist of available slot"""
    slot = datetime.fromisoformat(slot_time)
    return waitlist_service.notify_available_slot(doctor_id, slot, db)

@router.delete("/waitlist/{waitlist_id}/{doctor_id}")
def remove_from_waitlist(
    waitlist_id: int,
    doctor_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Remove patient from waitlist"""
    result = waitlist_service.remove_from_waitlist(waitlist_id, doctor_id)
    if not result:
        raise HTTPException(status_code=404, detail="Waitlist entry not found")
    return {"message": "Removed from waitlist"}

@router.get("/waitlist/summary")
def get_waitlist_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    """Get waitlist summary (Admin only)"""
    return waitlist_service.get_waitlist_summary(db)

@router.post("/conflict/check")
def check_conflict(
    doctor_id: int,
    start_time: str,
    duration: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Check if time slot has conflicts"""
    start = datetime.fromisoformat(start_time)
    has_conflict, conflict = conflict_detector.check_conflict(doctor_id, start, duration, db)
    return {"has_conflict": has_conflict, "conflict": conflict}

@router.post("/conflict/resolve")
def resolve_conflict(
    doctor_id: int,
    start_time: str,
    duration: int,
    strategy: str = "reschedule",
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Resolve scheduling conflicts"""
    start = datetime.fromisoformat(start_time)
    return conflict_detector.resolve_conflict(doctor_id, start, duration, strategy, db)

@router.post("/conflict/alternatives")
def get_alternatives(
    doctor_id: int,
    start_time: str,
    duration: int,
    max_suggestions: int = 5,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get alternative time slots when conflict occurs"""
    start = datetime.fromisoformat(start_time)
    return conflict_detector.suggest_alternatives(doctor_id, start, duration, db, max_suggestions)

@router.get("/availability/doctor/{doctor_id}")
def check_doctor_availability(
    doctor_id: int,
    date: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Check doctor availability on specific date"""
    target_date = datetime.fromisoformat(date)
    return availability_service.check_doctor_availability(doctor_id, target_date, db)

@router.get("/availability/week/{doctor_id}")
def get_doctor_availability_week(
    doctor_id: int,
    start_date: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get doctor availability for a week"""
    start = datetime.fromisoformat(start_date)
    return availability_service.get_doctor_availability_week(doctor_id, start, db)

@router.get("/availability/all-doctors")
def get_all_doctors_availability(
    date: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get availability for all doctors on a date"""
    target_date = datetime.fromisoformat(date)
    return availability_service.get_all_doctors_availability(target_date, db)

@router.get("/availability/next-slot/{doctor_id}")
def get_next_available_slot(
    doctor_id: int,
    preferred_date: str,
    duration: int = 30,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Find next available slot for doctor"""
    preferred = datetime.fromisoformat(preferred_date)
    return availability_service.get_next_available_slot(doctor_id, preferred, duration, db)

@router.post("/suggest-time")
def suggest_best_time(
    doctor_id: int,
    preferred_date: str,
    patient_id: int,
    urgency: str = "normal",
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Suggest best appointment time using AI scheduler"""
    preferred = datetime.fromisoformat(preferred_date)
    return smart_scheduler.suggest_best_time(doctor_id, preferred, patient_id, urgency, db)

@router.post("/optimize-schedule")
def optimize_schedule(
    appointments: List[dict],
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    """Optimize appointment schedule (Admin only)"""
    return smart_scheduler.calculate_optimal_schedule(appointments)