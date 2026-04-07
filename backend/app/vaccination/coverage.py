from datetime import datetime, timedelta
from typing import Dict, List, Optional
from sqlalchemy.orm import Session
from app.models import Child, ChildVaccination, Vaccine

class VaccinationCoverageService:
    """Vaccination coverage reporting service"""
    
    def __init__(self):
        self.coverage_reports = []
    
    def calculate_coverage(self, db: Session, region: str = None, 
                          age_group: str = None) -> Dict:
        """Calculate vaccination coverage rates"""
        
        query = db.query(Child)
        if region:
            query = query.filter(Child.address.contains(region))
        
        total_children = query.count()
        
        if total_children == 0:
            return {"coverage": 0, "total_children": 0, "message": "No children found"}
        
        vaccinated_children = db.query(ChildVaccination.child_id).distinct().count()
        
        vaccines = db.query(Vaccine).all()
        vaccine_coverage = {}
        
        for vaccine in vaccines:
            vaccinated_count = db.query(ChildVaccination).filter(
                ChildVaccination.vaccine_name == vaccine.name,
                ChildVaccination.status == "administered"
            ).count()
            
            vaccine_coverage[vaccine.name] = {
                "vaccinated": vaccinated_count,
                "coverage_percentage": round(vaccinated_count / total_children * 100, 1) if total_children > 0 else 0
            }
        
        today = datetime.now().date()
        age_groups = {
            "0-12 months": 0,
            "12-24 months": 0,
            "24-60 months": 0,
            "5+ years": 0
        }
        
        children = query.all()
        for child in children:
            age_months = (today - child.date_of_birth.date()).days // 30
            fully_vaccinated = self._is_fully_vaccinated(child.id, db)
            
            if age_months <= 12:
                group = "0-12 months"
            elif age_months <= 24:
                group = "12-24 months"
            elif age_months <= 60:
                group = "24-60 months"
            else:
                group = "5+ years"
            
            if fully_vaccinated:
                age_groups[group] = age_groups.get(group, 0) + 1
        
        coverage_percentage = (vaccinated_children / total_children * 100) if total_children > 0 else 0
        
        report = {
            "report_date": datetime.now().isoformat(),
            "total_children": total_children,
            "vaccinated_children": vaccinated_children,
            "coverage_percentage": round(coverage_percentage, 1),
            "vaccine_coverage": vaccine_coverage,
            "age_group_coverage": age_groups,
            "fully_vaccinated_children": sum(age_groups.values()),
            "target_achieved": coverage_percentage >= 90
        }
        
        self.coverage_reports.append(report)
        
        return report
    
    def _is_fully_vaccinated(self, child_id: int, db: Session) -> bool:
        """Check if child is fully vaccinated"""
        
        required_vaccines = db.query(Vaccine).filter(Vaccine.is_mandatory == True).count()
        received_vaccines = db.query(ChildVaccination).filter(
            ChildVaccination.child_id == child_id,
            ChildVaccination.status == "administered"
        ).count()
        
        return received_vaccines >= required_vaccines
    
    def get_dropout_rate(self, db: Session, vaccine_series: List[str]) -> Dict:
        """Calculate dropout rate between vaccine doses"""
        
        if len(vaccine_series) < 2:
            return {"error": "Need at least 2 vaccines for dropout calculation"}
        
        first_vaccine = vaccine_series[0]
        last_vaccine = vaccine_series[-1]
        
        received_first = db.query(ChildVaccination).filter(
            ChildVaccination.vaccine_name == first_vaccine,
            ChildVaccination.status == "administered"
        ).count()
        
        received_last = db.query(ChildVaccination).filter(
            ChildVaccination.vaccine_name == last_vaccine,
            ChildVaccination.status == "administered"
        ).count()
        
        if received_first == 0:
            dropout_rate = 0
        else:
            dropout_rate = ((received_first - received_last) / received_first) * 100
        
        return {
            "first_vaccine": first_vaccine,
            "last_vaccine": last_vaccine,
            "received_first": received_first,
            "received_last": received_last,
            "dropout_rate": round(dropout_rate, 1),
            "status": "Good" if dropout_rate < 10 else "Needs improvement" if dropout_rate < 20 else "Critical"
        }
    
    def get_coverage_trend(self, db: Session, months: int = 12) -> List[Dict]:
        """Get vaccination coverage trend over time"""
        
        trend = []
        end_date = datetime.now()
        
        for i in range(months):
            month_date = end_date - timedelta(days=30 * i)
            month_start = month_date.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
            
            children_in_month = db.query(Child).filter(
                Child.created_at >= month_start,
                Child.created_at < month_start + timedelta(days=32)
            ).count()
            
            vaccinated_in_month = db.query(ChildVaccination).filter(
                ChildVaccination.administered_date >= month_start,
                ChildVaccination.administered_date < month_start + timedelta(days=32)
            ).count()
            
            trend.append({
                "month": month_start.strftime("%Y-%m"),
                "children_registered": children_in_month,
                "vaccinations_given": vaccinated_in_month,
                "coverage": round(vaccinated_in_month / children_in_month * 100, 1) if children_in_month > 0 else 0
            })
        
        return trend

# Create singleton instance
vaccination_coverage_service = VaccinationCoverageService()