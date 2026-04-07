from datetime import datetime
from typing import Dict, List, Optional

class UltrasoundService:
    """Ultrasound tracking service for pregnancy"""
    
    def __init__(self):
        self.ultrasounds = []
        self.ultrasound_counter = 1
    
    def record_ultrasound(self, pregnancy_id: int, gestational_age_weeks: int,
                         findings: str, performed_by: int,
                         fetal_heart_rate: int = None,
                         fetal_position: str = None,
                         estimated_fetal_weight: float = None,
                         amniotic_fluid: str = "normal",
                         placenta_position: str = None,
                         anomalies: str = None,
                         images: List[str] = None,
                         notes: str = None) -> Dict:
        """Record an ultrasound examination"""
        
        ultrasound = {
            "ultrasound_id": self.ultrasound_counter,
            "pregnancy_id": pregnancy_id,
            "exam_date": datetime.now().isoformat(),
            "gestational_age_weeks": gestational_age_weeks,
            "findings": findings,
            "performed_by": performed_by,
            "fetal_heart_rate": fetal_heart_rate,
            "fetal_position": fetal_position,
            "estimated_fetal_weight": estimated_fetal_weight,
            "amniotic_fluid": amniotic_fluid,
            "placenta_position": placenta_position,
            "anomalies": anomalies,
            "images": images or [],
            "notes": notes
        }
        
        self.ultrasounds.append(ultrasound)
        self.ultrasound_counter += 1
        
        return ultrasound
    
    def get_pregnancy_ultrasounds(self, pregnancy_id: int) -> List[Dict]:
        """Get all ultrasounds for a pregnancy"""
        return [u for u in self.ultrasounds if u["pregnancy_id"] == pregnancy_id]
    
    def get_latest_ultrasound(self, pregnancy_id: int) -> Optional[Dict]:
        """Get most recent ultrasound for a pregnancy"""
        ultrasounds = self.get_pregnancy_ultrasounds(pregnancy_id)
        if ultrasounds:
            return sorted(ultrasounds, key=lambda x: x["exam_date"], reverse=True)[0]
        return None
    
    def get_fetal_growth_trend(self, pregnancy_id: int) -> Dict:
        """Get fetal growth trend from serial ultrasounds"""
        
        ultrasounds = self.get_pregnancy_ultrasounds(pregnancy_id)
        if not ultrasounds:
            return {"message": "No ultrasound records found"}
        
        return {
            "gestational_ages": [u["gestational_age_weeks"] for u in ultrasounds],
            "fetal_weights": [u.get("estimated_fetal_weight") for u in ultrasounds if u.get("estimated_fetal_weight")],
            "heart_rates": [u.get("fetal_heart_rate") for u in ultrasounds if u.get("fetal_heart_rate")],
            "total_exams": len(ultrasounds)
        }
    
    def get_ultrasound_schedule(self, trimester: int) -> List[Dict]:
        """Get recommended ultrasound schedule by trimester"""
        
        schedules = {
            1: [
                {"week": 6, "purpose": "Confirm pregnancy, detect heartbeat"},
                {"week": 12, "purpose": "NT scan for chromosomal abnormalities"}
            ],
            2: [
                {"week": 20, "purpose": "Anatomy scan, gender determination"},
                {"week": 24, "purpose": "Fetal growth assessment"}
            ],
            3: [
                {"week": 32, "purpose": "Growth scan, placental position"},
                {"week": 36, "purpose": "Fetal presentation, amniotic fluid"},
                {"week": 38, "purpose": "Biophysical profile if indicated"}
            ]
        }
        
        return schedules.get(trimester, [])

# Create singleton instance
ultrasound_service = UltrasoundService()