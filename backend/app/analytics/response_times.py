from datetime import datetime, timedelta
from typing import Dict, List, Optional
from sqlalchemy.orm import Session
from app.models import Queue, Appointment
from collections import defaultdict

class EmergencyResponseService:
    """Emergency response time tracking and analytics"""
    
    def get_average_response_time(self, db: Session, days: int = 30) -> Dict:
        """Calculate average emergency response time"""
        
        end_date = datetime.now()
        start_date = end_date - timedelta(days=days)
        
        # Get emergency queue entries
        emergency_entries = db.query(Queue).filter(
            Queue.priority == "emergency",
            Queue.check_in_time >= start_date,
            Queue.check_in_time <= end_date,
            Queue.call_time.isnot(None)
        ).all()
        
        if not emergency_entries:
            return {"message": "No emergency data available", "average_response_minutes": 0}
        
        response_times = []
        for entry in emergency_entries:
            response_time = (entry.call_time - entry.check_in_time).total_seconds() / 60
            response_times.append(response_time)
        
        avg_response = sum(response_times) / len(response_times)
        
        return {
            "period_days": days,
            "total_emergencies": len(emergency_entries),
            "average_response_minutes": round(avg_response, 1),
            "min_response_minutes": round(min(response_times), 1),
            "max_response_minutes": round(max(response_times), 1),
            "target_met": avg_response <= 5,  # Target: 5 minutes for emergencies
            "performance_grade": "Excellent" if avg_response <= 3 else "Good" if avg_response <= 5 else "Needs Improvement" if avg_response <= 10 else "Critical"
        }
    
    def get_response_time_trend(self, db: Session, days: int = 30) -> List[Dict]:
        """Get response time trend over time"""
        
        end_date = datetime.now()
        start_date = end_date - timedelta(days=days)
        
        daily_responses = defaultdict(list)
        
        emergency_entries = db.query(Queue).filter(
            Queue.priority == "emergency",
            Queue.check_in_time >= start_date,
            Queue.check_in_time <= end_date,
            Queue.call_time.isnot(None)
        ).all()
        
        for entry in emergency_entries:
            date_key = entry.check_in_time.strftime("%Y-%m-%d")
            response_time = (entry.call_time - entry.check_in_time).total_seconds() / 60
            daily_responses[date_key].append(response_time)
        
        trend = []
        current = start_date
        while current <= end_date:
            date_key = current.strftime("%Y-%m-%d")
            times = daily_responses.get(date_key, [])
            avg_time = sum(times) / len(times) if times else None
            
            trend.append({
                "date": date_key,
                "average_response_minutes": round(avg_time, 1) if avg_time else None,
                "emergency_count": len(times)
            })
            current += timedelta(days=1)
        
        return trend
    
    def get_response_time_by_hour(self, db: Session, days: int = 30) -> List[Dict]:
        """Get response time breakdown by hour of day"""
        
        end_date = datetime.now()
        start_date = end_date - timedelta(days=days)
        
        hour_responses = defaultdict(list)
        
        emergency_entries = db.query(Queue).filter(
            Queue.priority == "emergency",
            Queue.check_in_time >= start_date,
            Queue.check_in_time <= end_date,
            Queue.call_time.isnot(None)
        ).all()
        
        for entry in emergency_entries:
            hour = entry.check_in_time.hour
            response_time = (entry.call_time - entry.check_in_time).total_seconds() / 60
            hour_responses[hour].append(response_time)
        
        by_hour = []
        for hour in range(24):
            times = hour_responses.get(hour, [])
            avg_time = sum(times) / len(times) if times else 0
            
            by_hour.append({
                "hour": hour,
                "average_response_minutes": round(avg_time, 1),
                "emergency_count": len(times),
                "performance": "Good" if avg_time <= 5 else "Poor" if avg_time > 0 else "No Data"
            })
        
        return by_hour
    
    def get_appointment_wait_times(self, db: Session, days: int = 30) -> Dict:
        """Calculate average wait times for appointments"""
        
        end_date = datetime.now()
        start_date = end_date - timedelta(days=days)
        
        appointments = db.query(Appointment).filter(
            Appointment.appointment_date >= start_date,
            Appointment.appointment_date <= end_date,
            Appointment.status == "completed"
        ).all()
        
        if not appointments:
            return {"message": "No appointment data available"}
        
        # Calculate wait time from booking to appointment
        wait_times = []
        for apt in appointments:
            wait_time = (apt.appointment_date - apt.created_at).total_seconds() / 60 / 60  # hours
            wait_times.append(wait_time)
        
        avg_wait = sum(wait_times) / len(wait_times)
        
        return {
            "period_days": days,
            "total_appointments": len(appointments),
            "average_wait_hours": round(avg_wait, 1),
            "min_wait_hours": round(min(wait_times), 1),
            "max_wait_hours": round(max(wait_times), 1),
            "by_department": self._get_department_wait_times(db, start_date, end_date)
        }
    
    def _get_department_wait_times(self, db: Session, start_date: datetime, end_date: datetime) -> Dict:
        """Get wait times by department"""
        
        appointments = db.query(Appointment).filter(
            Appointment.appointment_date >= start_date,
            Appointment.appointment_date <= end_date,
            Appointment.status == "completed"
        ).all()
        
        dept_wait_times = defaultdict(list)
        
        for apt in appointments:
            wait_time = (apt.appointment_date - apt.created_at).total_seconds() / 60 / 60
            dept_wait_times[apt.department].append(wait_time)
        
        result = {}
        for dept, times in dept_wait_times.items():
            result[dept] = {
                "average_wait_hours": round(sum(times) / len(times), 1),
                "appointment_count": len(times)
            }
        
        return result
    
    def get_performance_metrics(self, db: Session) -> Dict:
        """Get comprehensive performance metrics"""
        
        avg_response = self.get_average_response_time(db)
        wait_times = self.get_appointment_wait_times(db)
        trend = self.get_response_time_trend(db, 7)
        
        return {
            "emergency_response": avg_response,
            "appointment_wait_times": wait_times,
            "weekly_trend": trend[-7:] if len(trend) >= 7 else trend,
            "overall_score": self._calculate_overall_score(avg_response, wait_times)
        }
    
    def _calculate_overall_score(self, avg_response: Dict, wait_times: Dict) -> Dict:
        """Calculate overall performance score"""
        
        emergency_score = max(0, 10 - (avg_response.get("average_response_minutes", 10) / 2))
        wait_score = max(0, 10 - (wait_times.get("average_wait_hours", 24) / 4))
        
        overall = (emergency_score + wait_score) / 2
        
        return {
            "emergency_score": round(emergency_score, 1),
            "wait_time_score": round(wait_score, 1),
            "overall_score": round(overall, 1),
            "grade": "A" if overall >= 8 else "B" if overall >= 6 else "C" if overall >= 4 else "D" if overall >= 2 else "F"
        }

emergency_response_service = EmergencyResponseService()