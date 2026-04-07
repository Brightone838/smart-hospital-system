from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel

from app.database import get_db
from app.models import User, Patient, AuditLog
from app.security.auth import get_current_user, get_current_doctor, get_current_lab_tech, get_current_pharmacist, get_current_admin

router = APIRouter(prefix="/clinical", tags=["Clinical"])

# ==================== SCHEMAS ====================

class LabOrderCreate(BaseModel):
    patient_id: int
    test_name: str
    test_category: str
    priority: str = "normal"
    notes: Optional[str] = None
    requested_by: int

class LabOrderResponse(BaseModel):
    id: int
    patient_id: int
    patient_name: Optional[str] = None
    test_name: str
    test_category: str
    status: str
    priority: str
    requested_date: datetime
    result: Optional[str] = None
    result_date: Optional[datetime] = None
    notes: Optional[str] = None
    requested_by_name: Optional[str] = None
    reviewed_by_name: Optional[str] = None

class LabResultCreate(BaseModel):
    result: str
    interpretation: Optional[str] = None
    normal_range: Optional[str] = None

class PrescriptionCreate(BaseModel):
    patient_id: int
    medication_name: str
    dosage: str
    frequency: str
    duration_days: int
    quantity: int
    instructions: Optional[str] = None
    prescribed_by: int

class PrescriptionResponse(BaseModel):
    id: int
    patient_id: int
    patient_name: Optional[str] = None
    medication_name: str
    dosage: str
    frequency: str
    duration_days: int
    quantity: int
    status: str
    prescribed_date: datetime
    dispensed_date: Optional[datetime] = None
    instructions: Optional[str] = None
    prescribed_by_name: Optional[str] = None
    dispensed_by_name: Optional[str] = None

class MedicationStockCreate(BaseModel):
    medication_name: str
    batch_number: str
    quantity: int
    unit_price: float
    expiry_date: datetime
    supplier: Optional[str] = None

class MedicationStockResponse(BaseModel):
    id: int
    medication_name: str
    batch_number: str
    quantity: int
    unit_price: float
    expiry_date: datetime
    supplier: Optional[str] = None
    status: str

class InventoryAlertResponse(BaseModel):
    medication_name: str
    current_stock: int
    reorder_level: int
    action_required: str

# ==================== ROLE FUNCTIONS (ADDED) ====================

def get_current_biller(current_user: User = Depends(get_current_user)):
    if current_user.role.value not in ["biller", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Billing access required"
        )
    return current_user

# ==================== LABORATORY ENDPOINTS ====================

# In-memory storage for lab orders (replace with database table in production)
lab_orders_db = []
prescriptions_db = []
medication_stock_db = []
order_id_counter = 1
prescription_id_counter = 1
stock_id_counter = 1

@router.post("/lab/orders", response_model=LabOrderResponse)
def create_lab_order(
    order: LabOrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_doctor)
):
    """Create a new lab order (Doctor only)"""
    global order_id_counter
    
    # Verify patient exists
    patient = db.query(Patient).filter(Patient.id == order.patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    new_order = {
        "id": order_id_counter,
        "patient_id": order.patient_id,
        "patient_name": f"{patient.first_name} {patient.last_name}",
        "test_name": order.test_name,
        "test_category": order.test_category,
        "status": "pending",
        "priority": order.priority,
        "requested_date": datetime.now(),
        "result": None,
        "result_date": None,
        "notes": order.notes,
        "requested_by": order.requested_by,
        "requested_by_name": current_user.full_name,
        "reviewed_by_name": None
    }
    lab_orders_db.append(new_order)
    
    # Log action
    audit = AuditLog(
        user_id=current_user.id,
        action="LAB_ORDER_CREATED",
        resource="lab_order",
        resource_id=str(order_id_counter)
    )
    db.add(audit)
    db.commit()
    
    result = LabOrderResponse(**new_order)
    order_id_counter += 1
    return result

@router.get("/lab/orders", response_model=List[LabOrderResponse])
def get_lab_orders(
    patient_id: Optional[int] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get lab orders with filters"""
    orders = lab_orders_db.copy()
    
    if patient_id:
        orders = [o for o in orders if o["patient_id"] == patient_id]
    if status:
        orders = [o for o in orders if o["status"] == status]
    
    return [LabOrderResponse(**o) for o in orders]

@router.get("/lab/orders/{order_id}", response_model=LabOrderResponse)
def get_lab_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get specific lab order"""
    order = next((o for o in lab_orders_db if o["id"] == order_id), None)
    if not order:
        raise HTTPException(status_code=404, detail="Lab order not found")
    return LabOrderResponse(**order)

@router.put("/lab/orders/{order_id}/results")
def add_lab_results(
    order_id: int,
    results: LabResultCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_lab_tech)
):
    """Add results to lab order (Lab Tech only)"""
    order = next((o for o in lab_orders_db if o["id"] == order_id), None)
    if not order:
        raise HTTPException(status_code=404, detail="Lab order not found")
    
    order["status"] = "completed"
    order["result"] = results.result
    order["interpretation"] = results.interpretation
    order["normal_range"] = results.normal_range
    order["result_date"] = datetime.now()
    order["reviewed_by_name"] = current_user.full_name
    
    # Log action
    audit = AuditLog(
        user_id=current_user.id,
        action="LAB_RESULTS_ADDED",
        resource="lab_order",
        resource_id=str(order_id)
    )
    db.add(audit)
    db.commit()
    
    return {"message": "Lab results added successfully", "order_id": order_id}

# ==================== PHARMACY ENDPOINTS ====================

@router.post("/pharmacy/prescriptions", response_model=PrescriptionResponse)
def create_prescription(
    prescription: PrescriptionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_doctor)
):
    """Create a new prescription (Doctor only)"""
    global prescription_id_counter
    
    # Verify patient exists
    patient = db.query(Patient).filter(Patient.id == prescription.patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Check medication stock
    stock = next((s for s in medication_stock_db if s["medication_name"] == prescription.medication_name and s["quantity"] >= prescription.quantity), None)
    
    new_prescription = {
        "id": prescription_id_counter,
        "patient_id": prescription.patient_id,
        "patient_name": f"{patient.first_name} {patient.last_name}",
        "medication_name": prescription.medication_name,
        "dosage": prescription.dosage,
        "frequency": prescription.frequency,
        "duration_days": prescription.duration_days,
        "quantity": prescription.quantity,
        "status": "pending" if not stock else "ready",
        "prescribed_date": datetime.now(),
        "dispensed_date": None,
        "instructions": prescription.instructions,
        "prescribed_by": prescription.prescribed_by,
        "prescribed_by_name": current_user.full_name,
        "dispensed_by_name": None
    }
    prescriptions_db.append(new_prescription)
    
    # Log action
    audit = AuditLog(
        user_id=current_user.id,
        action="PRESCRIPTION_CREATED",
        resource="prescription",
        resource_id=str(prescription_id_counter)
    )
    db.add(audit)
    db.commit()
    
    result = PrescriptionResponse(**new_prescription)
    prescription_id_counter += 1
    return result

@router.get("/pharmacy/prescriptions", response_model=List[PrescriptionResponse])
def get_prescriptions(
    patient_id: Optional[int] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get prescriptions with filters"""
    prescs = prescriptions_db.copy()
    
    if patient_id:
        prescs = [p for p in prescs if p["patient_id"] == patient_id]
    if status:
        prescs = [p for p in prescs if p["status"] == status]
    
    return [PrescriptionResponse(**p) for p in prescs]

@router.get("/pharmacy/prescriptions/{prescription_id}", response_model=PrescriptionResponse)
def get_prescription(
    prescription_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get specific prescription"""
    prescription = next((p for p in prescriptions_db if p["id"] == prescription_id), None)
    if not prescription:
        raise HTTPException(status_code=404, detail="Prescription not found")
    return PrescriptionResponse(**prescription)

@router.post("/pharmacy/prescriptions/{prescription_id}/dispense")
def dispense_medication(
    prescription_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_pharmacist)
):
    """Dispense medication (Pharmacist only)"""
    prescription = next((p for p in prescriptions_db if p["id"] == prescription_id), None)
    if not prescription:
        raise HTTPException(status_code=404, detail="Prescription not found")
    
    if prescription["status"] == "dispensed":
        raise HTTPException(status_code=400, detail="Prescription already dispensed")
    
    # Update stock
    stock = next((s for s in medication_stock_db if s["medication_name"] == prescription["medication_name"]), None)
    if stock:
        stock["quantity"] -= prescription["quantity"]
        if stock["quantity"] < 0:
            raise HTTPException(status_code=400, detail="Insufficient stock")
    
    prescription["status"] = "dispensed"
    prescription["dispensed_date"] = datetime.now()
    prescription["dispensed_by_name"] = current_user.full_name
    
    # Log action
    audit = AuditLog(
        user_id=current_user.id,
        action="PRESCRIPTION_DISPENSED",
        resource="prescription",
        resource_id=str(prescription_id)
    )
    db.add(audit)
    db.commit()
    
    return {"message": "Medication dispensed successfully", "prescription_id": prescription_id}

# ==================== INVENTORY ENDPOINTS ====================

@router.post("/pharmacy/inventory", response_model=MedicationStockResponse)
def add_medication_stock(
    stock: MedicationStockCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_pharmacist)
):
    """Add medication to inventory (Pharmacist only)"""
    global stock_id_counter
    
    new_stock = {
        "id": stock_id_counter,
        "medication_name": stock.medication_name,
        "batch_number": stock.batch_number,
        "quantity": stock.quantity,
        "unit_price": stock.unit_price,
        "expiry_date": stock.expiry_date,
        "supplier": stock.supplier,
        "status": "active"
    }
    medication_stock_db.append(new_stock)
    
    stock_id_counter += 1
    return MedicationStockResponse(**new_stock)

@router.get("/pharmacy/inventory", response_model=List[MedicationStockResponse])
def get_inventory(
    medication_name: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_pharmacist)
):
    """Get medication inventory (Pharmacist only)"""
    items = medication_stock_db.copy()
    
    if medication_name:
        items = [i for i in items if i["medication_name"].lower() == medication_name.lower()]
    
    return [MedicationStockResponse(**i) for i in items]

@router.get("/pharmacy/inventory/alerts", response_model=List[InventoryAlertResponse])
def get_inventory_alerts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_pharmacist)
):
    """Get low stock alerts (Pharmacist only)"""
    alerts = []
    reorder_levels = {
        "Paracetamol": 100,
        "Amoxicillin": 50,
        "Ibuprofen": 80,
        "Metformin": 60,
        "Lisinopril": 40
    }
    
    for item in medication_stock_db:
        reorder = reorder_levels.get(item["medication_name"], 50)
        if item["quantity"] <= reorder:
            alerts.append(InventoryAlertResponse(
                medication_name=item["medication_name"],
                current_stock=item["quantity"],
                reorder_level=reorder,
                action_required="Order more stock immediately" if item["quantity"] <= reorder/2 else "Reorder soon"
            ))
    
    return alerts

# ==================== BILLING ENDPOINTS ====================

class InvoiceCreate(BaseModel):
    patient_id: int
    items: List[dict]
    total_amount: float
    insurance_cover: Optional[float] = 0
    payment_method: str = "cash"

class InvoiceResponse(BaseModel):
    id: int
    patient_id: int
    patient_name: Optional[str] = None
    invoice_number: str
    items: List[dict]
    subtotal: float
    insurance_cover: float
    total_amount: float
    status: str
    created_date: datetime
    payment_date: Optional[datetime] = None
    payment_method: Optional[str] = None

invoices_db = []
invoice_id_counter = 1

@router.post("/billing/invoices", response_model=InvoiceResponse)
def create_invoice(
    invoice: InvoiceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_biller)
):
    """Create an invoice (Biller only)"""
    global invoice_id_counter
    
    patient = db.query(Patient).filter(Patient.id == invoice.patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    new_invoice = {
        "id": invoice_id_counter,
        "patient_id": invoice.patient_id,
        "patient_name": f"{patient.first_name} {patient.last_name}",
        "invoice_number": f"INV-{datetime.now().strftime('%Y%m%d')}-{invoice_id_counter:04d}",
        "items": invoice.items,
        "subtotal": invoice.total_amount,
        "insurance_cover": invoice.insurance_cover,
        "total_amount": invoice.total_amount - invoice.insurance_cover,
        "status": "pending",
        "created_date": datetime.now(),
        "payment_date": None,
        "payment_method": None
    }
    invoices_db.append(new_invoice)
    
    # Log action
    audit = AuditLog(
        user_id=current_user.id,
        action="INVOICE_CREATED",
        resource="invoice",
        resource_id=str(invoice_id_counter)
    )
    db.add(audit)
    db.commit()
    
    result = InvoiceResponse(**new_invoice)
    invoice_id_counter += 1
    return result

@router.get("/billing/invoices", response_model=List[InvoiceResponse])
def get_invoices(
    patient_id: Optional[int] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_biller)
):
    """Get invoices (Biller only)"""
    invs = invoices_db.copy()
    
    if patient_id:
        invs = [i for i in invs if i["patient_id"] == patient_id]
    if status:
        invs = [i for i in invs if i["status"] == status]
    
    return [InvoiceResponse(**i) for i in invs]

@router.post("/billing/invoices/{invoice_id}/pay")
def pay_invoice(
    invoice_id: int,
    payment_method: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_biller)
):
    """Process invoice payment (Biller only)"""
    invoice = next((i for i in invoices_db if i["id"] == invoice_id), None)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    if invoice["status"] == "paid":
        raise HTTPException(status_code=400, detail="Invoice already paid")
    
    invoice["status"] = "paid"
    invoice["payment_date"] = datetime.now()
    invoice["payment_method"] = payment_method
    
    # Log action
    audit = AuditLog(
        user_id=current_user.id,
        action="INVOICE_PAID",
        resource="invoice",
        resource_id=str(invoice_id)
    )
    db.add(audit)
    db.commit()
    
    return {"message": "Invoice paid successfully", "invoice_id": invoice_id}