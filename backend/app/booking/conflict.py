from datetime import datetime, timedelta
from typing import List, Dict, Optional, Tuple
from sqlalchemy.orm import Session
from app.models import Appointment, DoctorSchedule

class ConflictDetector:
    """Detect and resolve appointment conflicts"""
    
    def check_conflict(self, doctor_id: int, start_time: datetime, 
                       duration: int, db: Session) -> Tuple[bool, Optional[Dict]]:
        """Check if a time slot conflicts with existing appointments"""
        
        end_time = start_time + timedelta(minutes=duration)
        
        # Check existing appointments
        conflicting = db.query(Appointment).filter(
            Appointment.doctor_id == doctor_id,
            Appointment.appointment_date < end_time,
            Appointment.appointment_date + timedelta(minutes=Appointment.duration_minutes) > start_time,
            Appointment.status.in_(["scheduled", "confirmed"])
        ).first()
        
        if conflicting:
            return True, {
                "conflict_id": conflicting.id,
                "conflict_start": conflicting.appointment_date.isoformat(),
                "conflict_end": (conflicting.appointment_date + timedelta(minutes=conflicting.duration_minutes)).isoformat(),
                "patient_name": conflicting.patient.first_name + " " + conflicting.patient.last_name if conflicting.patient else "Unknown",
                "reason": "Time slot overlaps with existing appointment"
            }
        
        return False, None
    
    def suggest_alternatives(self, doctor_id: int, preferred_time: datetime,
                            duration: int, db: Session, max_suggestions: int = 5) -> List[Dict]:
        """Suggest alternative time slots when conflict occurs"""
        
        suggestions = []
        search_days = 14
        
        for days_offset in range(1, search_days + 1):
            # Check future dates
            for sign in [1]:
                check_date = preferred_time + timedelta(days=days_offset * sign)
                
                # Try different times of day
                for hour in [9, 10, 11, 14, 15, 16]:
                    candidate_time = check_date.replace(hour=hour, minute=0, second=0, microsecond=0)
                    
                    has_conflict, conflict = self.check_conflict(doctor_id, candidate_time, duration, db)
                    if not has_conflict:
                        suggestions.append({
                            "suggested_time": candidate_time.isoformat(),
                            "date": candidate_time.strftime("%Y-%m-%d"),
                            "time": candidate_time.strftime("%H:%M"),
                            "days_from_preferred": days_offset,
                            "reason": "Alternative time slot"
                        })
                        
                        if len(suggestions) >= max_suggestions:
                            return suggestions
        
        return suggestions
    
    def resolve_conflict(self, doctor_id: int, start_time: datetime,
                        duration: int, resolution_strategy: str = "reschedule",
                        db: Session = None) -> Dict:
        """Automatically resolve scheduling conflicts"""
        
        has_conflict, conflict = self.check_conflict(doctor_id, start_time, duration, db)
        
        if not has_conflict:
            return {"resolved": True, "action": "no_conflict", "original_time": start_time.isoformat()}
        
        if resolution_strategy == "reschedule":
            alternatives = self.suggest_alternatives(doctor_id, start_time, duration, db, 3)
            return {
                "resolved": False,
                "action": "reschedule_needed",
                "conflict": conflict,
                "alternatives": alternatives
            }
        
        elif resolution_strategy == "extend":
            # Try to extend the day
            return {
                "resolved": False,
                "action": "extend_hours_needed",
                "conflict": conflict
            }
        
        return {
            "resolved": False,
            "action": "manual_review_needed",
            "conflict": conflict
        }

conflict_detector = ConflictDetector()