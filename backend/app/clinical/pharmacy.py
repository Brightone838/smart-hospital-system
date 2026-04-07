from datetime import datetime, timedelta
from typing import List, Dict, Optional
from sqlalchemy.orm import Session
from app.models import Patient, User, AuditLog

class PharmacyService:
    """Complete pharmacy management service"""
    
    def __init__(self):
        self.inventory = []
        self.prescriptions = []
        self.dispensing_records = []
        self.inventory_counter = 1
        self.prescription_counter = 1
        
        # Initialize with sample medications
        self._init_sample_inventory()
    
    def _init_sample_inventory(self):
        """Initialize sample medication inventory"""
        sample_medications = [
            {"name": "Paracetamol 500mg", "stock": 500, "unit_price": 5.00, "reorder_level": 100, "expiry_date": (datetime.now() + timedelta(days=365)).isoformat()},
            {"name": "Amoxicillin 250mg", "stock": 300, "unit_price": 8.00, "reorder_level": 80, "expiry_date": (datetime.now() + timedelta(days=300)).isoformat()},
            {"name": "Ibuprofen 200mg", "stock": 400, "unit_price": 6.00, "reorder_level": 100, "expiry_date": (datetime.now() + timedelta(days=400)).isoformat()},
            {"name": "Metformin 500mg", "stock": 200, "unit_price": 10.00, "reorder_level": 50, "expiry_date": (datetime.now() + timedelta(days=350)).isoformat()},
            {"name": "Lisinopril 10mg", "stock": 150, "unit_price": 12.00, "reorder_level": 40, "expiry_date": (datetime.now() + timedelta(days=320)).isoformat()},
            {"name": "Omeprazole 20mg", "stock": 250, "unit_price": 7.00, "reorder_level": 60, "expiry_date": (datetime.now() + timedelta(days=380)).isoformat()},
            {"name": "Azithromycin 500mg", "stock": 180, "unit_price": 15.00, "reorder_level": 50, "expiry_date": (datetime.now() + timedelta(days=280)).isoformat()},
            {"name": "Cetirizine 10mg", "stock": 350, "unit_price": 4.00, "reorder_level": 80, "expiry_date": (datetime.now() + timedelta(days=420)).isoformat()},
            {"name": "Vitamin C 500mg", "stock": 600, "unit_price": 3.00, "reorder_level": 150, "expiry_date": (datetime.now() + timedelta(days=500)).isoformat()},
            {"name": "Calcium 500mg", "stock": 250, "unit_price": 8.00, "reorder_level": 70, "expiry_date": (datetime.now() + timedelta(days=450)).isoformat()}
        ]
        
        for med in sample_medications:
            self.inventory.append({
                "id": self.inventory_counter,
                **med,
                "batch_number": f"BATCH-{self.inventory_counter:04d}",
                "created_at": datetime.now().isoformat()
            })
            self.inventory_counter += 1
    
    def add_medication(self, name: str, stock: int, unit_price: float,
                      batch_number: str, expiry_date: str,
                      reorder_level: int = 50) -> Dict:
        """Add new medication to inventory"""
        
        medication = {
            "id": self.inventory_counter,
            "name": name,
            "stock": stock,
            "unit_price": unit_price,
            "batch_number": batch_number,
            "expiry_date": expiry_date,
            "reorder_level": reorder_level,
            "created_at": datetime.now().isoformat()
        }
        
        self.inventory.append(medication)
        self.inventory_counter += 1
        
        return medication
    
    def update_stock(self, medication_id: int, quantity: int, operation: str = "deduct") -> Dict:
        """Update medication stock (add or deduct)"""
        
        medication = next((m for m in self.inventory if m["id"] == medication_id), None)
        if not medication:
            return {"error": "Medication not found"}
        
        if operation == "deduct":
            if medication["stock"] < quantity:
                return {"error": "Insufficient stock"}
            medication["stock"] -= quantity
        else:
            medication["stock"] += quantity
        
        return medication
    
    def create_prescription(self, patient_id: int, medication_name: str,
                           dosage: str, frequency: str, duration_days: int,
                           quantity: int, prescribed_by: int,
                           instructions: str = None) -> Dict:
        """Create a new prescription"""
        
        # Check stock availability
        medication = next((m for m in self.inventory if m["name"].lower() == medication_name.lower()), None)
        stock_available = medication["stock"] if medication else 0
        
        prescription = {
            "prescription_id": self.prescription_counter,
            "patient_id": patient_id,
            "medication_name": medication_name,
            "dosage": dosage,
            "frequency": frequency,
            "duration_days": duration_days,
            "quantity": quantity,
            "status": "pending",
            "stock_available": stock_available,
            "instructions": instructions,
            "prescribed_by": prescribed_by,
            "prescribed_date": datetime.now().isoformat(),
            "dispensed_date": None,
            "dispensed_by": None
        }
        
        self.prescriptions.append(prescription)
        self.prescription_counter += 1
        
        return prescription
    
    def dispense_prescription(self, prescription_id: int, dispensed_by: int) -> Dict:
        """Dispense a prescription"""
        
        prescription = next((p for p in self.prescriptions if p["prescription_id"] == prescription_id), None)
        if not prescription:
            return {"error": "Prescription not found"}
        
        if prescription["status"] == "dispensed":
            return {"error": "Prescription already dispensed"}
        
        # Update stock
        medication = next((m for m in self.inventory if m["name"].lower() == prescription["medication_name"].lower()), None)
        if medication:
            if medication["stock"] < prescription["quantity"]:
                return {"error": f"Insufficient stock. Only {medication['stock']} units available"}
            medication["stock"] -= prescription["quantity"]
        
        prescription["status"] = "dispensed"
        prescription["dispensed_date"] = datetime.now().isoformat()
        prescription["dispensed_by"] = dispensed_by
        
        # Record dispensing
        self.dispensing_records.append({
            "id": len(self.dispensing_records) + 1,
            "prescription_id": prescription_id,
            "medication_name": prescription["medication_name"],
            "quantity": prescription["quantity"],
            "dispensed_by": dispensed_by,
            "dispensed_date": datetime.now().isoformat()
        })
        
        return prescription
    
    def get_inventory(self) -> List[Dict]:
        """Get current inventory"""
        return self.inventory
    
    def get_low_stock_alerts(self) -> List[Dict]:
        """Get medications below reorder level"""
        alerts = []
        for med in self.inventory:
            if med["stock"] <= med.get("reorder_level", 50):
                alerts.append({
                    "medication_name": med["name"],
                    "current_stock": med["stock"],
                    "reorder_level": med.get("reorder_level", 50),
                    "action": "Order immediately" if med["stock"] <= med.get("reorder_level", 50) / 2 else "Reorder soon"
                })
        return alerts
    
    def get_expiring_medications(self, days: int = 30) -> List[Dict]:
        """Get medications expiring within specified days"""
        expiring = []
        today = datetime.now()
        for med in self.inventory:
            expiry = datetime.fromisoformat(med["expiry_date"])
            days_until_expiry = (expiry - today).days
            if 0 <= days_until_expiry <= days:
                expiring.append({
                    "medication_name": med["name"],
                    "batch_number": med["batch_number"],
                    "expiry_date": med["expiry_date"],
                    "days_until_expiry": days_until_expiry,
                    "stock": med["stock"]
                })
        return expiring

pharmacy_service = PharmacyService()