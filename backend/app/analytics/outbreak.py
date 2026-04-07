from datetime import datetime, timedelta
from typing import Dict, List, Optional
from sqlalchemy.orm import Session
from app.models import Patient, Queue
from collections import defaultdict

class OutbreakDetectionService:
    """Disease outbreak detection and alert system"""
    
    def __init__(self):
        self.outbreak_alerts = []
        self.alert_counter = 1
        
        # Disease symptom keywords for detection
        self.disease_keywords = {
            "Malaria": ["fever", "chills", "sweating", "headache", "nausea"],
            "Typhoid": ["fever", "abdominal pain", "constipation", "headache"],
            "Cholera": ["diarrhea", "vomiting", "dehydration", "leg cramps"],
            "COVID-19": ["fever", "cough", "difficulty breathing", "loss of taste"],
            "Dengue": ["fever", "rash", "joint pain", "muscle pain", "headache"],
            "Meningitis": ["fever", "stiff neck", "headache", "sensitivity to light"],
            "Measles": ["fever", "rash", "cough", "runny nose", "red eyes"]
        }
    
    def detect_clusters(self, db: Session, hours: int = 24, threshold: int = 3) -> List[Dict]:
        """Detect disease clusters in the last X hours"""
        
        cutoff_time = datetime.now() - timedelta(hours=hours)
        
        recent_patients = db.query(Queue).filter(
            Queue.check_in_time >= cutoff_time,
            Queue.symptoms.isnot(None)
        ).all()
        
        disease_counts = defaultdict(int)
        disease_patients = defaultdict(list)
        
        for patient in recent_patients:
            symptoms_lower = patient.symptoms.lower()
            for disease, keywords in self.disease_keywords.items():
                match_count = sum(1 for keyword in keywords if keyword in symptoms_lower)
                if match_count >= 2:  # At least 2 matching symptoms
                    disease_counts[disease] += 1
                    disease_patients[disease].append({
                        "patient_id": patient.patient_id,
                        "check_in_time": patient.check_in_time.isoformat(),
                        "symptoms": patient.symptoms
                    })
        
        clusters = []
        for disease, count in disease_counts.items():
            if count >= threshold:
                clusters.append({
                    "alert_id": self.alert_counter,
                    "disease": disease,
                    "patient_count": count,
                    "threshold": threshold,
                    "detected_at": datetime.now().isoformat(),
                    "patients": disease_patients[disease],
                    "severity": "HIGH" if count >= threshold * 2 else "MEDIUM" if count >= threshold else "LOW",
                    "recommendation": self._get_recommendation(disease, count)
                })
                self.alert_counter += 1
        
        return clusters
    
    def _get_recommendation(self, disease: str, count: int) -> str:
        """Get recommendation based on disease and count"""
        
        if count >= 10:
            return f"URGENT: {disease} outbreak suspected. Notify Ministry of Health immediately. Activate outbreak response protocol."
        elif count >= 5:
            return f"WARNING: {disease} cluster detected. Increase surveillance and testing. Prepare isolation area."
        else:
            return f"ALERT: Multiple {disease} cases detected. Monitor closely and report new cases."
    
    def get_outbreak_summary(self, db: Session, days: int = 7) -> Dict:
        """Get outbreak summary for the last X days"""
        
        clusters = []
        for i in range(days):
            day_date = datetime.now() - timedelta(days=i)
            start_of_day = day_date.replace(hour=0, minute=0, second=0, microsecond=0)
            end_of_day = start_of_day + timedelta(days=1)
            
            day_patients = db.query(Queue).filter(
                Queue.check_in_time >= start_of_day,
                Queue.check_in_time < end_of_day,
                Queue.symptoms.isnot(None)
            ).all()
            
            disease_day_counts = defaultdict(int)
            for patient in day_patients:
                symptoms_lower = patient.symptoms.lower()
                for disease, keywords in self.disease_keywords.items():
                    match_count = sum(1 for keyword in keywords if keyword in symptoms_lower)
                    if match_count >= 2:
                        disease_day_counts[disease] += 1
            
            clusters.append({
                "date": start_of_day.strftime("%Y-%m-%d"),
                "suspected_outbreaks": dict(disease_day_counts),
                "total_suspected": len(day_patients)
            })
        
        return {
            "period_days": days,
            "daily_summary": clusters,
            "total_alerts": len(self.outbreak_alerts)
        }
    
    def get_disease_trend(self, db: Session, disease: str, days: int = 30) -> Dict:
        """Get trend for specific disease"""
        
        end_date = datetime.now()
        start_date = end_date - timedelta(days=days)
        
        patients = db.query(Queue).filter(
            Queue.check_in_time >= start_date,
            Queue.check_in_time <= end_date,
            Queue.symptoms.isnot(None)
        ).all()
        
        daily_counts = defaultdict(int)
        keywords = self.disease_keywords.get(disease, [])
        
        for patient in patients:
            symptoms_lower = patient.symptoms.lower()
            match_count = sum(1 for keyword in keywords if keyword in symptoms_lower)
            if match_count >= 2:
                date_key = patient.check_in_time.strftime("%Y-%m-%d")
                daily_counts[date_key] += 1
        
        trend_data = []
        current = start_date
        while current <= end_date:
            date_key = current.strftime("%Y-%m-%d")
            trend_data.append({
                "date": date_key,
                "cases": daily_counts.get(date_key, 0)
            })
            current += timedelta(days=1)
        
        total_cases = sum(daily_counts.values())
        
        return {
            "disease": disease,
            "period_days": days,
            "total_cases": total_cases,
            "average_daily": round(total_cases / days, 1) if days > 0 else 0,
            "trend": trend_data,
            "alert_level": "High" if total_cases > 50 else "Medium" if total_cases > 20 else "Low"
        }

outbreak_detection_service = OutbreakDetectionService()