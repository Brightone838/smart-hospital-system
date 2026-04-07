from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from typing import List, Optional

from app.database import get_db
from app.models import Patient, Pregnancy, ANCVisit, Childbirth, Child, User, AuditLog
from app.schemas import (
    PregnancyCreate, PregnancyResponse, ANCVisitCreate, ANCVisitResponse,
    ChildCreate, ChildResponse
)
from app.security.auth import get_current_user

# Import maternal services
from app.maternal.childbirth import childbirth_service
from app.maternal.growth_monitoring import growth_monitoring_service
from app.maternal.high_risk import high_risk_service
from app.maternal.postnatal import postnatal_service
from app.maternal.ultrasound import ultrasound_service

router = APIRouter(prefix="/maternal", tags=["Maternal Health"])

def calculate_edd(lmp: datetime) -> datetime:
    """Calculate expected due date using Naegele's rule"""
    return lmp + timedelta(days=280)

def calculate_week_and_trimester(lmp: datetime) -> tuple:
    """Calculate current week and trimester"""
    today = datetime.now().date()
    days_diff = (today - lmp.date()).days
    week = days_diff // 7
    
    if week <= 12:
        trimester = 1
    elif week <= 28:
        trimester = 2
    else:
        trimester = 3
    
    return week, trimester

# ==================== PREGNANCY ENDPOINTS ====================

@router.post("/pregnancy/register", response_model=PregnancyResponse)
def register_pregnancy(
    data: PregnancyCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Verify patient exists
    patient = db.query(Patient).filter(Patient.id == data.patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Calculate EDD
    lmp_date = datetime.combine(data.lmp, datetime.min.time())
    edd = calculate_edd(lmp_date)
    current_week, current_trimester = calculate_week_and_trimester(lmp_date)
    
    pregnancy = Pregnancy(
        patient_id=data.patient_id,
        lmp=lmp_date,
        edd=edd,
        current_week=current_week,
        current_trimester=current_trimester,
        parity=data.parity,
        gravida=data.gravida,
        is_high_risk=data.is_high_risk,
        risk_factors=data.risk_factors
    )
    
    db.add(pregnancy)
    db.commit()
    db.refresh(pregnancy)
    
    # Log action
    audit = AuditLog(
        user_id=current_user.id,
        action="PREGNANCY_REGISTERED",
        resource="pregnancy",
        resource_id=str(pregnancy.id)
    )
    db.add(audit)
    db.commit()
    
    return PregnancyResponse(
        id=pregnancy.id,
        patient_id=pregnancy.patient_id,
        patient_name=f"{patient.first_name} {patient.last_name}",
        lmp=pregnancy.lmp.date(),
        edd=pregnancy.edd.date() if pregnancy.edd else None,
        current_week=pregnancy.current_week,
        current_trimester=pregnancy.current_trimester,
        is_high_risk=pregnancy.is_high_risk,
        risk_factors=pregnancy.risk_factors,
        status=pregnancy.status
    )

@router.post("/anc/visit", response_model=ANCVisitResponse)
def record_anc_visit(
    data: ANCVisitCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    pregnancy = db.query(Pregnancy).filter(Pregnancy.id == data.pregnancy_id).first()
    if not pregnancy:
        raise HTTPException(status_code=404, detail="Pregnancy not found")
    
    anc_visit = ANCVisit(
        pregnancy_id=data.pregnancy_id,
        visit_week=data.visit_week,
        weight=data.weight,
        blood_pressure_systolic=data.blood_pressure_systolic,
        blood_pressure_diastolic=data.blood_pressure_diastolic,
        fundal_height=data.fundal_height,
        fetal_heart_rate=data.fetal_heart_rate,
        notes=data.notes,
        conducted_by=current_user.id
    )
    
    db.add(anc_visit)
    
    # Update pregnancy week
    pregnancy.current_week = data.visit_week
    if data.visit_week <= 12:
        pregnancy.current_trimester = 1
    elif data.visit_week <= 28:
        pregnancy.current_trimester = 2
    else:
        pregnancy.current_trimester = 3
    
    db.commit()
    db.refresh(anc_visit)
    
    return ANCVisitResponse(
        id=anc_visit.id,
        pregnancy_id=anc_visit.pregnancy_id,
        visit_week=anc_visit.visit_week,
        visit_date=anc_visit.visit_date,
        weight=anc_visit.weight,
        blood_pressure=f"{anc_visit.blood_pressure_systolic}/{anc_visit.blood_pressure_diastolic}" if anc_visit.blood_pressure_systolic else None,
        fundal_height=anc_visit.fundal_height,
        fetal_heart_rate=anc_visit.fetal_heart_rate,
        notes=anc_visit.notes
    )

@router.get("/pregnancy/{pregnancy_id}", response_model=PregnancyResponse)
def get_pregnancy(
    pregnancy_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    pregnancy = db.query(Pregnancy).filter(Pregnancy.id == pregnancy_id).first()
    if not pregnancy:
        raise HTTPException(status_code=404, detail="Pregnancy not found")
    
    patient = db.query(Patient).filter(Patient.id == pregnancy.patient_id).first()
    
    return PregnancyResponse(
        id=pregnancy.id,
        patient_id=pregnancy.patient_id,
        patient_name=f"{patient.first_name} {patient.last_name}",
        lmp=pregnancy.lmp.date(),
        edd=pregnancy.edd.date() if pregnancy.edd else None,
        current_week=pregnancy.current_week,
        current_trimester=pregnancy.current_trimester,
        is_high_risk=pregnancy.is_high_risk,
        risk_factors=pregnancy.risk_factors,
        status=pregnancy.status
    )

@router.post("/child/register", response_model=ChildResponse)
def register_child(
    data: ChildCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Find mother by phone
    mother = db.query(Patient).filter(Patient.phone == data.mother_phone).first()
    if not mother:
        raise HTTPException(status_code=404, detail="Mother not found. Please register mother first.")
    
    child = Child(
        first_name=data.first_name,
        last_name=data.last_name,
        date_of_birth=data.date_of_birth,
        gender=data.gender,
        birth_weight=data.birth_weight,
        birth_height=data.birth_height,
        blood_type=data.blood_type,
        mother_id=mother.id
    )
    
    db.add(child)
    db.commit()
    db.refresh(child)
    
    return ChildResponse(
        id=child.id,
        first_name=child.first_name,
        last_name=child.last_name,
        date_of_birth=child.date_of_birth,
        gender=child.gender,
        birth_weight=child.birth_weight,
        birth_certificate_number=child.birth_certificate_number
    )

@router.get("/child/{child_id}", response_model=ChildResponse)
def get_child(
    child_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    child = db.query(Child).filter(Child.id == child_id).first()
    if not child:
        raise HTTPException(status_code=404, detail="Child not found")
    
    return ChildResponse(
        id=child.id,
        first_name=child.first_name,
        last_name=child.last_name,
        date_of_birth=child.date_of_birth,
        gender=child.gender,
        birth_weight=child.birth_weight,
        birth_certificate_number=child.birth_certificate_number
    )

# ==================== CHILDBIRTH ENDPOINTS ====================

@router.post("/childbirth/record")
def record_childbirth(
    pregnancy_id: int,
    delivery_date: str,
    delivery_method: str,
    attended_by: int,
    delivery_place: str = "hospital",
    complications: str = None,
    apgar_score_1min: int = None,
    apgar_score_5min: int = None,
    maternal_condition: str = "stable",
    notes: str = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Record a childbirth delivery"""
    delivery_date_obj = datetime.fromisoformat(delivery_date)
    return childbirth_service.record_delivery(
        pregnancy_id, delivery_date_obj, delivery_method, attended_by,
        delivery_place, complications, apgar_score_1min, apgar_score_5min,
        maternal_condition, notes, db
    )

@router.post("/childbirth/newborn")
def register_newborn(
    delivery_id: int,
    first_name: str,
    last_name: str,
    date_of_birth: str,
    gender: str,
    mother_id: int,
    birth_weight: float = None,
    birth_height: float = None,
    blood_type: str = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Register a newborn child"""
    dob = datetime.fromisoformat(date_of_birth)
    return childbirth_service.register_newborn(
        delivery_id, first_name, last_name, dob, gender, mother_id,
        birth_weight, birth_height, blood_type, None, db
    )

@router.get("/childbirth/delivery/{pregnancy_id}")
def get_delivery_by_pregnancy(
    pregnancy_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get delivery record by pregnancy ID"""
    delivery = childbirth_service.get_delivery_by_pregnancy(pregnancy_id)
    if not delivery:
        raise HTTPException(status_code=404, detail="Delivery record not found")
    return delivery

@router.get("/childbirth/statistics")
def get_delivery_statistics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get delivery statistics"""
    return childbirth_service.get_delivery_statistics()

# ==================== GROWTH MONITORING ENDPOINTS ====================

@router.post("/growth/record")
def record_growth(
    child_id: int,
    age_months: int,
    weight: float = None,
    height: float = None,
    head_circumference: float = None,
    gender: str = "Male",
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Record child growth measurement"""
    return growth_monitoring_service.record_growth(
        child_id, age_months, weight, height, head_circumference,
        current_user.id, gender
    )

@router.get("/growth/chart/{child_id}")
def get_growth_chart(
    child_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get growth chart data for child"""
    return growth_monitoring_service.get_growth_chart_data(child_id)

@router.get("/growth/milestones/{age_months}")
def get_milestones(
    age_months: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get developmental milestones for age"""
    return {"milestones": growth_monitoring_service.get_milestones(age_months)}

@router.get("/growth/records/{child_id}")
def get_growth_records(
    child_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get all growth records for a child"""
    return [r for r in growth_monitoring_service.growth_records if r["child_id"] == child_id]

# ==================== HIGH RISK PREGNANCY ENDPOINTS ====================

@router.post("/risk/assess")
def assess_pregnancy_risk(
    patient_id: int,
    age: int,
    risk_factors: List[str],
    previous_pregnancies: int = 0,
    previous_complications: List[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Assess pregnancy risk level"""
    return high_risk_service.assess_risk(
        patient_id, age, risk_factors, previous_pregnancies, previous_complications
    )

@router.get("/risk/{patient_id}")
def get_pregnancy_risk(
    patient_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get patient's pregnancy risk assessment"""
    risk = high_risk_service.get_patient_risk(patient_id)
    if not risk:
        raise HTTPException(status_code=404, detail="No risk assessment found")
    return risk

@router.get("/risk/monitoring/{risk_level}")
def get_monitoring_schedule(
    risk_level: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get monitoring schedule based on risk level"""
    return high_risk_service.get_monitoring_schedule(risk_level)

# ==================== POSTNATAL CARE ENDPOINTS ====================

@router.post("/postnatal/schedule")
def schedule_postnatal_visits(
    delivery_date: str,
    mother_id: int,
    child_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Schedule postnatal visits"""
    delivery = datetime.fromisoformat(delivery_date)
    return postnatal_service.schedule_visits(delivery, mother_id, child_id)

@router.post("/postnatal/visit/{visit_id}")
def record_postnatal_visit(
    visit_id: int,
    mother_weight: float = None,
    mother_bp_systolic: int = None,
    mother_bp_diastolic: int = None,
    baby_weight: float = None,
    baby_length: float = None,
    breastfeeding_status: str = None,
    complications: str = None,
    family_planning: bool = False,
    notes: str = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Record a postnatal visit"""
    return postnatal_service.record_visit(
        visit_id, mother_weight, mother_bp_systolic, mother_bp_diastolic,
        baby_weight, baby_length, breastfeeding_status, complications,
        family_planning, notes
    )

@router.get("/postnatal/upcoming/{mother_id}")
def get_upcoming_postnatal_visits(
    mother_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get upcoming postnatal visits"""
    return postnatal_service.get_upcoming_visits(mother_id)

@router.get("/postnatal/summary/{mother_id}")
def get_postnatal_summary(
    mother_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get postnatal visit summary"""
    return postnatal_service.get_visit_summary(mother_id)

# ==================== ULTRASOUND ENDPOINTS ====================

@router.post("/ultrasound/record")
def record_ultrasound(
    pregnancy_id: int,
    gestational_age_weeks: int,
    findings: str,
    fetal_heart_rate: int = None,
    fetal_position: str = None,
    estimated_fetal_weight: float = None,
    amniotic_fluid: str = "normal",
    placenta_position: str = None,
    anomalies: str = None,
    notes: str = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Record an ultrasound examination"""
    return ultrasound_service.record_ultrasound(
        pregnancy_id, gestational_age_weeks, findings, current_user.id,
        fetal_heart_rate, fetal_position, estimated_fetal_weight,
        amniotic_fluid, placenta_position, anomalies, None, notes
    )

@router.get("/ultrasound/pregnancy/{pregnancy_id}")
def get_pregnancy_ultrasounds(
    pregnancy_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get all ultrasounds for a pregnancy"""
    return ultrasound_service.get_pregnancy_ultrasounds(pregnancy_id)

@router.get("/ultrasound/latest/{pregnancy_id}")
def get_latest_ultrasound(
    pregnancy_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get most recent ultrasound"""
    result = ultrasound_service.get_latest_ultrasound(pregnancy_id)
    if not result:
        raise HTTPException(status_code=404, detail="No ultrasound records found")
    return result

@router.get("/ultrasound/trend/{pregnancy_id}")
def get_fetal_growth_trend(
    pregnancy_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get fetal growth trend from serial ultrasounds"""
    return ultrasound_service.get_fetal_growth_trend(pregnancy_id)

@router.get("/ultrasound/schedule/{trimester}")
def get_ultrasound_schedule(
    trimester: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get recommended ultrasound schedule by trimester"""
    return ultrasound_service.get_ultrasound_schedule(trimester)