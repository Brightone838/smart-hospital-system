from datetime import datetime
from typing import List, Dict, Optional

class ReferralService:
    """Doctor-to-doctor referral service"""
    
    def __init__(self):
        self.referrals = []
        self.referral_counter = 1
    
    def create_referral(self, patient_id: int, from_doctor_id: int,
                       to_doctor_id: int, reason: str,
                       urgency: str = "normal",
                       notes: str = None) -> Dict:
        """Create a referral to another doctor"""
        
        referral = {
            "referral_id": self.referral_counter,
            "patient_id": patient_id,
            "from_doctor_id": from_doctor_id,
            "to_doctor_id": to_doctor_id,
            "reason": reason,
            "urgency": urgency,
            "notes": notes,
            "status": "pending",
            "created_date": datetime.now().isoformat(),
            "accepted_date": None,
            "completed_date": None,
            "feedback": None
        }
        
        self.referrals.append(referral)
        self.referral_counter += 1
        
        return referral
    
    def accept_referral(self, referral_id: int, accepted_by: int) -> Dict:
        """Accept a referral"""
        
        referral = next((r for r in self.referrals if r["referral_id"] == referral_id), None)
        if not referral:
            return {"error": "Referral not found"}
        
        referral["status"] = "accepted"
        referral["accepted_date"] = datetime.now().isoformat()
        referral["accepted_by"] = accepted_by
        
        return referral
    
    def complete_referral(self, referral_id: int, feedback: str) -> Dict:
        """Complete a referral"""
        
        referral = next((r for r in self.referrals if r["referral_id"] == referral_id), None)
        if not referral:
            return {"error": "Referral not found"}
        
        referral["status"] = "completed"
        referral["completed_date"] = datetime.now().isoformat()
        referral["feedback"] = feedback
        
        return referral
    
    def get_pending_referrals(self, doctor_id: int) -> List[Dict]:
        """Get pending referrals for a doctor"""
        return [r for r in self.referrals 
                if r["to_doctor_id"] == doctor_id and r["status"] == "pending"]
    
    def get_sent_referrals(self, doctor_id: int) -> List[Dict]:
        """Get referrals sent by a doctor"""
        return [r for r in self.referrals if r["from_doctor_id"] == doctor_id]
    
    def get_patient_referrals(self, patient_id: int) -> List[Dict]:
        """Get all referrals for a patient"""
        return [r for r in self.referrals if r["patient_id"] == patient_id]

referral_service = ReferralService()