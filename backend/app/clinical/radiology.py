from datetime import datetime
from typing import List, Dict, Optional

class RadiologyService:
    """Radiology and imaging service"""
    
    def __init__(self):
        self.orders = []
        self.order_counter = 1
        
        self.imaging_types = {
            "X-Ray": {"price": 1500, "preparation": "None", "turnaround_hours": 4},
            "Ultrasound": {"price": 3000, "preparation": "Full bladder", "turnaround_hours": 4},
            "CT Scan": {"price": 8000, "preparation": "Fasting 4 hours", "turnaround_hours": 8},
            "MRI": {"price": 15000, "preparation": "Remove metal objects", "turnaround_hours": 12},
            "Mammogram": {"price": 2500, "preparation": "No deodorant", "turnaround_hours": 4},
            "DEXA Scan": {"price": 3500, "preparation": "None", "turnaround_hours": 4},
            "Fluoroscopy": {"price": 5000, "preparation": "Fasting", "turnaround_hours": 6},
            "PET Scan": {"price": 25000, "preparation": "Fasting 6 hours", "turnaround_hours": 24}
        }
    
    def create_order(self, patient_id: int, imaging_type: str,
                    requested_by: int, body_part: str,
                    clinical_history: str = None,
                    priority: str = "normal") -> Dict:
        """Create a radiology order"""
        
        imaging = self.imaging_types.get(imaging_type)
        if not imaging:
            return {"error": f"Imaging type '{imaging_type}' not available"}
        
        order = {
            "order_id": self.order_counter,
            "patient_id": patient_id,
            "imaging_type": imaging_type,
            "body_part": body_part,
            "clinical_history": clinical_history,
            "priority": priority,
            "status": "pending",
            "requested_by": requested_by,
            "requested_date": datetime.now().isoformat(),
            "preparation": imaging["preparation"],
            "report": None,
            "report_date": None,
            "reviewed_by": None
        }
        
        self.orders.append(order)
        self.order_counter += 1
        
        return order
    
    def add_report(self, order_id: int, report: str,
                  reviewed_by: int, findings: str = None) -> Dict:
        """Add radiology report"""
        
        order = next((o for o in self.orders if o["order_id"] == order_id), None)
        if not order:
            return {"error": "Order not found"}
        
        order["status"] = "completed"
        order["report"] = report
        order["findings"] = findings
        order["report_date"] = datetime.now().isoformat()
        order["reviewed_by"] = reviewed_by
        
        return order
    
    def get_pending_orders(self) -> List[Dict]:
        """Get pending radiology orders"""
        return [o for o in self.orders if o["status"] == "pending"]
    
    def get_patient_orders(self, patient_id: int) -> List[Dict]:
        """Get radiology orders for a patient"""
        return [o for o in self.orders if o["patient_id"] == patient_id]
    
    def get_imaging_types(self) -> Dict:
        """Get available imaging types"""
        return self.imaging_types

radiology_service = RadiologyService()