from datetime import datetime, timedelta
from typing import List, Dict, Optional
from sqlalchemy.orm import Session
from app.models import Appointment, DoctorSchedule, Holiday

class SmartScheduler:
    """Intelligent appointment scheduling algorithm"""
    
    def __init__(self):
        self.default_slot_duration = 30  # minutes
        self.buffer_between_appointments = 5  # minutes
    
    def find_available_slots(self, doctor_id: int, date: datetime, 
                            duration: int = 30, db: Session = None) -> List[Dict]:
        """Find all available time slots for a doctor on a specific date"""
        
        # Get doctor's schedule for that day of week
        day_of_week = date.weekday()
        schedule = db.query(DoctorSchedule).filter(
            DoctorSchedule.doctor_id == doctor_id,
            DoctorSchedule.day_of_week == day_of_week,
            DoctorSchedule.is_available == True
        ).first()
        
        if not schedule:
            return []
        
        # Check if date is a holiday
        holiday = db.query(Holiday).filter(Holiday.date == date.date()).first()
        if holiday:
            return []
        
        # Generate time slots
        start_hour, start_min = map(int, schedule.start_time.split(":"))
        end_hour, end_min = map(int, schedule.end_time.split(":"))
        
        slots = []
        current_time = datetime(date.year, date.month, date.day, start_hour, start_min)
        end_time = datetime(date.year, date.month, date.day, end_hour, end_min)
        
        # Get existing appointments
        existing = db.query(Appointment).filter(
            Appointment.doctor_id == doctor_id,
            Appointment.appointment_date >= current_time,
            Appointment.appointment_date < end_time,
            Appointment.status.in_(["scheduled", "confirmed"])
        ).all()
        
        while current_time + timedelta(minutes=duration) <= end_time:
            slot_end = current_time + timedelta(minutes=duration)
            
            # Check for conflicts
            has_conflict = False
            for apt in existing:
                apt_start = apt.appointment_date
                apt_end = apt_start + timedelta(minutes=apt.duration_minutes)
                
                if not (slot_end <= apt_start or current_time >= apt_end):
                    has_conflict = True
                    break
            
            if not has_conflict:
                slots.append({
                    "start_time": current_time.strftime("%H:%M"),
                    "end_time": slot_end.strftime("%H:%M"),
                    "start_datetime": current_time.isoformat(),
                    "end_datetime": slot_end.isoformat(),
                    "duration": duration
                })
            
            # Move to next slot with buffer
            current_time += timedelta(minutes=duration + self.buffer_between_appointments)
        
        return slots
    
    def suggest_best_time(self, doctor_id: int, preferred_date: datetime,
                         patient_id: int, urgency: str = "normal",
                         db: Session = None) -> Optional[Dict]:
        """Suggest the best appointment time based on urgency and availability"""
        
        # Check preferred date first
        slots = self.find_available_slots(doctor_id, preferred_date, 30, db)
        if slots:
            return slots[0]
        
        # If no slots on preferred date, check nearby dates
        for days_offset in range(1, 14):
            for sign in [1, -1]:
                check_date = preferred_date + timedelta(days=days_offset * sign)
                if check_date < datetime.now():
                    continue
                
                slots = self.find_available_slots(doctor_id, check_date, 30, db)
                if slots:
                    return {
                        "slot": slots[0],
                        "suggested_date": check_date.isoformat(),
                        "original_date": preferred_date.isoformat(),
                        "days_difference": days_offset
                    }
        
        return None
    
    def calculate_optimal_schedule(self, appointments: List[Dict]) -> List[Dict]:
        """Calculate optimal schedule to minimize waiting time"""
        
        # Sort by priority and urgency
        priority_order = {"emergency": 1, "urgent": 2, "normal": 3}
        sorted_appointments = sorted(
            appointments, 
            key=lambda x: (priority_order.get(x.get("priority", "normal"), 4), x.get("requested_date", datetime.now()))
        )
        
        optimized = []
        current_time = datetime.now().replace(minute=0, second=0, microsecond=0)
        
        for apt in sorted_appointments:
            apt["scheduled_time"] = current_time
            apt["waiting_minutes"] = (current_time - apt.get("requested_date", current_time)).total_seconds() / 60
            optimized.append(apt)
            current_time += timedelta(minutes=self.default_slot_duration + self.buffer_between_appointments)
        
        return optimized

smart_scheduler = SmartScheduler()