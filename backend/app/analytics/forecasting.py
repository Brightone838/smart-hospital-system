from datetime import datetime, timedelta
from typing import Dict, List, Optional
from sqlalchemy.orm import Session
from app.models import Patient, Appointment, Queue
import numpy as np
from collections import defaultdict

class ForecastingService:
    """Predictive analytics for patient volume forecasting"""
    
    def __init__(self):
        self.forecast_models = {}
    
    def forecast_patient_volume(self, db: Session, days: int = 30) -> Dict:
        """Forecast patient volume for next X days"""
        
        # Get historical data (last 90 days)
        end_date = datetime.now()
        start_date = end_date - timedelta(days=90)
        
        daily_counts = defaultdict(int)
        
        patients = db.query(Patient).filter(
            Patient.created_at >= start_date,
            Patient.created_at <= end_date
        ).all()
        
        for patient in patients:
            date_key = patient.created_at.strftime("%Y-%m-%d")
            daily_counts[date_key] += 1
        
        # Calculate moving average
        historical = list(daily_counts.values())
        if len(historical) < 7:
            return {"error": "Insufficient data for forecasting"}
        
        # Simple moving average forecast
        window_size = 7
        moving_avg = sum(historical[-window_size:]) / window_size
        
        # Add seasonal factor (day of week)
        weekday_factors = self._calculate_weekday_factors(daily_counts)
        
        forecast = []
        for i in range(days):
            forecast_date = end_date + timedelta(days=i)
            weekday = forecast_date.weekday()
            factor = weekday_factors.get(weekday, 1.0)
            
            predicted = moving_avg * factor
            forecast.append({
                "date": forecast_date.isoformat(),
                "predicted_patients": round(predicted),
                "lower_bound": round(predicted * 0.8),
                "upper_bound": round(predicted * 1.2),
                "confidence": 0.85
            })
        
        return {
            "forecast_days": days,
            "forecast": forecast,
            "average_daily": round(moving_avg),
            "trend": "increasing" if historical[-7] < historical[-1] else "decreasing" if historical[-7] > historical[-1] else "stable",
            "peak_day_forecast": max(forecast, key=lambda x: x["predicted_patients"])
        }
    
    def _calculate_weekday_factors(self, daily_counts: Dict) -> Dict:
        """Calculate factors for each day of week"""
        
        weekday_totals = defaultdict(float)
        weekday_counts = defaultdict(int)
        
        for date_str, count in daily_counts.items():
            date_obj = datetime.strptime(date_str, "%Y-%m-%d")
            weekday = date_obj.weekday()
            weekday_totals[weekday] += count
            weekday_counts[weekday] += 1
        
        factors = {}
        for weekday in range(7):
            if weekday_counts[weekday] > 0:
                avg = weekday_totals[weekday] / weekday_counts[weekday]
                factors[weekday] = avg / (sum(weekday_totals.values()) / sum(weekday_counts.values()))
            else:
                factors[weekday] = 1.0
        
        return factors
    
    def forecast_appointment_demand(self, db: Session, weeks: int = 4) -> Dict:
        """Forecast appointment demand by department"""
        
        end_date = datetime.now()
        start_date = end_date - timedelta(days=90)
        
        appointments = db.query(Appointment).filter(
            Appointment.created_at >= start_date,
            Appointment.created_at <= end_date
        ).all()
        
        department_demand = defaultdict(int)
        for apt in appointments:
            department_demand[apt.department] += 1
        
        total = sum(department_demand.values())
        
        forecast = {}
        for dept, count in department_demand.items():
            forecast[dept] = {
                "historical_count": count,
                "percentage": round(count / total * 100, 1) if total > 0 else 0,
                "predicted_weekly": round(count / 12),  # 12 weeks average
                "recommended_staff": max(1, round(count / 100))  # 1 staff per 100 appointments
            }
        
        return {
            "forecast_weeks": weeks,
            "department_demand": forecast,
            "total_historical": total,
            "peak_department": max(forecast.items(), key=lambda x: x[1]["historical_count"])[0] if forecast else None
        }
    
    def forecast_peak_hours(self, db: Session) -> Dict:
        """Forecast peak hours for queue management"""
        
        end_date = datetime.now()
        start_date = end_date - timedelta(days=30)
        
        queue_entries = db.query(Queue).filter(
            Queue.check_in_time >= start_date,
            Queue.check_in_time <= end_date
        ).all()
        
        hour_counts = defaultdict(int)
        for entry in queue_entries:
            hour = entry.check_in_time.hour
            hour_counts[hour] += 1
        
        peak_hours = sorted(hour_counts.items(), key=lambda x: x[1], reverse=True)[:5]
        
        return {
            "peak_hours": [{"hour": h, "expected_patients": c // 30} for h, c in peak_hours],
            "recommended_staff_schedule": [
                {"hour": h, "staff_needed": max(1, (c // 30) // 10)} for h, c in peak_hours
            ],
            "busiest_day": self._find_busiest_day(db),
            "slowest_day": self._find_slowest_day(db)
        }
    
    def _find_busiest_day(self, db: Session) -> str:
        """Find busiest day of week"""
        
        end_date = datetime.now()
        start_date = end_date - timedelta(days=30)
        
        queue_entries = db.query(Queue).filter(
            Queue.check_in_time >= start_date,
            Queue.check_in_time <= end_date
        ).all()
        
        day_counts = defaultdict(int)
        for entry in queue_entries:
            day = entry.check_in_time.strftime("%A")
            day_counts[day] += 1
        
        if day_counts:
            return max(day_counts, key=day_counts.get)
        return "Monday"
    
    def _find_slowest_day(self, db: Session) -> str:
        """Find slowest day of week"""
        
        end_date = datetime.now()
        start_date = end_date - timedelta(days=30)
        
        queue_entries = db.query(Queue).filter(
            Queue.check_in_time >= start_date,
            Queue.check_in_time <= end_date
        ).all()
        
        day_counts = defaultdict(int)
        for entry in queue_entries:
            day = entry.check_in_time.strftime("%A")
            day_counts[day] += 1
        
        if day_counts:
            return min(day_counts, key=day_counts.get)
        return "Sunday"

forecasting_service = ForecastingService()