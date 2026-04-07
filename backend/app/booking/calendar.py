from datetime import datetime, timedelta
from typing import List, Dict, Optional
from sqlalchemy.orm import Session
from app.models import Appointment, DoctorSchedule, Holiday

class CalendarService:
    """Calendar view service for appointments"""
    
    def get_month_view(self, doctor_id: int, year: int, month: int, db: Session) -> Dict:
        """Get appointment calendar for a specific month"""
        
        start_date = datetime(year, month, 1)
        if month == 12:
            end_date = datetime(year + 1, 1, 1)
        else:
            end_date = datetime(year, month + 1, 1)
        
        appointments = db.query(Appointment).filter(
            Appointment.doctor_id == doctor_id,
            Appointment.appointment_date >= start_date,
            Appointment.appointment_date < end_date,
            Appointment.status.in_(["scheduled", "confirmed"])
        ).all()
        
        # Build calendar grid
        calendar = []
        current_date = start_date
        
        while current_date < end_date:
            week = []
            for _ in range(7):
                day_appointments = [apt for apt in appointments if apt.appointment_date.date() == current_date.date()]
                week.append({
                    "date": current_date.isoformat(),
                    "day": current_date.day,
                    "month": current_date.month,
                    "year": current_date.year,
                    "is_today": current_date.date() == datetime.now().date(),
                    "appointments": len(day_appointments),
                    "appointment_details": [
                        {
                            "id": apt.id,
                            "time": apt.appointment_date.strftime("%H:%M"),
                            "patient_name": apt.patient.first_name + " " + apt.patient.last_name if apt.patient else "Unknown",
                            "type": apt.appointment_type,
                            "status": apt.status
                        } for apt in day_appointments
                    ]
                })
                current_date += timedelta(days=1)
            calendar.append(week)
        
        return {
            "year": year,
            "month": month,
            "calendar": calendar,
            "total_appointments": len(appointments)
        }
    
    def get_week_view(self, doctor_id: int, date: datetime, db: Session) -> Dict:
        """Get appointment calendar for a specific week"""
        
        # Get start of week (Monday)
        start_of_week = date - timedelta(days=date.weekday())
        start_of_week = start_of_week.replace(hour=0, minute=0, second=0, microsecond=0)
        end_of_week = start_of_week + timedelta(days=7)
        
        appointments = db.query(Appointment).filter(
            Appointment.doctor_id == doctor_id,
            Appointment.appointment_date >= start_of_week,
            Appointment.appointment_date < end_of_week,
            Appointment.status.in_(["scheduled", "confirmed"])
        ).all()
        
        week_days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
        week_data = []
        
        for i in range(7):
            day_date = start_of_week + timedelta(days=i)
            day_appointments = [apt for apt in appointments if apt.appointment_date.date() == day_date.date()]
            
            week_data.append({
                "day": week_days[i],
                "date": day_date.isoformat(),
                "is_today": day_date.date() == datetime.now().date(),
                "appointments": [
                    {
                        "id": apt.id,
                        "time": apt.appointment_date.strftime("%H:%M"),
                        "patient_name": apt.patient.first_name + " " + apt.patient.last_name if apt.patient else "Unknown",
                        "type": apt.appointment_type,
                        "duration": apt.duration_minutes,
                        "status": apt.status
                    } for apt in day_appointments
                ]
            })
        
        return {
            "week_data": week_data,
            "total_appointments": len(appointments)
        }
    
    def get_day_view(self, doctor_id: int, date: datetime, db: Session) -> Dict:
        """Get detailed schedule for a specific day"""
        
        start_of_day = date.replace(hour=0, minute=0, second=0, microsecond=0)
        end_of_day = start_of_day + timedelta(days=1)
        
        appointments = db.query(Appointment).filter(
            Appointment.doctor_id == doctor_id,
            Appointment.appointment_date >= start_of_day,
            Appointment.appointment_date < end_of_day,
            Appointment.status.in_(["scheduled", "confirmed"])
        ).order_by(Appointment.appointment_date).all()
        
        # Get doctor's schedule for this day
        day_of_week = date.weekday()
        schedule = db.query(DoctorSchedule).filter(
            DoctorSchedule.doctor_id == doctor_id,
            DoctorSchedule.day_of_week == day_of_week,
            DoctorSchedule.is_available == True
        ).first()
        
        # Generate time slots
        time_slots = []
        if schedule:
            start_hour, start_min = map(int, schedule.start_time.split(":"))
            end_hour, end_min = map(int, schedule.end_time.split(":"))
            
            current_time = datetime(date.year, date.month, date.day, start_hour, start_min)
            end_time = datetime(date.year, date.month, date.day, end_hour, end_min)
            
            while current_time < end_time:
                slot_end = current_time + timedelta(minutes=30)
                appointment = next((apt for apt in appointments if apt.appointment_date >= current_time and apt.appointment_date < slot_end), None)
                
                time_slots.append({
                    "time": current_time.strftime("%H:%M"),
                    "is_available": appointment is None,
                    "appointment": {
                        "id": appointment.id,
                        "patient_name": appointment.patient.first_name + " " + appointment.patient.last_name if appointment and appointment.patient else None,
                        "type": appointment.appointment_type if appointment else None,
                        "duration": appointment.duration_minutes if appointment else None
                    } if appointment else None
                })
                current_time += timedelta(minutes=30)
        
        return {
            "date": date.isoformat(),
            "day_name": date.strftime("%A"),
            "schedule": schedule,
            "time_slots": time_slots,
            "appointments": [
                {
                    "id": apt.id,
                    "time": apt.appointment_date.strftime("%H:%M"),
                    "patient_name": apt.patient.first_name + " " + apt.patient.last_name if apt.patient else "Unknown",
                    "type": apt.appointment_type,
                    "duration": apt.duration_minutes,
                    "symptoms": apt.symptoms,
                    "status": apt.status
                } for apt in appointments
            ],
            "total_appointments": len(appointments)
        }

calendar_service = CalendarService()