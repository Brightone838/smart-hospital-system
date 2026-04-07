import re
from typing import Dict, Tuple
from app.schemas import PatientPriority, TriageResponse

class TriageEngine:
    # Emergency keywords (life-threatening)
    EMERGENCY_KEYWORDS = {
        'bleeding': 100, 'unconscious': 100, 'not breathing': 100,
        'chest pain': 98, 'heart attack': 100, 'stroke': 100,
        'difficulty breathing': 95, 'seizure': 98, 'choking': 100,
        'severe burn': 95, 'major trauma': 95, 'gunshot': 100,
        'stab wound': 100, 'head injury': 95, 'drowning': 100,
        'poisoning': 95, 'anaphylaxis': 100, 'severe allergic': 95
    }
    
    # Urgent keywords (needs attention within 30 min)
    URGENT_KEYWORDS = {
        'high fever': 85, 'vomiting': 75, 'diarrhea': 70,
        'severe pain': 85, 'fracture': 85, 'dehydration': 80,
        'malaria': 75, 'pneumonia': 85, 'infection': 70,
        'moderate burn': 80, 'deep cut': 75, 'eye injury': 85
    }
    
    # Normal keywords
    NORMAL_KEYWORDS = {
        'mild cough': 60, 'routine checkup': 50, 'mild headache': 55,
        'vaccination': 50, 'refill prescription': 40, 'mild cold': 50
    }
    
    @classmethod
    def analyze(cls, symptoms: str, age: int = None, temperature: float = None) -> TriageResponse:
        symptoms_lower = symptoms.lower()
        max_score = 0
        reasoning = []
        detected_priority = PatientPriority.NORMAL
        
        # Check emergency keywords
        for keyword, score in cls.EMERGENCY_KEYWORDS.items():
            if keyword in symptoms_lower:
                if score > max_score:
                    max_score = score
                    detected_priority = PatientPriority.EMERGENCY
                reasoning.append(f"⚠️ Detected: {keyword}")
        
        # Check urgent if not emergency
        if detected_priority != PatientPriority.EMERGENCY:
            for keyword, score in cls.URGENT_KEYWORDS.items():
                if keyword in symptoms_lower:
                    if score > max_score:
                        max_score = score
                        detected_priority = PatientPriority.URGENT
                    reasoning.append(f"📋 Detected: {keyword}")
        
        # Check normal
        if detected_priority == PatientPriority.NORMAL:
            for keyword, score in cls.NORMAL_KEYWORDS.items():
                if keyword in symptoms_lower:
                    max_score = max(max_score, score)
                    reasoning.append(f"✅ Detected: {keyword}")
            
            if not reasoning:
                reasoning.append("No critical symptoms detected")
        
        # Age-based adjustments
        if age and age > 65 and detected_priority != PatientPriority.EMERGENCY:
            if detected_priority == PatientPriority.NORMAL:
                detected_priority = PatientPriority.URGENT
                max_score = 70
                reasoning.append("👴 Elderly patient - upgraded to Urgent")
        
        # Temperature-based adjustments
        if temperature:
            if temperature >= 39.5:  # High fever
                if detected_priority == PatientPriority.NORMAL:
                    detected_priority = PatientPriority.URGENT
                    reasoning.append("🌡️ High fever (>39.5°C)")
            elif temperature <= 35.0:  # Hypothermia
                detected_priority = PatientPriority.EMERGENCY
                reasoning.append("❄️ Critical low temperature - EMERGENCY")
        
        # Determine recommended action
        if detected_priority == PatientPriority.EMERGENCY:
            recommended_action = "🚨 IMMEDIATE ATTENTION - Call doctor now!"
        elif detected_priority == PatientPriority.URGENT:
            recommended_action = "⚠️ See patient within 30 minutes"
        else:
            recommended_action = "✅ Routine queue - normal wait time"
        
        return TriageResponse(
            priority=detected_priority,
            confidence=min(max_score / 100, 0.95),
            reasoning=" | ".join(reasoning) if reasoning else "Standard triage",
            recommended_action=recommended_action
        )

triage_engine = TriageEngine()