from datetime import datetime
from typing import Dict, List, Optional
from sqlalchemy.orm import Session
from app.models import Pregnancy, Childbirth, Child, Patient, AuditLog

class ChildbirthService:
    """Childbirth delivery management service"""
    
    def __init__(self):
        self.childbirths = []
        self.delivery_counter = 1
    
    def record_delivery(self, pregnancy_id: int, delivery_date: datetime,
                       delivery_method: str, attended_by: int,
                       delivery_place: str = "hospital",
                       complications: str = None,
                       apgar_score_1min: int = None,
                       apgar_score_5min: int = None,
                       maternal_condition: str = "stable",
                       notes: str = None,
                       db: Session = None) -> Dict:
        """Record a childbirth delivery"""
        
        valid_methods = ["normal", "csection", "assisted", "vbac"]
        if delivery_method not in valid_methods:
            return {"error": f"Invalid delivery method. Must be one of: {valid_methods}"}
        
        delivery = {
            "delivery_id": self.delivery_counter,
            "pregnancy_id": pregnancy_id,
            "delivery_date": delivery_date.isoformat(),
            "delivery_method": delivery_method,
            "delivery_place": delivery_place,
            "attended_by": attended_by,
            "complications": complications,
            "apgar_score_1min": apgar_score_1min,
            "apgar_score_5min": apgar_score_5min,
            "maternal_condition": maternal_condition,
            "notes": notes,
            "recorded_at": datetime.now().isoformat()
        }
        
        self.childbirths.append(delivery)
        
        if db:
            pregnancy = db.query(Pregnancy).filter(Pregnancy.id == pregnancy_id).first()
            if pregnancy:
                pregnancy.status = "delivered"
                db.commit()
                
                audit = AuditLog(
                    user_id=attended_by,
                    action="DELIVERY_RECORDED",
                    resource="childbirth",
                    resource_id=str(self.delivery_counter)
                )
                db.add(audit)
                db.commit()
        
        self.delivery_counter += 1
        return delivery
    
    def register_newborn(self, delivery_id: int, first_name: str, last_name: str,
                        date_of_birth: datetime, gender: str, mother_id: int,
                        birth_weight: float = None, birth_height: float = None,
                        blood_type: str = None, apgar_score: int = None,
                        db: Session = None) -> Dict:
        """Register a newborn child"""
        
        child = {
            "delivery_id": delivery_id,
            "first_name": first_name,
            "last_name": last_name,
            "date_of_birth": date_of_birth.isoformat(),
            "gender": gender,
            "mother_id": mother_id,
            "birth_weight": birth_weight,
            "birth_height": birth_height,
            "blood_type": blood_type,
            "apgar_score": apgar_score,
            "created_at": datetime.now().isoformat()
        }
        
        if db:
            new_child = Child(
                first_name=first_name,
                last_name=last_name,
                date_of_birth=date_of_birth,
                gender=gender,
                birth_weight=birth_weight,
                birth_height=birth_height,
                blood_type=blood_type,
                mother_id=mother_id
            )
            db.add(new_child)
            db.commit()
            child["child_id"] = new_child.id
        
        return child
    
    def get_delivery_by_pregnancy(self, pregnancy_id: int) -> Optional[Dict]:
        """Get delivery record by pregnancy ID"""
        return next((d for d in self.childbirths if d["pregnancy_id"] == pregnancy_id), None)
    
    def get_delivery_statistics(self) -> Dict:
        """Get delivery statistics"""
        
        total = len(self.childbirths)
        if total == 0:
            return {"total": 0, "message": "No deliveries recorded"}
        
        normal = len([d for d in self.childbirths if d["delivery_method"] == "normal"])
        csection = len([d for d in self.childbirths if d["delivery_method"] == "csection"])
        assisted = len([d for d in self.childbirths if d["delivery_method"] == "assisted"])
        
        return {
            "total_deliveries": total,
            "normal_delivery": normal,
            "c_section": csection,
            "assisted_delivery": assisted,
            "c_section_rate": round(csection / total * 100, 1) if total > 0 else 0
        }

# Create singleton instance
childbirth_service = ChildbirthService()