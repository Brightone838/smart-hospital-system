from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any
from collections import defaultdict

from app.database import get_db
from app.models import Patient, Queue, Appointment, Pregnancy, Child, ChildVaccination, User
from app.security.auth import get_current_user, get_current_admin

# Import analytics services
from app.analytics.forecasting import forecasting_service
from app.analytics.exporter import report_exporter
from app.analytics.outbreak import outbreak_detection_service
from app.analytics.performance import staff_performance_service
from app.analytics.response_times import emergency_response_service

router = APIRouter(prefix="/analytics", tags=["Analytics"])

# ==================== DASHBOARD SUMMARY ENDPOINTS ====================

@router.get("/dashboard/summary")
def get_dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get main dashboard statistics"""
    
    today = datetime.now().date()
    start_of_day = datetime.combine(today, datetime.min.time())
    
    # Patient statistics
    total_patients = db.query(Patient).count()
    patients_today = db.query(Patient).filter(Patient.created_at >= start_of_day).count()
    
    # Queue statistics
    queue_stats = {
        "emergency": db.query(Queue).filter(Queue.status == "waiting", Queue.priority == "emergency").count(),
        "urgent": db.query(Queue).filter(Queue.status == "waiting", Queue.priority == "urgent").count(),
        "normal": db.query(Queue).filter(Queue.status == "waiting", Queue.priority == "normal").count(),
        "total_waiting": db.query(Queue).filter(Queue.status == "waiting").count(),
        "average_wait_time": 15
    }
    
    # Appointment statistics
    appointments_today = db.query(Appointment).filter(
        Appointment.appointment_date >= start_of_day,
        Appointment.appointment_date < start_of_day + timedelta(days=1)
    ).count()
    
    appointments_upcoming = db.query(Appointment).filter(
        Appointment.appointment_date > datetime.now(),
        Appointment.status == "scheduled"
    ).count()
    
    # Maternal health statistics
    active_pregnancies = db.query(Pregnancy).filter(Pregnancy.status == "active").count()
    children_registered = db.query(Child).count()
    
    # Vaccination statistics
    total_vaccines_administered = db.query(ChildVaccination).filter(
        ChildVaccination.status == "administered"
    ).count()
    
    return {
        "patients": {
            "total": total_patients,
            "today": patients_today
        },
        "queue": queue_stats,
        "appointments": {
            "today": appointments_today,
            "upcoming": appointments_upcoming
        },
        "maternal": {
            "active_pregnancies": active_pregnancies,
            "children_registered": children_registered
        },
        "vaccinations": {
            "total_administered": total_vaccines_administered
        },
        "last_updated": datetime.now().isoformat()
    }

@router.get("/patients/trends")
def get_patient_trends(
    days: int = 30,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get patient registration trends over time"""
    
    end_date = datetime.now()
    start_date = end_date - timedelta(days=days)
    
    daily_counts = defaultdict(int)
    
    patients = db.query(Patient).filter(
        Patient.created_at >= start_date,
        Patient.created_at <= end_date
    ).all()
    
    for patient in patients:
        date_key = patient.created_at.strftime("%Y-%m-%d")
        daily_counts[date_key] += 1
    
    labels = []
    data = []
    current = start_date
    
    while current <= end_date:
        date_key = current.strftime("%Y-%m-%d")
        labels.append(date_key)
        data.append(daily_counts.get(date_key, 0))
        current += timedelta(days=1)
    
    return {
        "labels": labels,
        "datasets": [
            {
                "label": "Patient Registrations",
                "data": data,
                "borderColor": "#0ea5e9",
                "backgroundColor": "rgba(14, 165, 233, 0.1)",
                "fill": True
            }
        ]
    }

@router.get("/queue/analytics")
def get_queue_analytics(
    days: int = 7,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get queue analytics and wait times"""
    
    end_date = datetime.now()
    start_date = end_date - timedelta(days=days)
    
    queue_data = db.query(Queue).filter(
        Queue.check_in_time >= start_date
    ).all()
    
    priority_counts = {
        "emergency": 0,
        "urgent": 0,
        "normal": 0
    }
    
    for entry in queue_data:
        priority_counts[entry.priority.value] += 1
    
    hour_counts = defaultdict(int)
    for entry in queue_data:
        hour = entry.check_in_time.hour
        hour_counts[hour] += 1
    
    peak_hours = sorted(hour_counts.items(), key=lambda x: x[1], reverse=True)[:5]
    
    return {
        "total_patients": len(queue_data),
        "by_priority": priority_counts,
        "peak_hours": [{"hour": h, "count": c} for h, c in peak_hours],
        "period_days": days
    }

@router.get("/appointments/analytics")
def get_appointment_analytics(
    days: int = 30,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get appointment analytics"""
    
    end_date = datetime.now()
    start_date = end_date - timedelta(days=days)
    
    appointments = db.query(Appointment).filter(
        Appointment.created_at >= start_date
    ).all()
    
    status_counts = defaultdict(int)
    department_counts = defaultdict(int)
    
    for apt in appointments:
        status_counts[apt.status] += 1
        department_counts[apt.department] += 1
    
    return {
        "total": len(appointments),
        "by_status": dict(status_counts),
        "by_department": dict(department_counts),
        "period_days": days
    }

@router.get("/vaccinations/coverage")
def get_vaccination_coverage(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get vaccination coverage rates"""
    
    total_children = db.query(Child).count()
    
    if total_children == 0:
        return {"coverage": 0, "total_children": 0, "vaccinated": 0}
    
    vaccinated_children = db.query(ChildVaccination.child_id).distinct().count()
    coverage_percentage = (vaccinated_children / total_children) * 100
    
    return {
        "coverage": round(coverage_percentage, 2),
        "total_children": total_children,
        "vaccinated_children": vaccinated_children,
        "pending_children": total_children - vaccinated_children
    }

@router.get("/performance/staff")
def get_staff_performance(
    days: int = 30,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    """Get staff performance metrics (Admin only)"""
    
    end_date = datetime.now()
    start_date = end_date - timedelta(days=days)
    
    doctors = db.query(User).filter(User.role.in_(["doctor", "admin"])).all()
    
    performance = []
    for doctor in doctors:
        appointments_completed = db.query(Appointment).filter(
            Appointment.doctor_id == doctor.id,
            Appointment.status == "completed",
            Appointment.appointment_date >= start_date
        ).count()
        
        patients_registered = db.query(Patient).filter(
            Patient.registered_by == doctor.id,
            Patient.created_at >= start_date
        ).count()
        
        performance.append({
            "doctor_id": doctor.id,
            "doctor_name": doctor.full_name,
            "appointments_completed": appointments_completed,
            "patients_registered": patients_registered,
            "total_activities": appointments_completed + patients_registered
        })
    
    performance.sort(key=lambda x: x["total_activities"], reverse=True)
    
    return {
        "performance": performance,
        "period_days": days
    }

@router.get("/reports/daily")
def get_daily_report(
    date: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    """Generate daily report (Admin only)"""
    
    if date:
        report_date = datetime.strptime(date, "%Y-%m-%d")
    else:
        report_date = datetime.now()
    
    start_of_day = datetime.combine(report_date.date(), datetime.min.time())
    end_of_day = start_of_day + timedelta(days=1)
    
    new_patients = db.query(Patient).filter(
        Patient.created_at >= start_of_day,
        Patient.created_at < end_of_day
    ).count()
    
    queue_entries = db.query(Queue).filter(
        Queue.check_in_time >= start_of_day,
        Queue.check_in_time < end_of_day
    ).count()
    
    queue_completed = db.query(Queue).filter(
        Queue.complete_time >= start_of_day,
        Queue.complete_time < end_of_day
    ).count()
    
    appointments = db.query(Appointment).filter(
        Appointment.appointment_date >= start_of_day,
        Appointment.appointment_date < end_of_day
    ).count()
    
    pregnancies = db.query(Pregnancy).filter(
        Pregnancy.created_at >= start_of_day,
        Pregnancy.created_at < end_of_day
    ).count()
    
    vaccinations = db.query(ChildVaccination).filter(
        ChildVaccination.administered_date >= start_of_day,
        ChildVaccination.administered_date < end_of_day
    ).count()
    
    return {
        "report_date": report_date.strftime("%Y-%m-%d"),
        "summary": {
            "new_patients": new_patients,
            "queue_entries": queue_entries,
            "queue_completed": queue_completed,
            "appointments": appointments,
            "pregnancies_registered": pregnancies,
            "vaccinations_administered": vaccinations
        }
    }

@router.get("/reports/monthly")
def get_monthly_report(
    year: int,
    month: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    """Generate monthly report (Admin only)"""
    
    start_date = datetime(year, month, 1)
    if month == 12:
        end_date = datetime(year + 1, 1, 1)
    else:
        end_date = datetime(year, month + 1, 1)
    
    new_patients = db.query(Patient).filter(
        Patient.created_at >= start_date,
        Patient.created_at < end_date
    ).count()
    
    queue_total = db.query(Queue).filter(
        Queue.check_in_time >= start_date,
        Queue.check_in_time < end_date
    ).count()
    
    queue_by_priority = {}
    for priority in ["emergency", "urgent", "normal"]:
        count = db.query(Queue).filter(
            Queue.check_in_time >= start_date,
            Queue.check_in_time < end_date,
            Queue.priority == priority
        ).count()
        queue_by_priority[priority] = count
    
    appointments_total = db.query(Appointment).filter(
        Appointment.created_at >= start_date,
        Appointment.created_at < end_date
    ).count()
    
    appointments_by_status = {}
    for status in ["scheduled", "confirmed", "completed", "cancelled"]:
        count = db.query(Appointment).filter(
            Appointment.created_at >= start_date,
            Appointment.created_at < end_date,
            Appointment.status == status
        ).count()
        appointments_by_status[status] = count
    
    pregnancies_new = db.query(Pregnancy).filter(
        Pregnancy.created_at >= start_date,
        Pregnancy.created_at < end_date
    ).count()
    
    children_new = db.query(Child).filter(
        Child.created_at >= start_date,
        Child.created_at < end_date
    ).count()
    
    vaccinations_total = db.query(ChildVaccination).filter(
        ChildVaccination.administered_date >= start_date,
        ChildVaccination.administered_date < end_date
    ).count()
    
    return {
        "year": year,
        "month": month,
        "period": f"{start_date.strftime('%B %Y')}",
        "summary": {
            "new_patients": new_patients,
            "queue": {
                "total": queue_total,
                "by_priority": queue_by_priority
            },
            "appointments": {
                "total": appointments_total,
                "by_status": appointments_by_status
            },
            "maternal": {
                "new_pregnancies": pregnancies_new,
                "new_children": children_new
            },
            "vaccinations": {
                "total_administered": vaccinations_total
            }
        }
    }

# ==================== FORECASTING ENDPOINTS ====================

@router.get("/forecast/patient-volume")
def forecast_patient_volume(
    days: int = 30,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Forecast patient volume for next X days"""
    return forecasting_service.forecast_patient_volume(db, days)

@router.get("/forecast/appointment-demand")
def forecast_appointment_demand(
    weeks: int = 4,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Forecast appointment demand by department"""
    return forecasting_service.forecast_appointment_demand(db, weeks)

@router.get("/forecast/peak-hours")
def forecast_peak_hours(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Forecast peak hours for queue management"""
    return forecasting_service.forecast_peak_hours(db)

# ==================== EXPORT ENDPOINTS ====================

@router.get("/export/patients")
def export_patients(
    format: str = "csv",
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Export patients list to CSV"""
    return report_exporter.export_patients_csv(db, format)

@router.get("/export/appointments")
def export_appointments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Export appointments to CSV"""
    return report_exporter.export_appointments_csv(db)

@router.get("/export/vaccination-coverage")
def export_vaccination_coverage(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Export vaccination coverage report to CSV"""
    return report_exporter.export_vaccination_coverage_csv(db)

@router.get("/export/monthly-summary")
def export_monthly_summary(
    year: int,
    month: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Export monthly summary as JSON"""
    return report_exporter.export_monthly_summary_json(db, year, month)

@router.get("/export/queue-analytics")
def export_queue_analytics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Export queue analytics as JSON"""
    return report_exporter.export_queue_analytics_json(db)

# ==================== OUTBREAK DETECTION ENDPOINTS ====================

@router.get("/outbreak/detect")
def detect_outbreaks(
    hours: int = 24,
    threshold: int = 3,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Detect disease outbreaks in the last X hours"""
    return outbreak_detection_service.detect_clusters(db, hours, threshold)

@router.get("/outbreak/summary")
def get_outbreak_summary(
    days: int = 7,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get outbreak summary for the last X days"""
    return outbreak_detection_service.get_outbreak_summary(db, days)

@router.get("/outbreak/trend/{disease}")
def get_disease_trend(
    disease: str,
    days: int = 30,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get trend for specific disease"""
    return outbreak_detection_service.get_disease_trend(db, disease, days)

# ==================== STAFF PERFORMANCE ENDPOINTS ====================

@router.get("/performance/doctors")
def get_doctor_performance(
    days: int = 30,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    """Get doctor performance metrics (Admin only)"""
    return staff_performance_service.get_doctor_performance(db, days)

@router.get("/performance/nurses")
def get_nurse_performance(
    days: int = 30,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    """Get nurse performance metrics (Admin only)"""
    return staff_performance_service.get_nurse_performance(db, days)

@router.get("/performance/departments")
def get_department_performance(
    days: int = 30,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    """Get department performance metrics (Admin only)"""
    return staff_performance_service.get_department_performance(db, days)

@router.get("/performance/summary")
def get_performance_summary(
    days: int = 30,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    """Get overall performance summary (Admin only)"""
    return staff_performance_service.get_performance_summary(db, days)

# ==================== RESPONSE TIME ENDPOINTS ====================

@router.get("/response/emergency")
def get_emergency_response_time(
    days: int = 30,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get average emergency response time"""
    return emergency_response_service.get_average_response_time(db, days)

@router.get("/response/trend")
def get_response_time_trend(
    days: int = 30,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get response time trend over time"""
    return emergency_response_service.get_response_time_trend(db, days)

@router.get("/response/by-hour")
def get_response_time_by_hour(
    days: int = 30,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get response time breakdown by hour"""
    return emergency_response_service.get_response_time_by_hour(db, days)

@router.get("/response/wait-times")
def get_appointment_wait_times(
    days: int = 30,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get average wait times for appointments"""
    return emergency_response_service.get_appointment_wait_times(db, days)

@router.get("/response/performance")
def get_performance_metrics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get comprehensive performance metrics"""
    return emergency_response_service.get_performance_metrics(db)