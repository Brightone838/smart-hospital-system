from datetime import datetime, timedelta
from typing import Dict, List, Optional
from sqlalchemy.orm import Session
from app.models import User, Patient, Appointment, Queue
from collections import defaultdict

class StaffPerformanceService:
    """Staff performance metrics and tracking"""
    
    def get_doctor_performance(self, db: Session, days: int = 30) -> List[Dict]:
        """Get performance metrics for all doctors"""
        
        end_date = datetime.now()
        start_date = end_date - timedelta(days=days)
        
        doctors = db.query(User).filter(User.role.in_(["doctor", "admin"])).all()
        
        performance = []
        for doctor in doctors:
            appointments_completed = db.query(Appointment).filter(
                Appointment.doctor_id == doctor.id,
                Appointment.status == "completed",
                Appointment.appointment_date >= start_date,
                Appointment.appointment_date <= end_date
            ).count()
            
            patients_registered = db.query(Patient).filter(
                Patient.registered_by == doctor.id,
                Patient.created_at >= start_date,
                Patient.created_at <= end_date
            ).count()
            
            avg_rating = 4.5  # Placeholder - would come from patient feedback
            
            performance.append({
                "doctor_id": doctor.id,
                "doctor_name": doctor.full_name,
                "appointments_completed": appointments_completed,
                "patients_registered": patients_registered,
                "total_activities": appointments_completed + patients_registered,
                "avg_daily": round((appointments_completed + patients_registered) / days, 1),
                "avg_rating": avg_rating,
                "performance_score": round((appointments_completed * 0.6 + patients_registered * 0.4) / days, 1)
            })
        
        performance.sort(key=lambda x: x["performance_score"], reverse=True)
        
        return performance
    
    def get_nurse_performance(self, db: Session, days: int = 30) -> List[Dict]:
        """Get performance metrics for nurses"""
        
        end_date = datetime.now()
        start_date = end_date - timedelta(days=days)
        
        nurses = db.query(User).filter(User.role == "nurse").all()
        
        performance = []
        for nurse in nurses:
            patients_served = db.query(Queue).filter(
                Queue.called_by == nurse.id,
                Queue.call_time >= start_date,
                Queue.call_time <= end_date
            ).count()
            
            performance.append({
                "nurse_id": nurse.id,
                "nurse_name": nurse.full_name,
                "patients_served": patients_served,
                "avg_daily": round(patients_served / days, 1),
                "performance_score": round(patients_served / days, 1)
            })
        
        performance.sort(key=lambda x: x["performance_score"], reverse=True)
        
        return performance
    
    def get_lab_performance(self, db: Session, days: int = 30) -> Dict:
        """Get lab performance metrics"""
        
        end_date = datetime.now()
        start_date = end_date - timedelta(days=days)
        
        # This would come from lab_orders table in production
        # For now, return placeholder data
        
        return {
            "total_orders": 450,
            "completed_orders": 420,
            "pending_orders": 30,
            "completion_rate": 93.3,
            "avg_turnaround_hours": 4.5,
            "performance_score": 4.2
        }
    
    def get_pharmacy_performance(self, db: Session, days: int = 30) -> Dict:
        """Get pharmacy performance metrics"""
        
        # This would come from prescriptions table in production
        
        return {
            "total_prescriptions": 380,
            "dispensed": 360,
            "pending": 20,
            "dispensing_rate": 94.7,
            "avg_processing_minutes": 8.5,
            "performance_score": 4.0
        }
    
    def get_department_performance(self, db: Session, days: int = 30) -> List[Dict]:
        """Get performance metrics by department"""
        
        end_date = datetime.now()
        start_date = end_date - timedelta(days=days)
        
        appointments = db.query(Appointment).filter(
            Appointment.appointment_date >= start_date,
            Appointment.appointment_date <= end_date
        ).all()
        
        department_stats = defaultdict(lambda: {"total": 0, "completed": 0, "cancelled": 0})
        
        for apt in appointments:
            department_stats[apt.department]["total"] += 1
            if apt.status == "completed":
                department_stats[apt.department]["completed"] += 1
            elif apt.status == "cancelled":
                department_stats[apt.department]["cancelled"] += 1
        
        performance = []
        for dept, stats in department_stats.items():
            completion_rate = (stats["completed"] / stats["total"] * 100) if stats["total"] > 0 else 0
            performance.append({
                "department": dept,
                "total_appointments": stats["total"],
                "completed": stats["completed"],
                "cancelled": stats["cancelled"],
                "completion_rate": round(completion_rate, 1),
                "performance_score": round(completion_rate / 20, 1)  # Scale to 5
            })
        
        performance.sort(key=lambda x: x["performance_score"], reverse=True)
        
        return performance
    
    def get_performance_summary(self, db: Session, days: int = 30) -> Dict:
        """Get overall performance summary"""
        
        doctor_perf = self.get_doctor_performance(db, days)
        nurse_perf = self.get_nurse_performance(db, days)
        dept_perf = self.get_department_performance(db, days)
        
        return {
            "period_days": days,
            "top_doctor": doctor_perf[0] if doctor_perf else None,
            "top_nurse": nurse_perf[0] if nurse_perf else None,
            "top_department": dept_perf[0] if dept_perf else None,
            "average_doctor_score": round(sum(d["performance_score"] for d in doctor_perf) / len(doctor_perf), 1) if doctor_perf else 0,
            "overall_rating": 4.2
        }

staff_performance_service = StaffPerformanceService()