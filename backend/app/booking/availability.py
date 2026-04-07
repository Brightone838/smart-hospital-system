from datetime import datetime, timedelta
from typing import List, Dict, Optional
from sqlalchemy.orm import Session
from app.models import DoctorSchedule, Holiday, Appointment

class AvailabilityService:
    """Real-time availability checking service"""
    
    def check_doctor_availability(self, doctor_id: int, date: datetime, db: Session) -> Dict:
        """Check if doctor is available on a specific date"""
        
        day_of_week = date.weekday()
        
        # Check if doctor has schedule for this day
        schedule = db.query(DoctorSchedule).filter(
            DoctorSchedule.doctor_id == doctor_id,
            DoctorSchedule.day_of_week == day_of_week,
            DoctorSchedule.is_available == True
        ).first()
        
        if not schedule:
            return {"available": False, "reason": "Doctor not scheduled on this day"}
        
        # Check if holiday
        holiday = db.query(Holiday).filter(Holiday.date == date.date()).first()
        if holiday:
            return {"available": False, "reason": f"Holiday: {holiday.name}"}
        
        # Check if fully booked
        start_of_day = date.replace(hour=0, minute=0, second=0, microsecond=0)
        end_of_day = start_of_day + timedelta(days=1)
        
        appointments = db.query(Appointment).filter(
            Appointment.doctor_id == doctor_id,
            Appointment.appointment_date >= start_of_day,
            Appointment.appointment_date < end_of_day,
            Appointment.status.in_(["scheduled", "confirmed"])
        ).count()
        
        # Calculate max appointments per day
        start_hour, start_min = map(int, schedule.start_time.split(":"))
        end_hour, end_min = map(int, schedule.end_time.split(":"))
        total_minutes = (end_hour * 60 + end_min) - (start_hour * 60 + start_min)
        max_appointments = total_minutes // schedule.slot_duration
        
        is_fully_booked = appointments >= max_appointments
        
        return {
            "available": not is_fully_booked,
            "schedule": {
                "start_time": schedule.start_time,
                "end_time": schedule.end_time,
                "slot_duration": schedule.slot_duration
            },
            "appointments_booked": appointments,
            "max_appointments": max_appointments,
            "remaining_slots": max_appointments - appointments if not is_fully_booked else 0
        }
    
    def get_doctor_availability_week(self, doctor_id: int, start_date: datetime, db: Session) -> List[Dict]:
        """Get doctor availability for a week"""
        
        week_availability = []
        
        for i in range(7):
            current_date = start_date + timedelta(days=i)
            availability = self.check_doctor_availability(doctor_id, current_date, db)
            week_availability.append({
                "date": current_date.isoformat(),
                "day": current_date.strftime("%A"),
                "available": availability["available"],
                "reason": availability.get("reason"),
                "remaining_slots": availability.get("remaining_slots", 0) if availability["available"] else 0
            })
        
        return week_availability
    
    def get_all_doctors_availability(self, date: datetime, db: Session) -> List[Dict]:
        """Get availability for all doctors on a specific date"""
        
        from app.models import User
        
        doctors = db.query(User).filter(User.role.in_(["doctor", "admin"])).all()
        
        availability = []
        for doctor in doctors:
            doctor_availability = self.check_doctor_availability(doctor.id, date, db)
            availability.append({
                "doctor_id": doctor.id,
                "doctor_name": doctor.full_name,
                "available": doctor_availability["available"],
                "remaining_slots": doctor_availability.get("remaining_slots", 0) if doctor_availability["available"] else 0
            })
        
        return availability
    
    def get_next_available_slot(self, doctor_id: int, preferred_date: datetime, duration: int, db: Session) -> Optional[Dict]:
        """Find the next available slot for a doctor"""
        
        from app.booking.scheduler import smart_scheduler
        
        search_days = 30
        for days_offset in range(search_days):
            check_date = preferred_date + timedelta(days=days_offset)
            slots = smart_scheduler.find_available_slots(doctor_id, check_date, duration, db)
            
            if slots:
                return {
                    "available": True,
                    "date": check_date.isoformat(),
                    "slot": slots[0],
                    "days_from_preferred": days_offset
                }
        
        return {"available": False, "message": "No available slots in the next 30 days"}

availability_service = AvailabilityService()