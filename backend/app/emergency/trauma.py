from datetime import datetime
from typing import Dict, List, Optional
from enum import Enum

class TraumaCode(str, Enum):
    CODE_RED = "code_red"      # Cardiac arrest, severe trauma
    CODE_ORANGE = "code_orange" # Stroke, severe bleeding
    CODE_YELLOW = "code_yellow" # Moderate trauma
    CODE_GREEN = "code_green"   # Minor trauma

class TraumaService:
    def __init__(self):
        self.active_codes: Dict[int, Dict] = {}
        self.code_counter = 1
    
    def activate_trauma_code(self, patient_id: int, patient_name: str,
                            symptoms: str, vitals: Dict = None) -> Dict:
        """Activate trauma code based on patient condition"""
        
        trauma_code = self._determine_trauma_code(symptoms, vitals)
        
        activation = {
            "code_id": self.code_counter,
            "trauma_code": trauma_code.value,
            "patient_id": patient_id,
            "patient_name": patient_name,
            "symptoms": symptoms,
            "vitals": vitals or {},
            "activated_at": datetime.now().isoformat(),
            "status": "active",
            "responders": self._get_responders(trauma_code),
            "actions": self._get_actions(trauma_code)
        }
        
        self.active_codes[self.code_counter] = activation
        self.code_counter += 1
        
        return activation
    
    def _determine_trauma_code(self, symptoms: str, vitals: Dict = None) -> TraumaCode:
        """Determine trauma code based on symptoms and vitals"""
        symptoms_lower = symptoms.lower()
        
        # Code Red - Critical
        if any(kw in symptoms_lower for kw in ["cardiac arrest", "not breathing", "severe bleeding", "unconscious"]):
            return TraumaCode.CODE_RED
        
        # Check vitals for Code Red
        if vitals:
            if vitals.get("heart_rate", 0) > 140 or vitals.get("heart_rate", 0) < 40:
                return TraumaCode.CODE_RED
            if vitals.get("oxygen_saturation", 100) < 85:
                return TraumaCode.CODE_RED
            if vitals.get("temperature", 37) > 40 or vitals.get("temperature", 37) < 32:
                return TraumaCode.CODE_RED
        
        # Code Orange - High urgency
        if any(kw in symptoms_lower for kw in ["stroke", "chest pain", "difficulty breathing", "seizure"]):
            return TraumaCode.CODE_ORANGE
        
        if vitals:
            if vitals.get("heart_rate", 0) > 120:
                return TraumaCode.CODE_ORANGE
            if vitals.get("oxygen_saturation", 100) < 92:
                return TraumaCode.CODE_ORANGE
        
        # Code Yellow - Moderate
        if any(kw in symptoms_lower for kw in ["fracture", "severe pain", "fever"]):
            return TraumaCode.CODE_YELLOW
        
        # Code Green - Minor
        return TraumaCode.CODE_GREEN
    
    def _get_responders(self, trauma_code: TraumaCode) -> List[str]:
        """Get required responders for trauma code"""
        responders = {
            TraumaCode.CODE_RED: [
                "Trauma team lead", "ER physician", "Anesthesiologist",
                "ICU nurse", "Respiratory therapist", "OR staff"
            ],
            TraumaCode.CODE_ORANGE: [
                "ER physician", "Neurologist", "ER nurse (2)"
            ],
            TraumaCode.CODE_YELLOW: [
                "ER physician", "ER nurse", "Radiology"
            ],
            TraumaCode.CODE_GREEN: [
                "ER nurse", "Medical officer"
            ]
        }
        return responders.get(trauma_code, responders[TraumaCode.CODE_GREEN])
    
    def _get_actions(self, trauma_code: TraumaCode) -> List[str]:
        """Get required actions for trauma code"""
        actions = {
            TraumaCode.CODE_RED: [
                "Prepare resuscitation equipment",
                "Alert blood bank for emergency blood",
                "Prepare operating room",
                "Call on-call specialists"
            ],
            TraumaCode.CODE_ORANGE: [
                "Prepare CT scan",
                "Administer oxygen",
                "Start IV line",
                "Monitor vitals every 5 minutes"
            ],
            TraumaCode.CODE_YELLOW: [
                "Perform X-ray if needed",
                "Administer pain relief",
                "Monitor vitals"
            ],
            TraumaCode.CODE_GREEN: [
                "Perform physical examination",
                "Provide first aid"
            ]
        }
        return actions.get(trauma_code, actions[TraumaCode.CODE_GREEN])
    
    def get_active_code(self, code_id: int) -> Optional[Dict]:
        """Get active trauma code by ID"""
        return self.active_codes.get(code_id)
    
    def get_all_active_codes(self) -> List[Dict]:
        """Get all active trauma codes"""
        return list(self.active_codes.values())
    
    def resolve_code(self, code_id: int, outcome: str) -> Dict:
        """Resolve active trauma code"""
        code = self.active_codes.get(code_id)
        if not code:
            return {"error": "Code not found"}
        
        code["status"] = "resolved"
        code["resolved_at"] = datetime.now().isoformat()
        code["outcome"] = outcome
        
        return code

trauma_service = TraumaService()