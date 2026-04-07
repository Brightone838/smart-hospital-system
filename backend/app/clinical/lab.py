from datetime import datetime
from typing import List, Dict, Optional
from sqlalchemy.orm import Session
from app.models import Patient, User, AuditLog

class LabService:
    """Complete laboratory management service"""
    
    def __init__(self):
        self.lab_orders = []
        self.test_catalog = {
            "CBC": {"name": "Complete Blood Count", "price": 500, "turnaround_hours": 4},
            "Malaria": {"name": "Malaria Test", "price": 300, "turnaround_hours": 2},
            "Blood Sugar": {"name": "Blood Sugar Test", "price": 200, "turnaround_hours": 1},
            "Lipid Profile": {"name": "Lipid Profile", "price": 800, "turnaround_hours": 6},
            "Liver Function": {"name": "Liver Function Test", "price": 1000, "turnaround_hours": 6},
            "Kidney Function": {"name": "Kidney Function Test", "price": 1000, "turnaround_hours": 6},
            "Thyroid": {"name": "Thyroid Test", "price": 1200, "turnaround_hours": 8},
            "Urinalysis": {"name": "Urinalysis", "price": 250, "turnaround_hours": 2},
            "X-Ray": {"name": "X-Ray", "price": 1500, "turnaround_hours": 4},
            "Ultrasound": {"name": "Ultrasound", "price": 3000, "turnaround_hours": 4},
            "CT Scan": {"name": "CT Scan", "price": 8000, "turnaround_hours": 8},
            "MRI": {"name": "MRI", "price": 15000, "turnaround_hours": 12},
            "COVID-19": {"name": "COVID-19 PCR", "price": 2500, "turnaround_hours": 24},
            "HIV Test": {"name": "HIV Test", "price": 500, "turnaround_hours": 2},
            "Pregnancy Test": {"name": "Pregnancy Test", "price": 200, "turnaround_hours": 1}
        }
        self.order_counter = 1
    
    def create_order(self, patient_id: int, test_name: str, 
                    requested_by: int, notes: str = None,
                    priority: str = "normal", db: Session = None) -> Dict:
        """Create a new lab order"""
        
        test = self.test_catalog.get(test_name)
        if not test:
            return {"error": f"Test '{test_name}' not found in catalog"}
        
        order = {
            "order_id": self.order_counter,
            "patient_id": patient_id,
            "test_name": test_name,
            "test_details": test,
            "status": "pending",
            "priority": priority,
            "requested_by": requested_by,
            "requested_date": datetime.now().isoformat(),
            "notes": notes,
            "result": None,
            "result_date": None,
            "reviewed_by": None,
            "cancelled": False
        }
        
        self.lab_orders.append(order)
        self.order_counter += 1
        
        # Log action
        if db:
            audit = AuditLog(
                user_id=requested_by,
                action="LAB_ORDER_CREATED",
                resource="lab",
                resource_id=str(order["order_id"])
            )
            db.add(audit)
            db.commit()
        
        return order
    
    def add_results(self, order_id: int, result: str, 
                   reviewed_by: int, normal_range: str = None,
                   interpretation: str = None, db: Session = None) -> Dict:
        """Add results to a lab order"""
        
        order = next((o for o in self.lab_orders if o["order_id"] == order_id), None)
        if not order:
            return {"error": "Order not found"}
        
        if order["status"] == "completed":
            return {"error": "Results already added for this order"}
        
        order["status"] = "completed"
        order["result"] = result
        order["normal_range"] = normal_range
        order["interpretation"] = interpretation
        order["result_date"] = datetime.now().isoformat()
        order["reviewed_by"] = reviewed_by
        
        # Log action
        if db:
            audit = AuditLog(
                user_id=reviewed_by,
                action="LAB_RESULTS_ADDED",
                resource="lab",
                resource_id=str(order_id)
            )
            db.add(audit)
            db.commit()
        
        return order
    
    def get_pending_orders(self) -> List[Dict]:
        """Get all pending lab orders"""
        return [o for o in self.lab_orders if o["status"] == "pending" and not o["cancelled"]]
    
    def get_patient_orders(self, patient_id: int) -> List[Dict]:
        """Get all lab orders for a patient"""
        return [o for o in self.lab_orders if o["patient_id"] == patient_id and not o["cancelled"]]
    
    def cancel_order(self, order_id: int, cancelled_by: int, reason: str) -> Dict:
        """Cancel a lab order"""
        
        order = next((o for o in self.lab_orders if o["order_id"] == order_id), None)
        if not order:
            return {"error": "Order not found"}
        
        order["cancelled"] = True
        order["cancelled_by"] = cancelled_by
        order["cancelled_reason"] = reason
        order["cancelled_date"] = datetime.now().isoformat()
        
        return order
    
    def get_test_catalog(self) -> Dict:
        """Get available test catalog"""
        return self.test_catalog
    
    def get_statistics(self) -> Dict:
        """Get lab statistics"""
        
        total_orders = len(self.lab_orders)
        completed = len([o for o in self.lab_orders if o["status"] == "completed"])
        pending = len([o for o in self.lab_orders if o["status"] == "pending"])
        
        return {
            "total_orders": total_orders,
            "completed": completed,
            "pending": pending,
            "completion_rate": (completed / total_orders * 100) if total_orders > 0 else 0
        }

lab_service = LabService()