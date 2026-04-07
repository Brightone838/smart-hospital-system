from datetime import datetime
from typing import List, Dict, Optional

class VitalSignsService:
    """Vital signs recording and monitoring service"""
    
    def __init__(self):
        self.vital_records = []
        self.record_counter = 1
    
    def record_vitals(self, patient_id: int, recorded_by: int,
                     temperature: float = None,
                     heart_rate: int = None,
                     respiratory_rate: int = None,
                     blood_pressure_systolic: int = None,
                     blood_pressure_diastolic: int = None,
                     oxygen_saturation: int = None,
                     weight: float = None,
                     height: float = None,
                     pain_level: int = None,
                     notes: str = None) -> Dict:
        """Record patient vital signs"""
        
        # Calculate BMI if weight and height provided
        bmi = None
        if weight and height and height > 0:
            bmi = weight / ((height / 100) ** 2)
        
        # Check for abnormal readings
        alerts = self._check_abnormal_vitals(
            temperature, heart_rate, respiratory_rate,
            blood_pressure_systolic, blood_pressure_diastolic,
            oxygen_saturation
        )
        
        record = {
            "record_id": self.record_counter,
            "patient_id": patient_id,
            "recorded_by": recorded_by,
            "recorded_date": datetime.now().isoformat(),
            "temperature": temperature,
            "heart_rate": heart_rate,
            "respiratory_rate": respiratory_rate,
            "blood_pressure_systolic": blood_pressure_systolic,
            "blood_pressure_diastolic": blood_pressure_diastolic,
            "oxygen_saturation": oxygen_saturation,
            "weight": weight,
            "height": height,
            "bmi": round(bmi, 1) if bmi else None,
            "pain_level": pain_level,
            "notes": notes,
            "alerts": alerts
        }
        
        self.vital_records.append(record)
        self.record_counter += 1
        
        return record
    
    def _check_abnormal_vitals(self, temp, hr, rr, bp_sys, bp_dia, o2) -> List[str]:
        """Check for abnormal vital signs"""
        
        alerts = []
        
        # Temperature alerts (normal: 36.1-37.2°C)
        if temp:
            if temp >= 38.5:
                alerts.append(f"High fever: {temp}°C")
            elif temp <= 35.0:
                alerts.append(f"Low temperature: {temp}°C")
        
        # Heart rate alerts (normal: 60-100 bpm)
        if hr:
            if hr > 120:
                alerts.append(f"Tachycardia: {hr} bpm")
            elif hr < 50:
                alerts.append(f"Bradycardia: {hr} bpm")
        
        # Respiratory rate alerts (normal: 12-20)
        if rr:
            if rr > 24:
                alerts.append(f"Tachypnea: {rr} breaths/min")
            elif rr < 10:
                alerts.append(f"Bradypnea: {rr} breaths/min")
        
        # Blood pressure alerts (normal: <120/80)
        if bp_sys and bp_dia:
            if bp_sys >= 140 or bp_dia >= 90:
                alerts.append(f"High blood pressure: {bp_sys}/{bp_dia}")
            elif bp_sys <= 90 or bp_dia <= 60:
                alerts.append(f"Low blood pressure: {bp_sys}/{bp_dia}")
        
        # Oxygen saturation alerts (normal: 95-100%)
        if o2:
            if o2 < 94:
                alerts.append(f"Low oxygen saturation: {o2}%")
        
        return alerts
    
    def get_patient_vitals(self, patient_id: int, limit: int = 10) -> List[Dict]:
        """Get vital signs history for a patient"""
        records = [r for r in self.vital_records if r["patient_id"] == patient_id]
        return sorted(records, key=lambda x: x["recorded_date"], reverse=True)[:limit]
    
    def get_latest_vitals(self, patient_id: int) -> Optional[Dict]:
        """Get most recent vital signs for a patient"""
        records = self.get_patient_vitals(patient_id, 1)
        return records[0] if records else None
    
    def get_trends(self, patient_id: int) -> Dict:
        """Get vital signs trends for a patient"""
        
        records = self.get_patient_vitals(patient_id, 30)
        
        if not records:
            return {"message": "No vital signs records found"}
        
        # Calculate averages
        temps = [r["temperature"] for r in records if r["temperature"]]
        hrs = [r["heart_rate"] for r in records if r["heart_rate"]]
        sys = [r["blood_pressure_systolic"] for r in records if r["blood_pressure_systolic"]]
        dia = [r["blood_pressure_diastolic"] for r in records if r["blood_pressure_diastolic"]]
        
        return {
            "temperature_avg": round(sum(temps) / len(temps), 1) if temps else None,
            "heart_rate_avg": round(sum(hrs) / len(hrs)) if hrs else None,
            "blood_pressure_avg": f"{round(sum(sys) / len(sys))}/{round(sum(dia) / len(dia))}" if sys and dia else None,
            "total_records": len(records),
            "latest_record": records[0] if records else None
        }

vital_signs_service = VitalSignsService()