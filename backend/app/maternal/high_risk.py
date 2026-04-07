from datetime import datetime
from typing import Dict, List, Optional

class HighRiskPregnancyService:
    """High-risk pregnancy monitoring service"""
    
    def __init__(self):
        self.risk_assessments = []
        self.assessment_counter = 1
        
        self.risk_factors = {
            "age_under_18": 15,
            "age_over_35": 10,
            "previous_csection": 15,
            "multiple_pregnancy": 20,
            "hypertension": 25,
            "diabetes": 25,
            "previous_preterm": 20,
            "previous_miscarriage": 10,
            "heart_disease": 30,
            "kidney_disease": 30,
            "thyroid_disorder": 15,
            "obesity": 10,
            "underweight": 10,
            "anemia": 15,
            "infection_hiv": 35,
            "infection_malaria": 15,
            "smoking": 20,
            "alcohol": 20
        }
    
    def assess_risk(self, patient_id: int, age: int,
                   risk_factors: List[str],
                   previous_pregnancies: int = 0,
                   previous_complications: List[str] = None) -> Dict:
        """Assess pregnancy risk level"""
        
        total_score = 0
        identified_risks = []
        
        if age < 18:
            total_score += self.risk_factors["age_under_18"]
            identified_risks.append("Mother under 18 years")
        elif age > 35:
            total_score += self.risk_factors["age_over_35"]
            identified_risks.append("Mother over 35 years")
        
        for factor in risk_factors:
            if factor in self.risk_factors:
                total_score += self.risk_factors[factor]
                identified_risks.append(factor.replace("_", " ").title())
        
        if previous_complications:
            for comp in previous_complications:
                if comp in self.risk_factors:
                    total_score += self.risk_factors[comp] / 2
                    identified_risks.append(f"Previous: {comp.replace('_', ' ').title()}")
        
        if total_score >= 50:
            risk_level = "VERY HIGH"
            recommendation = "Immediate referral to specialist. Weekly monitoring required."
            monitoring_frequency = "weekly"
        elif total_score >= 30:
            risk_level = "HIGH"
            recommendation = "Close monitoring required. Bi-weekly visits recommended."
            monitoring_frequency = "biweekly"
        elif total_score >= 15:
            risk_level = "MODERATE"
            recommendation = "Increased monitoring. Monthly visits recommended."
            monitoring_frequency = "monthly"
        else:
            risk_level = "LOW"
            recommendation = "Standard prenatal care. Regular ANC visits."
            monitoring_frequency = "standard"
        
        assessment = {
            "assessment_id": self.assessment_counter,
            "patient_id": patient_id,
            "assessment_date": datetime.now().isoformat(),
            "age": age,
            "total_score": total_score,
            "risk_level": risk_level,
            "identified_risks": identified_risks,
            "recommendation": recommendation,
            "monitoring_frequency": monitoring_frequency
        }
        
        self.risk_assessments.append(assessment)
        self.assessment_counter += 1
        
        return assessment
    
    def get_patient_risk(self, patient_id: int) -> Optional[Dict]:
        """Get latest risk assessment for patient"""
        assessments = [a for a in self.risk_assessments if a["patient_id"] == patient_id]
        if assessments:
            return sorted(assessments, key=lambda x: x["assessment_date"], reverse=True)[0]
        return None
    
    def get_monitoring_schedule(self, risk_level: str) -> Dict:
        """Get monitoring schedule based on risk level"""
        
        schedules = {
            "VERY HIGH": {
                "anc_frequency": "Weekly",
                "ultrasound_frequency": "Every 2 weeks",
                "blood_pressure_monitoring": "Daily",
                "blood_sugar_monitoring": "Daily if diabetic",
                "fetal_monitoring": "Twice weekly"
            },
            "HIGH": {
                "anc_frequency": "Every 2 weeks",
                "ultrasound_frequency": "Every 4 weeks",
                "blood_pressure_monitoring": "Every visit",
                "blood_sugar_monitoring": "Weekly if diabetic",
                "fetal_monitoring": "Weekly"
            },
            "MODERATE": {
                "anc_frequency": "Monthly",
                "ultrasound_frequency": "Once per trimester",
                "blood_pressure_monitoring": "Every visit",
                "blood_sugar_monitoring": "As needed",
                "fetal_monitoring": "Every visit"
            },
            "LOW": {
                "anc_frequency": "Standard schedule",
                "ultrasound_frequency": "Standard",
                "blood_pressure_monitoring": "Every visit",
                "blood_sugar_monitoring": "As needed",
                "fetal_monitoring": "Standard"
            }
        }
        
        return schedules.get(risk_level, schedules["LOW"])

# Create singleton instance
high_risk_service = HighRiskPregnancyService()