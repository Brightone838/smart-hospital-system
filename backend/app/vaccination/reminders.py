from datetime import datetime, timedelta
from typing import List, Dict, Optional
from sqlalchemy.orm import Session
from app.models import Child, ChildVaccination

class VaccineReminderService:
    """Automated vaccine reminder service"""
    
    def __init__(self):
        self.reminder_logs = []
        self.reminder_counter = 1
    
    def get_due_vaccinations(self, db: Session, days_ahead: int = 30) -> List[Dict]:
        """Get all vaccinations due in the next X days"""
        
        today = datetime.now().date()
        future_date = today + timedelta(days=days_ahead)
        
        due_vaccinations = []
        children = db.query(Child).all()
        
        from app.api.vaccinations import KENYA_VACCINE_SCHEDULE
        
        for child in children:
            for vaccine in KENYA_VACCINE_SCHEDULE:
                due_date = child.date_of_birth + timedelta(days=vaccine["age_days"])
                
                if today <= due_date <= future_date:
                    existing = db.query(ChildVaccination).filter(
                        ChildVaccination.child_id == child.id,
                        ChildVaccination.vaccine_name == vaccine["name"]
                    ).first()
                    
                    if not existing or not existing.administered_date:
                        due_vaccinations.append({
                            "child_id": child.id,
                            "child_name": f"{child.first_name} {child.last_name}",
                            "mother_phone": child.mother.phone if child.mother else None,
                            "vaccine_name": vaccine["name"],
                            "due_date": due_date.isoformat(),
                            "days_until_due": (due_date - today).days,
                            "priority": "High" if (due_date - today).days <= 7 else "Medium" if (due_date - today).days <= 14 else "Normal"
                        })
        
        return due_vaccinations
    
    def get_overdue_vaccinations(self, db: Session, max_days_overdue: int = 90) -> List[Dict]:
        """Get all overdue vaccinations"""
        
        today = datetime.now().date()
        cutoff_date = today - timedelta(days=max_days_overdue)
        
        overdue = []
        children = db.query(Child).all()
        
        from app.api.vaccinations import KENYA_VACCINE_SCHEDULE
        
        for child in children:
            for vaccine in KENYA_VACCINE_SCHEDULE:
                due_date = child.date_of_birth + timedelta(days=vaccine["age_days"])
                
                if due_date < today and due_date >= cutoff_date:
                    existing = db.query(ChildVaccination).filter(
                        ChildVaccination.child_id == child.id,
                        ChildVaccination.vaccine_name == vaccine["name"]
                    ).first()
                    
                    if not existing or not existing.administered_date:
                        days_overdue = (today - due_date).days
                        overdue.append({
                            "child_id": child.id,
                            "child_name": f"{child.first_name} {child.last_name}",
                            "mother_phone": child.mother.phone if child.mother else None,
                            "vaccine_name": vaccine["name"],
                            "due_date": due_date.isoformat(),
                            "days_overdue": days_overdue,
                            "severity": "Critical" if days_overdue > 30 else "High" if days_overdue > 14 else "Warning"
                        })
        
        return overdue
    
    def generate_reminder_message(self, child_name: str, vaccine_name: str, due_date: datetime, language: str = "en") -> str:
        """Generate reminder message in English or Swahili"""
        
        if language == "sw":
            return f"""Kumbusho la Chanjo: Mtoto {child_name} anastahili chanjo ya {vaccine_name} tarehe {due_date.strftime('%Y-%m-%d')}. Tafadhali tembelea kituo cha afya kilicho karibu. Lete kadi ya chanjo. - Hospitali Smart"""
        else:
            return f"""Vaccination Reminder: Your child {child_name} is due for {vaccine_name} vaccine on {due_date.strftime('%Y-%m-%d')}. Please visit the nearest health facility. Bring the immunization card. - Smart Hospital"""
    
    def log_reminder(self, child_id: int, vaccine_name: str, recipient_phone: str, message: str, status: str = "sent") -> Dict:
        """Log a reminder that was sent"""
        
        reminder_log = {
            "reminder_id": self.reminder_counter,
            "child_id": child_id,
            "vaccine_name": vaccine_name,
            "recipient_phone": recipient_phone,
            "message": message,
            "status": status,
            "sent_at": datetime.now().isoformat()
        }
        
        self.reminder_logs.append(reminder_log)
        self.reminder_counter += 1
        
        return reminder_log
    
    def get_reminder_logs(self, child_id: int = None, limit: int = 50) -> List[Dict]:
        """Get reminder logs"""
        
        logs = self.reminder_logs
        if child_id:
            logs = [l for l in logs if l["child_id"] == child_id]
        
        return sorted(logs, key=lambda x: x["sent_at"], reverse=True)[:limit]
    
    def get_reminder_statistics(self, db: Session) -> Dict:
        """Get reminder statistics"""
        
        due = self.get_due_vaccinations(db, 30)
        overdue = self.get_overdue_vaccinations(db)
        
        return {
            "due_in_7_days": len([d for d in due if d["days_until_due"] <= 7]),
            "due_in_30_days": len(due),
            "overdue": len(overdue),
            "critical_overdue": len([o for o in overdue if o["severity"] == "Critical"]),
            "reminders_sent": len(self.reminder_logs),
            "last_reminder_date": self.reminder_logs[-1]["sent_at"] if self.reminder_logs else None
        }

# Create singleton instance
vaccine_reminder_service = VaccineReminderService()