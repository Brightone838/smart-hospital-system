from datetime import datetime, timedelta
from typing import List, Dict, Optional
from sqlalchemy.orm import Session
from app.models import Patient, User, AuditLog

class BillingService:
    """Complete billing and invoicing service"""
    
    def __init__(self):
        self.invoices = []
        self.payments = []
        self.invoice_counter = 1
        self.payment_counter = 1
        
        # Service price catalog
        self.service_prices = {
            "Consultation": 1000,
            "Follow-up Consultation": 500,
            "Emergency Consultation": 2000,
            "ANC Visit": 800,
            "Vaccination": 300,
            "Lab Test - CBC": 500,
            "Lab Test - Malaria": 300,
            "Lab Test - Blood Sugar": 200,
            "X-Ray": 1500,
            "Ultrasound": 3000,
            "CT Scan": 8000,
            "MRI": 15000,
            "Pharmacy - Standard": 0,
            "Admission - Per Day": 5000,
            "Surgery - Minor": 20000,
            "Surgery - Major": 50000,
            "Delivery - Normal": 15000,
            "Delivery - C-Section": 35000
        }
    
    def create_invoice(self, patient_id: int, items: List[Dict],
                      created_by: int, insurance_cover: float = 0,
                      notes: str = None) -> Dict:
        """Create a new invoice"""
        
        subtotal = sum(item.get("amount", 0) for item in items)
        total = subtotal - insurance_cover
        
        invoice = {
            "invoice_id": self.invoice_counter,
            "invoice_number": f"INV-{datetime.now().strftime('%Y%m%d')}-{self.invoice_counter:04d}",
            "patient_id": patient_id,
            "items": items,
            "subtotal": subtotal,
            "insurance_cover": insurance_cover,
            "total_amount": total,
            "status": "pending",
            "created_by": created_by,
            "created_date": datetime.now().isoformat(),
            "due_date": (datetime.now() + timedelta(days=30)).isoformat(),
            "paid_date": None,
            "payment_method": None,
            "notes": notes
        }
        
        self.invoices.append(invoice)
        self.invoice_counter += 1
        
        return invoice
    
    def add_payment(self, invoice_id: int, amount: float, 
                   payment_method: str, received_by: int,
                   reference: str = None) -> Dict:
        """Record a payment for an invoice"""
        
        invoice = next((i for i in self.invoices if i["invoice_id"] == invoice_id), None)
        if not invoice:
            return {"error": "Invoice not found"}
        
        payment = {
            "payment_id": self.payment_counter,
            "invoice_id": invoice_id,
            "amount": amount,
            "payment_method": payment_method,
            "received_by": received_by,
            "reference": reference,
            "payment_date": datetime.now().isoformat()
        }
        
        self.payments.append(payment)
        self.payment_counter += 1
        
        # Update invoice status
        total_paid = sum(p["amount"] for p in self.payments if p["invoice_id"] == invoice_id)
        
        if total_paid >= invoice["total_amount"]:
            invoice["status"] = "paid"
            invoice["paid_date"] = datetime.now().isoformat()
            invoice["payment_method"] = payment_method
        elif total_paid > 0:
            invoice["status"] = "partial"
        
        return payment
    
    def get_invoice(self, invoice_id: int) -> Optional[Dict]:
        """Get invoice by ID"""
        return next((i for i in self.invoices if i["invoice_id"] == invoice_id), None)
    
    def get_patient_invoices(self, patient_id: int) -> List[Dict]:
        """Get all invoices for a patient"""
        return [i for i in self.invoices if i["patient_id"] == patient_id]
    
    def get_outstanding_balance(self, patient_id: int) -> float:
        """Get outstanding balance for a patient"""
        invoices = self.get_patient_invoices(patient_id)
        total_due = sum(i["total_amount"] for i in invoices if i["status"] in ["pending", "partial"])
        total_paid = sum(p["amount"] for p in self.payments 
                        for i in invoices 
                        if i["invoice_id"] == p["invoice_id"])
        return total_due - total_paid
    
    def calculate_service_price(self, service_name: str, quantity: int = 1) -> float:
        """Calculate price for a service"""
        base_price = self.service_prices.get(service_name, 0)
        return base_price * quantity
    
    def generate_billing_summary(self, patient_id: int) -> Dict:
        """Generate billing summary for a patient"""
        
        invoices = self.get_patient_invoices(patient_id)
        
        summary = {
            "patient_id": patient_id,
            "total_invoices": len(invoices),
            "total_amount": sum(i["total_amount"] for i in invoices),
            "total_paid": sum(p["amount"] for p in self.payments 
                             for i in invoices 
                             if i["invoice_id"] == p["invoice_id"]),
            "outstanding_balance": self.get_outstanding_balance(patient_id),
            "invoices": invoices
        }
        
        return summary

billing_service = BillingService()