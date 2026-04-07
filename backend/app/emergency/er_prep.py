from datetime import datetime
from typing import Dict, List, Optional
from enum import Enum

class TraumaLevel(str, Enum):
    LEVEL_1 = "level_1"  # Major trauma, multiple specialists
    LEVEL_2 = "level_2"  # Moderate trauma
    LEVEL_3 = "level_3"  # Minor trauma

class ERPrepService:
    def __init__(self):
        self.active_preparations: Dict[int, Dict] = {}
        self.preparation_counter = 1
    
    def prepare_er(self, patient_id: int, patient_name: str,
                  symptoms: str, priority: str,
                  eta_minutes: int) -> Dict:
        """Prepare ER for incoming emergency patient"""
        
        # Determine trauma level based on symptoms and priority
        trauma_level = self._determine_trauma_level(symptoms, priority)
        
        # Determine required resources
        resources = self._get_required_resources(trauma_level, symptoms)
        
        # Determine required staff
        staff_needed = self._get_staff_needed(trauma_level)
        
        prep_id = self.preparation_counter
        self.preparation_counter += 1
        
        preparation = {
            "prep_id": prep_id,
            "patient_id": patient_id,
            "patient_name": patient_name,
            "symptoms": symptoms,
            "priority": priority,
            "trauma_level": trauma_level.value,
            "eta_minutes": eta_minutes,
            "resources": resources,
            "staff_needed": staff_needed,
            "prepared_at": datetime.now().isoformat(),
            "status": "preparing",
            "room_assigned": self._assign_room(trauma_level)
        }
        
        self.active_preparations[prep_id] = preparation
        
        return preparation
    
    def _determine_trauma_level(self, symptoms: str, priority: str) -> TraumaLevel:
        """Determine trauma level based on symptoms"""
        symptoms_lower = symptoms.lower()
        
        critical_keywords = ["cardiac", "stroke", "severe bleeding", "unconscious", "not breathing"]
        moderate_keywords = ["fracture", "severe pain", "difficulty breathing"]
        
        if any(kw in symptoms_lower for kw in critical_keywords) or priority == "emergency":
            return TraumaLevel.LEVEL_1
        elif any(kw in symptoms_lower for kw in moderate_keywords):
            return TraumaLevel.LEVEL_2
        else:
            return TraumaLevel.LEVEL_3
    
    def _get_required_resources(self, trauma_level: TraumaLevel, symptoms: str) -> List[str]:
        """Get required medical resources"""
        resources = {
            TraumaLevel.LEVEL_1: [
                "Trauma bay", "Ventilator", "Defibrillator", "Ultrasound",
                "Blood transfusion unit", "Emergency medications cart"
            ],
            TraumaLevel.LEVEL_2: [
                "Examination room", "X-ray", "ECG machine", "Oxygen supply"
            ],
            TraumaLevel.LEVEL_3: [
                "Consultation room", "Basic first aid kit"
            ]
        }
        
        base_resources = resources.get(trauma_level, resources[TraumaLevel.LEVEL_3])
        
        # Add specific resources based on symptoms
        if "chest" in symptoms.lower():
            base_resources.append("Cardiac monitor")
        if "bleeding" in symptoms.lower():
            base_resources.append("Surgical kit")
        
        return base_resources
    
    def _get_staff_needed(self, trauma_level: TraumaLevel) -> List[str]:
        """Get required staff for emergency"""
        staff = {
            TraumaLevel.LEVEL_1: [
                "Trauma surgeon", "ER physician", "Anesthesiologist",
                "ER nurse (2)", "Respiratory therapist", "Lab technician"
            ],
            TraumaLevel.LEVEL_2: [
                "ER physician", "ER nurse", "Radiology technician"
            ],
            TraumaLevel.LEVEL_3: [
                "ER nurse", "Medical officer"
            ]
        }
        return staff.get(trauma_level, staff[TraumaLevel.LEVEL_3])
    
    def _assign_room(self, trauma_level: TraumaLevel) -> str:
        """Assign appropriate ER room"""
        rooms = {
            TraumaLevel.LEVEL_1: "Trauma Bay 1",
            TraumaLevel.LEVEL_2: "ER Room 3",
            TraumaLevel.LEVEL_3: "Consultation Room 2"
        }
        return rooms.get(trauma_level, "ER Room 1")
    
    def get_preparation(self, prep_id: int) -> Optional[Dict]:
        """Get ER preparation by ID"""
        return self.active_preparations.get(prep_id)
    
    def complete_preparation(self, prep_id: int) -> Dict:
        """Mark ER preparation as complete"""
        prep = self.active_preparations.get(prep_id)
        if not prep:
            return {"error": "Preparation not found"}
        
        prep["status"] = "ready"
        prep["completed_at"] = datetime.now().isoformat()
        
        return prep

er_prep_service = ERPrepService()