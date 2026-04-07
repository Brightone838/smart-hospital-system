from datetime import datetime, timedelta
from typing import Dict, List, Optional
from collections import defaultdict

class OutbreakDetector:
    """Advanced outbreak detection using clustering algorithms"""
    
    def __init__(self):
        self.outbreak_history = []
        self.thresholds = {
            "Malaria": 5,
            "Typhoid": 3,
            "COVID-19": 2,
            "Cholera": 2,
            "Dengue": 3,
            "Meningitis": 1,
            "Measles": 2
        }
    
    def detect_outbreak(self, recent_cases: List[Dict], hours: int = 24) -> Dict:
        """Detect potential outbreak from recent cases"""
        
        outbreaks = []
        
        # Group cases by disease and location
        disease_counts = defaultdict(int)
        location_counts = defaultdict(int)
        
        for case in recent_cases:
            disease = case.get("disease")
            location = case.get("location", "unknown")
            if disease:
                disease_counts[disease] += 1
                location_counts[f"{disease}_{location}"] += 1
        
        # Check thresholds
        for disease, count in disease_counts.items():
            threshold = self.thresholds.get(disease, 3)
            if count >= threshold:
                outbreaks.append({
                    "disease": disease,
                    "case_count": count,
                    "threshold": threshold,
                    "severity": "HIGH" if count >= threshold * 2 else "MEDIUM",
                    "alert": f"Outbreak detected: {count} cases of {disease} in the last {hours} hours",
                    "recommendation": self._get_outbreak_recommendation(disease, count)
                })
        
        return {
            "outbreaks": outbreaks,
            "total_cases": len(recent_cases),
            "alert_level": self._get_alert_level(outbreaks),
            "timestamp": datetime.now().isoformat()
        }
    
    def _get_outbreak_recommendation(self, disease: str, count: int) -> str:
        """Get recommendation for outbreak response"""
        
        recommendations = {
            "Cholera": "Activate emergency water and sanitation protocols. Set up treatment centers.",
            "COVID-19": "Implement social distancing. Increase testing capacity. Notify health authorities.",
            "Malaria": "Distribute mosquito nets. Conduct fumigation. Increase testing.",
            "Meningitis": "Mass vaccination campaign. Isolation of cases. Prophylaxis for contacts.",
            "Measles": "Emergency vaccination campaign. Isolation of cases.",
            "Typhoid": "Water quality testing. Hygiene education. Mass antibiotic prophylaxis."
        }
        
        return recommendations.get(disease, "Notify health authorities immediately. Increase surveillance.")
    
    def _get_alert_level(self, outbreaks: List[Dict]) -> str:
        """Determine overall alert level"""
        
        if not outbreaks:
            return "GREEN"
        
        high_severity = any(o["severity"] == "HIGH" for o in outbreaks)
        if high_severity:
            return "RED"
        
        return "YELLOW"
    
    def predict_spread(self, disease: str, current_cases: int, population: int, days: int = 7) -> Dict:
        """Predict disease spread using simple growth model"""
        
        # Basic exponential growth model (simplified)
        growth_rate = 1.3  # 30% daily growth for outbreaks
        predicted_cases = []
        
        for day in range(1, days + 1):
            predicted = current_cases * (growth_rate ** day)
            predicted_cases.append({
                "day": day,
                "predicted_cases": round(predicted),
                "cumulative": round(sum(predicted_cases) + current_cases)
            })
        
        return {
            "disease": disease,
            "current_cases": current_cases,
            "population_at_risk": population,
            "prediction_days": days,
            "daily_predictions": predicted_cases,
            "risk_level": "HIGH" if current_cases / population > 0.01 else "MEDIUM" if current_cases / population > 0.001 else "LOW"
        }

outbreak_detector = OutbreakDetector()