from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timedelta

from app.database import get_db
from app.models import User, Patient, Queue
from app.security.auth import get_current_user
from app.ai.disease_predictor import disease_predictor
from app.ai.outbreak_detector import outbreak_detector
from app.ai.drug_checker import drug_checker

router = APIRouter(prefix="/ai", tags=["AI Services"])

# ==================== DISEASE PREDICTION ENDPOINTS ====================

@router.post("/predict/disease")
def predict_disease(
    symptoms: str,
    age: Optional[int] = None,
    temperature: Optional[float] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Predict disease based on symptoms"""
    return disease_predictor.predict_disease(symptoms, age, temperature)

@router.get("/predict/treatment/{disease}")
def get_treatment_recommendation(
    disease: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get treatment recommendation for a disease"""
    return disease_predictor.get_treatment_recommendation(disease)

# ==================== OUTBREAK DETECTION ENDPOINTS ====================

@router.get("/outbreak/detect")
def detect_outbreak(
    hours: int = 24,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Detect disease outbreaks from recent patient data"""
    
    cutoff_time = datetime.now() - timedelta(hours=hours)
    
    # Get recent patients with symptoms
    recent_patients = db.query(Queue).filter(
        Queue.check_in_time >= cutoff_time,
        Queue.symptoms.isnot(None)
    ).all()
    
    # Predict diseases for each patient
    cases = []
    for patient in recent_patients:
        prediction = disease_predictor.predict_disease(patient.symptoms)
        if prediction["top_prediction"]:
            cases.append({
                "disease": prediction["top_prediction"]["disease"],
                "confidence": prediction["top_prediction"]["confidence"],
                "patient_id": patient.patient_id,
                "timestamp": patient.check_in_time.isoformat()
            })
    
    # Detect outbreaks
    result = outbreak_detector.detect_outbreak(cases, hours)
    
    return result

@router.get("/outbreak/predict")
def predict_outbreak_spread(
    disease: str,
    current_cases: int,
    population: int = 100000,
    days: int = 7,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Predict disease spread"""
    return outbreak_detector.predict_spread(disease, current_cases, population, days)

# ==================== DRUG CHECKER ENDPOINTS ====================

@router.post("/drug/check-interaction")
def check_drug_interaction(
    drug1: str,
    drug2: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Check interaction between two drugs"""
    return drug_checker.check_interaction(drug1, drug2)

@router.post("/drug/check-allergy")
def check_drug_allergy(
    drug: str,
    allergies: List[str],
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Check if drug is safe given patient allergies"""
    return drug_checker.check_allergy(drug, allergies)

@router.get("/drug/dosage/{drug}")
def get_drug_dosage(
    drug: str,
    age: int,
    weight: Optional[float] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get recommended dosage for a drug"""
    return drug_checker.get_dosage(drug, age, weight)

@router.post("/drug/check-pregnancy")
def check_pregnancy_safety(
    drug: str,
    trimester: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Check drug safety during pregnancy"""
    return drug_checker.check_pregnancy_safety(drug, trimester)

# ==================== CLINICAL DECISION SUPPORT ====================

@router.post("/clinical/suggest-diagnosis")
def suggest_diagnosis(
    symptoms: str,
    vital_signs: Optional[dict] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get AI-suggested diagnosis for clinical decision support"""
    
    prediction = disease_predictor.predict_disease(
        symptoms,
        age=vital_signs.get("age") if vital_signs else None,
        temperature=vital_signs.get("temperature") if vital_signs else None
    )
    
    return {
        "suggested_diagnosis": prediction,
        "disclaimer": "AI suggestion only. Final diagnosis requires clinical correlation."
    }

@router.post("/clinical/recommend-treatment")
def recommend_treatment(
    diagnosis: str,
    patient_age: int,
    allergies: List[str] = None,
    is_pregnant: bool = False,
    trimester: int = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get treatment recommendations based on diagnosis"""
    
    treatment = disease_predictor.get_treatment_recommendation(diagnosis)
    
    # Check for allergies
    allergy_warnings = []
    if allergies:
        # Check common antibiotics
        common_antibiotics = ["Amoxicillin", "Penicillin", "Ciprofloxacin"]
        for antibiotic in common_antibiotics:
            allergy_check = drug_checker.check_allergy(antibiotic, allergies)
            if allergy_check.get("is_contraindicated"):
                allergy_warnings.append(allergy_check)
    
    # Pregnancy check
    pregnancy_warning = None
    if is_pregnant and trimester:
        pregnancy_warning = drug_checker.check_pregnancy_safety(diagnosis, trimester)
    
    return {
        "diagnosis": diagnosis,
        "treatment": treatment,
        "allergy_warnings": allergy_warnings,
        "pregnancy_warning": pregnancy_warning,
        "disclaimer": "Treatment recommendation is AI-generated. Physician should verify before prescribing."
    }