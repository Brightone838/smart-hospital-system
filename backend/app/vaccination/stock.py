from datetime import datetime, timedelta
from typing import Dict, List, Optional
from sqlalchemy.orm import Session

class VaccineStockService:
    """Vaccine inventory management service"""
    
    def __init__(self):
        self.vaccine_stock = []
        self.stock_counter = 1
        self._init_sample_stock()
    
    def _init_sample_stock(self):
        """Initialize sample vaccine stock"""
        sample_stock = [
            {"vaccine_name": "BCG", "quantity": 500, "batch_number": "BCG-2024-001", "expiry_date": (datetime.now() + timedelta(days=365)).isoformat(), "unit_cost": 50, "reorder_level": 100},
            {"vaccine_name": "Polio 0 (OPV)", "quantity": 1000, "batch_number": "POL-2024-001", "expiry_date": (datetime.now() + timedelta(days=300)).isoformat(), "unit_cost": 30, "reorder_level": 100},
            {"vaccine_name": "Hepatitis B (Birth dose)", "quantity": 800, "batch_number": "HEP-2024-001", "expiry_date": (datetime.now() + timedelta(days=400)).isoformat(), "unit_cost": 45, "reorder_level": 100},
            {"vaccine_name": "DPT-HepB-Hib 1", "quantity": 600, "batch_number": "DPT-2024-001", "expiry_date": (datetime.now() + timedelta(days=350)).isoformat(), "unit_cost": 80, "reorder_level": 100},
            {"vaccine_name": "Pneumococcal 1 (PCV10)", "quantity": 400, "batch_number": "PCV-2024-001", "expiry_date": (datetime.now() + timedelta(days=320)).isoformat(), "unit_cost": 120, "reorder_level": 100},
            {"vaccine_name": "Rotavirus 1", "quantity": 450, "batch_number": "ROT-2024-001", "expiry_date": (datetime.now() + timedelta(days=280)).isoformat(), "unit_cost": 90, "reorder_level": 100},
            {"vaccine_name": "Measles-Rubella 1", "quantity": 700, "batch_number": "MR-2024-001", "expiry_date": (datetime.now() + timedelta(days=380)).isoformat(), "unit_cost": 60, "reorder_level": 100},
            {"vaccine_name": "Yellow Fever", "quantity": 300, "batch_number": "YF-2024-001", "expiry_date": (datetime.now() + timedelta(days=250)).isoformat(), "unit_cost": 100, "reorder_level": 100},
            {"vaccine_name": "Typhoid", "quantity": 350, "batch_number": "TYPH-2024-001", "expiry_date": (datetime.now() + timedelta(days=420)).isoformat(), "unit_cost": 70, "reorder_level": 100},
            {"vaccine_name": "HPV (Girls)", "quantity": 200, "batch_number": "HPV-2024-001", "expiry_date": (datetime.now() + timedelta(days=500)).isoformat(), "unit_cost": 150, "reorder_level": 100}
        ]
        
        for stock in sample_stock:
            stock["id"] = self.stock_counter
            stock["created_at"] = datetime.now().isoformat()
            self.vaccine_stock.append(stock)
            self.stock_counter += 1
    
    def add_stock(self, vaccine_name: str, quantity: int, batch_number: str,
                 expiry_date: str, unit_cost: float, reorder_level: int = 100) -> Dict:
        """Add new vaccine stock"""
        
        stock = {
            "id": self.stock_counter,
            "vaccine_name": vaccine_name,
            "quantity": quantity,
            "batch_number": batch_number,
            "expiry_date": expiry_date,
            "unit_cost": unit_cost,
            "reorder_level": reorder_level,
            "created_at": datetime.now().isoformat()
        }
        
        self.vaccine_stock.append(stock)
        self.stock_counter += 1
        
        return stock
    
    def deduct_stock(self, vaccine_name: str, quantity: int) -> Dict:
        """Deduct vaccine stock when administered"""
        
        available_stock = [s for s in self.vaccine_stock if s["vaccine_name"] == vaccine_name and s["quantity"] > 0]
        available_stock.sort(key=lambda x: x["expiry_date"])
        
        if not available_stock:
            return {"error": f"No stock available for {vaccine_name}"}
        
        remaining_quantity = quantity
        deductions = []
        
        for stock in available_stock:
            if remaining_quantity <= 0:
                break
            
            deduct_amount = min(stock["quantity"], remaining_quantity)
            stock["quantity"] -= deduct_amount
            remaining_quantity -= deduct_amount
            
            deductions.append({
                "batch_number": stock["batch_number"],
                "deducted": deduct_amount,
                "remaining": stock["quantity"]
            })
        
        if remaining_quantity > 0:
            return {"error": f"Insufficient stock. Short by {remaining_quantity} doses"}
        
        return {
            "success": True,
            "vaccine_name": vaccine_name,
            "total_deducted": quantity,
            "deductions": deductions
        }
    
    def get_low_stock_alerts(self) -> List[Dict]:
        """Get vaccines below reorder level"""
        
        alerts = []
        for stock in self.vaccine_stock:
            if stock["quantity"] <= stock["reorder_level"]:
                alerts.append({
                    "vaccine_name": stock["vaccine_name"],
                    "batch_number": stock["batch_number"],
                    "current_stock": stock["quantity"],
                    "reorder_level": stock["reorder_level"],
                    "action": "URGENT - Order immediately" if stock["quantity"] <= stock["reorder_level"] / 2 else "Order soon",
                    "days_of_stock": self._estimate_days_of_stock(stock["quantity"])
                })
        
        return alerts
    
    def get_expiring_stock(self, days: int = 90) -> List[Dict]:
        """Get vaccines expiring within specified days"""
        
        expiring = []
        today = datetime.now()
        
        for stock in self.vaccine_stock:
            expiry = datetime.fromisoformat(stock["expiry_date"])
            days_until_expiry = (expiry - today).days
            
            if 0 <= days_until_expiry <= days:
                expiring.append({
                    "vaccine_name": stock["vaccine_name"],
                    "batch_number": stock["batch_number"],
                    "quantity": stock["quantity"],
                    "expiry_date": stock["expiry_date"],
                    "days_until_expiry": days_until_expiry,
                    "recommendation": "Use immediately" if days_until_expiry <= 30 else "Plan usage"
                })
        
        return expiring
    
    def _estimate_days_of_stock(self, quantity: int) -> int:
        """Estimate days of stock based on average usage (simplified)"""
        avg_daily_usage = 10
        return quantity // avg_daily_usage if avg_daily_usage > 0 else 0
    
    def get_inventory_summary(self) -> Dict:
        """Get inventory summary"""
        
        total_stock = sum(s["quantity"] for s in self.vaccine_stock)
        total_value = sum(s["quantity"] * s["unit_cost"] for s in self.vaccine_stock)
        
        return {
            "total_vaccines": len(set(s["vaccine_name"] for s in self.vaccine_stock)),
            "total_doses": total_stock,
            "total_value_kes": total_value,
            "low_stock_count": len(self.get_low_stock_alerts()),
            "expiring_soon_count": len(self.get_expiring_stock(30))
        }

# Create singleton instance
vaccine_stock_service = VaccineStockService()