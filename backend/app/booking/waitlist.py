from datetime import datetime, timedelta
from typing import List, Dict, Optional
from sqlalchemy.orm import Session
from app.models import Appointment, Patient

class WaitlistService:
    """Manage waitlist for fully booked appointments"""
    
    def __init__(self):
        self.waitlist = {}  # doctor_id -> list of waitlist entries
        self.waitlist_counter = 1
    
    def add_to_waitlist(self, doctor_id: int, patient_id: int, 
                       preferred_date: datetime, reason: str) -> Dict:
        """Add patient to waitlist for a doctor"""
        
        waitlist_id = self.waitlist_counter
        self.waitlist_counter += 1
        
        entry = {
            "waitlist_id": waitlist_id,
            "doctor_id": doctor_id,
            "patient_id": patient_id,
            "preferred_date": preferred_date.isoformat(),
            "reason": reason,
            "added_at": datetime.now().isoformat(),
            "status": "waiting"
        }
        
        if doctor_id not in self.waitlist:
            self.waitlist[doctor_id] = []
        
        self.waitlist[doctor_id].append(entry)
        
        return entry
    
    def get_waitlist(self, doctor_id: int) -> List[Dict]:
        """Get waitlist for a specific doctor"""
        return self.waitlist.get(doctor_id, [])
    
    def notify_available_slot(self, doctor_id: int, slot_time: datetime, db: Session) -> List[Dict]:
        """Notify patients on waitlist when a slot becomes available"""
        
        waitlist_entries = self.waitlist.get(doctor_id, [])
        notified = []
        
        for entry in waitlist_entries:
            if entry["status"] == "waiting":
                entry["status"] = "notified"
                entry["notified_at"] = datetime.now().isoformat()
                entry["slot_time"] = slot_time.isoformat()
                notified.append(entry)
                
                # In production, send SMS notification here
                # sms_service.send_sms(patient_phone, f"Appointment slot available on {slot_time}")
        
        return notified
    
    def remove_from_waitlist(self, waitlist_id: int, doctor_id: int) -> bool:
        """Remove patient from waitlist"""
        if doctor_id in self.waitlist:
            self.waitlist[doctor_id] = [e for e in self.waitlist[doctor_id] if e["waitlist_id"] != waitlist_id]
            return True
        return False
    
    def get_waitlist_summary(self, db: Session) -> Dict:
        """Get summary of all waitlists"""
        
        summary = {}
        for doctor_id, entries in self.waitlist.items():
            waiting_count = len([e for e in entries if e["status"] == "waiting"])
            summary[doctor_id] = {
                "total": len(entries),
                "waiting": waiting_count,
                "notified": len(entries) - waiting_count
            }
        
        return summary

waitlist_service = WaitlistService()