from typing import Dict, List, Optional
import re

class DiseasePredictor:
    """AI-powered disease prediction based on symptoms"""
    
    def __init__(self):
        self.disease_symptoms = {
            "Malaria": {
                "keywords": ["fever", "chills", "sweating", "headache", "nausea", "vomiting", "muscle pain"],
                "weight": 85,
                "urgency": "urgent",
                "treatment": "Antimalarial medication, rest, hydration"
            },
            "Typhoid": {
                "keywords": ["fever", "abdominal pain", "constipation", "headache", "weakness", "loss of appetite"],
                "weight": 80,
                "urgency": "urgent",
                "treatment": "Antibiotics, hydration, rest"
            },
            "COVID-19": {
                "keywords": ["fever", "cough", "difficulty breathing", "loss of taste", "loss of smell", "sore throat"],
                "weight": 90,
                "urgency": "emergency",
                "treatment": "Isolation, supportive care, oxygen if needed"
            },
            "Pneumonia": {
                "keywords": ["cough", "fever", "difficulty breathing", "chest pain", "fatigue", "confusion"],
                "weight": 88,
                "urgency": "emergency",
                "treatment": "Antibiotics, rest, hydration, oxygen therapy"
            },
            "Cholera": {
                "keywords": ["diarrhea", "vomiting", "dehydration", "leg cramps", "thirst"],
                "weight": 85,
                "urgency": "emergency",
                "treatment": "Oral rehydration, IV fluids, antibiotics"
            },
            "Dengue": {
                "keywords": ["fever", "rash", "joint pain", "muscle pain", "headache", "eye pain"],
                "weight": 75,
                "urgency": "urgent",
                "treatment": "Rest, hydration, pain relievers"
            },
            "Meningitis": {
                "keywords": ["fever", "stiff neck", "headache", "sensitivity to light", "confusion", "vomiting"],
                "weight": 95,
                "urgency": "emergency",
                "treatment": "Immediate hospitalization, antibiotics, antivirals"
            },
            "Measles": {
                "keywords": ["fever", "rash", "cough", "runny nose", "red eyes", "koplik spots"],
                "weight": 80,
                "urgency": "urgent",
                "treatment": "Vitamin A, rest, hydration, isolation"
            },
            "Tuberculosis": {
                "keywords": ["cough", "weight loss", "night sweats", "fever", "coughing blood", "chest pain"],
                "weight": 85,
                "urgency": "urgent",
                "treatment": "Antibiotics (6-9 months), isolation initially"
            },
            "Common Cold": {
                "keywords": ["runny nose", "sneeze", "mild fever", "sore throat", "cough"],
                "weight": 60,
                "urgency": "normal",
                "treatment": "Rest, hydration, over-the-counter medications"
            }
        }
    
    def predict_disease(self, symptoms: str, age: int = None, temperature: float = None) -> Dict:
        """Predict disease based on symptoms"""
        
        symptoms_lower = symptoms.lower()
        scores = {}
        
        for disease, info in self.disease_symptoms.items():
            score = 0
            matched_symptoms = []
            
            for keyword in info["keywords"]:
                if keyword in symptoms_lower:
                    score += info["weight"] / len(info["keywords"])
                    matched_symptoms.append(keyword)
            
            if score > 0:
                scores[disease] = {
                    "confidence": round(min(score, 95), 1),
                    "matched_symptoms": matched_symptoms,
                    "urgency": info["urgency"],
                    "treatment": info["treatment"]
                }
        
        # Adjust confidence based on age
        if age:
            if age < 5 or age > 65:
                for disease in scores:
                    scores[disease]["confidence"] = min(scores[disease]["confidence"] + 10, 95)
                    scores[disease]["urgency"] = "emergency" if scores[disease]["urgency"] == "urgent" else scores[disease]["urgency"]
        
        # Adjust based on temperature
        if temperature:
            if temperature >= 39.5:
                for disease in scores:
                    scores[disease]["confidence"] = min(scores[disease]["confidence"] + 15, 95)
                    scores[disease]["urgency"] = "emergency"
        
        # Sort by confidence
        sorted_diseases = sorted(scores.items(), key=lambda x: x[1]["confidence"], reverse=True)
        
        # Get top prediction
        top_prediction = None
        if sorted_diseases:
            top_prediction = {
                "disease": sorted_diseases[0][0],
                "confidence": sorted_diseases[0][1]["confidence"],
                "matched_symptoms": sorted_diseases[0][1]["matched_symptoms"],
                "urgency": sorted_diseases[0][1]["urgency"],
                "treatment": sorted_diseases[0][1]["treatment"]
            }
        
        return {
            "top_prediction": top_prediction,
            "all_predictions": [{"disease": d, "confidence": s["confidence"], "urgency": s["urgency"]} for d, s in sorted_diseases[:5]],
            "recommended_action": self._get_recommended_action(top_prediction) if top_prediction else "Consult a doctor for proper diagnosis"
        }
    
    def _get_recommended_action(self, prediction: Dict) -> str:
        """Get recommended action based on prediction"""
        
        if prediction["urgency"] == "emergency":
            return "🚨 EMERGENCY: Seek immediate medical attention!"
        elif prediction["urgency"] == "urgent":
            return "⚠️ See a doctor within 24 hours"
        else:
            return "✅ Schedule a routine checkup"
    
    def get_treatment_recommendation(self, disease: str) -> Dict:
        """Get treatment recommendation for a specific disease"""
        
        if disease in self.disease_symptoms:
            return {
                "disease": disease,
                "treatment": self.disease_symptoms[disease]["treatment"],
                "urgency": self.disease_symptoms[disease]["urgency"],
                "symptoms": self.disease_symptoms[disease]["keywords"]
            }
        return {"error": "Disease not found in database"}

disease_predictor = DiseasePredictor()