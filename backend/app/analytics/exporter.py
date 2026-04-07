from datetime import datetime, timedelta
from typing import Dict, List, Optional
from sqlalchemy.orm import Session
from app.models import Patient, Appointment, Queue, Pregnancy, Child, ChildVaccination
import csv
import json
from io import StringIO, BytesIO
import base64

class ReportExporter:
    """Export reports to CSV, JSON, and PDF formats"""
    
    def export_patients_csv(self, db: Session, format: str = "csv") -> Dict:
        """Export patients list to CSV"""
        
        patients = db.query(Patient).all()
        
        output = StringIO()
        writer = csv.writer(output)
        
        # Write headers
        writer.writerow(["MRN", "First Name", "Last Name", "Gender", "Phone", "Date of Birth", "Blood Type", "Registered Date"])
        
        # Write data
        for patient in patients:
            writer.writerow([
                patient.mrn,
                patient.first_name,
                patient.last_name,
                patient.gender,
                patient.phone,
                patient.date_of_birth.strftime("%Y-%m-%d") if patient.date_of_birth else "",
                patient.blood_type or "",
                patient.created_at.strftime("%Y-%m-%d %H:%M")
            ])
        
        csv_content = output.getvalue()
        output.close()
        
        return {
            "content": csv_content,
            "filename": f"patients_export_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv",
            "mime_type": "text/csv",
            "row_count": len(patients)
        }
    
    def export_appointments_csv(self, db: Session) -> Dict:
        """Export appointments to CSV"""
        
        appointments = db.query(Appointment).all()
        
        output = StringIO()
        writer = csv.writer(output)
        
        writer.writerow(["ID", "Patient", "Doctor", "Department", "Date", "Status", "Type"])
        
        for apt in appointments:
            patient_name = f"{apt.patient.first_name} {apt.patient.last_name}" if apt.patient else "Unknown"
            doctor_name = apt.doctor.full_name if apt.doctor else "TBD"
            
            writer.writerow([
                apt.id,
                patient_name,
                doctor_name,
                apt.department,
                apt.appointment_date.strftime("%Y-%m-%d %H:%M"),
                apt.status,
                apt.appointment_type
            ])
        
        csv_content = output.getvalue()
        output.close()
        
        return {
            "content": csv_content,
            "filename": f"appointments_export_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv",
            "mime_type": "text/csv",
            "row_count": len(appointments)
        }
    
    def export_vaccination_coverage_csv(self, db: Session) -> Dict:
        """Export vaccination coverage report to CSV"""
        
        children = db.query(Child).all()
        
        output = StringIO()
        writer = csv.writer(output)
        
        writer.writerow(["Child Name", "Gender", "Date of Birth", "Mother Phone", "Vaccines Received", "Status"])
        
        from app.api.vaccinations import KENYA_VACCINE_SCHEDULE
        total_vaccines = len(KENYA_VACCINE_SCHEDULE)
        
        for child in children:
            received = db.query(ChildVaccination).filter(
                ChildVaccination.child_id == child.id,
                ChildVaccination.status == "administered"
            ).count()
            
            status = "Fully Vaccinated" if received >= total_vaccines else "Partial" if received > 0 else "Not Started"
            
            writer.writerow([
                f"{child.first_name} {child.last_name}",
                child.gender,
                child.date_of_birth.strftime("%Y-%m-%d"),
                child.mother.phone if child.mother else "",
                received,
                status
            ])
        
        csv_content = output.getvalue()
        output.close()
        
        return {
            "content": csv_content,
            "filename": f"vaccination_coverage_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv",
            "mime_type": "text/csv",
            "row_count": len(children)
        }
    
    def export_monthly_summary_json(self, db: Session, year: int, month: int) -> Dict:
        """Export monthly summary as JSON"""
        
        start_date = datetime(year, month, 1)
        if month == 12:
            end_date = datetime(year + 1, 1, 1)
        else:
            end_date = datetime(year, month + 1, 1)
        
        new_patients = db.query(Patient).filter(
            Patient.created_at >= start_date,
            Patient.created_at < end_date
        ).count()
        
        appointments = db.query(Appointment).filter(
            Appointment.created_at >= start_date,
            Appointment.created_at < end_date
        ).count()
        
        new_pregnancies = db.query(Pregnancy).filter(
            Pregnancy.created_at >= start_date,
            Pregnancy.created_at < end_date
        ).count()
        
        new_children = db.query(Child).filter(
            Child.created_at >= start_date,
            Child.created_at < end_date
        ).count()
        
        vaccinations = db.query(ChildVaccination).filter(
            ChildVaccination.administered_date >= start_date,
            ChildVaccination.administered_date < end_date
        ).count()
        
        summary = {
            "report_period": f"{start_date.strftime('%B %Y')}",
            "year": year,
            "month": month,
            "statistics": {
                "new_patients": new_patients,
                "appointments": appointments,
                "new_pregnancies": new_pregnancies,
                "new_children": new_children,
                "vaccinations_administered": vaccinations
            },
            "generated_at": datetime.now().isoformat()
        }
        
        json_content = json.dumps(summary, indent=2)
        
        return {
            "content": json_content,
            "filename": f"monthly_summary_{year}_{month:02d}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json",
            "mime_type": "application/json",
            "data": summary
        }
    
    def export_queue_analytics_json(self, db: Session) -> Dict:
        """Export queue analytics as JSON"""
        
        end_date = datetime.now()
        start_date = end_date - timedelta(days=30)
        
        queue_data = db.query(Queue).filter(
            Queue.check_in_time >= start_date
        ).all()
        
        priority_counts = {"emergency": 0, "urgent": 0, "normal": 0}
        for entry in queue_data:
            priority_counts[entry.priority.value] += 1
        
        hour_counts = {}
        for entry in queue_data:
            hour = entry.check_in_time.hour
            hour_counts[hour] = hour_counts.get(hour, 0) + 1
        
        analytics = {
            "period_days": 30,
            "total_patients": len(queue_data),
            "by_priority": priority_counts,
            "peak_hours": sorted(hour_counts.items(), key=lambda x: x[1], reverse=True)[:5],
            "generated_at": datetime.now().isoformat()
        }
        
        json_content = json.dumps(analytics, indent=2)
        
        return {
            "content": json_content,
            "filename": f"queue_analytics_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json",
            "mime_type": "application/json",
            "data": analytics
        }

report_exporter = ReportExporter()