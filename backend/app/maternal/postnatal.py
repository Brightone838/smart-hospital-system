from datetime import datetime, timedelta
from typing import Dict, List, Optional

class PostnatalService:
    """Postnatal care follow-up service"""
    
    def __init__(self):
        self.postnatal_visits = []
        self.visit_counter = 1
        
        self.visit_schedule = {
            "week_1": 1,
            "week_6": 6,
            "week_10": 10,
            "week_14": 14,
            "week_26": 26,
            "week_52": 52
        }
    
    def schedule_visits(self, delivery_date: datetime, mother_id: int, child_id: int) -> List[Dict]:
        """Schedule postnatal visits after delivery"""
        
        visits = []
        
        for visit_name, weeks in self.visit_schedule.items():
            visit_date = delivery_date + timedelta(days=weeks * 7)
            
            visit = {
                "visit_id": self.visit_counter,
                "mother_id": mother_id,
                "child_id": child_id,
                "visit_name": visit_name.replace("_", " ").title(),
                "scheduled_date": visit_date.isoformat(),
                "weeks_postpartum": weeks,
                "status": "scheduled",
                "completed": False
            }
            
            self.postnatal_visits.append(visit)
            self.visit_counter += 1
            visits.append(visit)
        
        return visits
    
    def record_visit(self, visit_id: int, mother_weight: float = None,
                    mother_bp_systolic: int = None, mother_bp_diastolic: int = None,
                    baby_weight: float = None, baby_length: float = None,
                    breastfeeding_status: str = None, complications: str = None,
                    family_planning: bool = False, notes: str = None) -> Dict:
        """Record a postnatal visit"""
        
        visit = next((v for v in self.postnatal_visits if v["visit_id"] == visit_id), None)
        if not visit:
            return {"error": "Visit not found"}
        
        visit["completed"] = True
        visit["completed_date"] = datetime.now().isoformat()
        visit["mother_weight"] = mother_weight
        visit["mother_bp_systolic"] = mother_bp_systolic
        visit["mother_bp_diastolic"] = mother_bp_diastolic
        visit["baby_weight"] = baby_weight
        visit["baby_length"] = baby_length
        visit["breastfeeding_status"] = breastfeeding_status
        visit["complications"] = complications
        visit["family_planning"] = family_planning
        visit["notes"] = notes
        
        recommendations = self._generate_recommendations(visit)
        visit["recommendations"] = recommendations
        
        return visit
    
    def _generate_recommendations(self, visit: Dict) -> List[str]:
        """Generate recommendations based on visit findings"""
        
        recommendations = []
        
        if visit.get("breastfeeding_status") == "difficult":
            recommendations.append("Lactation consultation recommended")
            recommendations.append("Attend breastfeeding support group")
        elif visit.get("breastfeeding_status") == "exclusive":
            recommendations.append("Continue exclusive breastfeeding for 6 months")
        
        if visit.get("baby_weight") and visit.get("baby_weight") < 2.5:
            recommendations.append("Baby underweight - Schedule pediatric follow-up")
        
        if not visit.get("family_planning"):
            recommendations.append("Discuss family planning options at next visit")
        
        recommendations.append("Schedule next postnatal visit")
        recommendations.append("Monitor for signs of postpartum depression")
        
        return recommendations
    
    def get_upcoming_visits(self, mother_id: int) -> List[Dict]:
        """Get upcoming postnatal visits for a mother"""
        
        today = datetime.now()
        upcoming = [v for v in self.postnatal_visits 
                   if v["mother_id"] == mother_id 
                   and not v["completed"]
                   and datetime.fromisoformat(v["scheduled_date"]) >= today]
        
        return sorted(upcoming, key=lambda x: x["scheduled_date"])
    
    def get_visit_summary(self, mother_id: int) -> Dict:
        """Get postnatal visit summary for a mother"""
        
        visits = [v for v in self.postnatal_visits if v["mother_id"] == mother_id]
        completed = [v for v in visits if v["completed"]]
        
        return {
            "total_visits": len(visits),
            "completed_visits": len(completed),
            "pending_visits": len(visits) - len(completed),
            "completion_rate": round(len(completed) / len(visits) * 100, 1) if visits else 0,
            "visits": visits
        }

# Create singleton instance
postnatal_service = PostnatalService()