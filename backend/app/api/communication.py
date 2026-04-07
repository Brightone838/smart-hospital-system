from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, Response
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from typing import List, Dict, Optional
import json

from app.database import get_db
from app.models import SMSLog, User, AuditLog, Child, Pregnancy, Queue
from app.schemas import SMSRequest
from app.security.auth import get_current_user
from app.communication.sms_service import sms_service
from app.communication.ussd_menu import ussd_menu
from app.communication.voice import voice_service
from app.communication.email import email_service
from app.communication.push import push_notification_service
from app.communication.templates import message_templates

router = APIRouter(prefix="/communication", tags=["Communication"])

# ==================== SMS ENDPOINTS ====================

@router.post("/sms/send")
def send_sms(
    request: SMSRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Send a single SMS message"""
    
    sms_log = SMSLog(
        recipient_phone=request.phone,
        message=request.message,
        language=request.language,
        type="manual",
        created_by=current_user.id,
        status="pending"
    )
    db.add(sms_log)
    db.commit()
    
    def send():
        result = sms_service.send_sms(request.phone, request.message, request.language)
        sms_log.status = "sent" if result.get("status") == "success" else "failed"
        sms_log.provider_response = json.dumps(result)
        sms_log.sent_at = datetime.now()
        db.commit()
    
    background_tasks.add_task(send)
    
    return {"message": "SMS queued for sending", "sms_id": sms_log.id}

@router.post("/sms/bulk")
def send_bulk_sms(
    phones: List[str],
    message: str,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Send bulk SMS to multiple recipients"""
    
    logs = []
    for phone in phones:
        sms_log = SMSLog(
            recipient_phone=phone,
            message=message,
            language="en",
            type="bulk",
            created_by=current_user.id,
            status="pending"
        )
        db.add(sms_log)
        logs.append(sms_log)
    db.commit()
    
    def send_bulk():
        for log in logs:
            result = sms_service.send_sms(log.recipient_phone, message)
            log.status = "sent" if result.get("status") == "success" else "failed"
            log.provider_response = json.dumps(result)
            log.sent_at = datetime.now()
        db.commit()
    
    background_tasks.add_task(send_bulk)
    
    return {"message": f"Bulk SMS queued for {len(phones)} recipients"}

@router.post("/sms/anc-reminder/{pregnancy_id}")
def send_anc_reminder(
    pregnancy_id: int,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Send ANC reminder to pregnant patient"""
    
    pregnancy = db.query(Pregnancy).filter(Pregnancy.id == pregnancy_id).first()
    if not pregnancy:
        raise HTTPException(status_code=404, detail="Pregnancy not found")
    
    patient = pregnancy.patient
    next_visit_date = datetime.now() + timedelta(days=7)
    
    def send():
        result = sms_service.send_anc_reminder(
            phone=patient.phone,
            due_date=next_visit_date.strftime("%Y-%m-%d"),
            week=pregnancy.current_week
        )
        
        for lang, res in result.items():
            sms_log = SMSLog(
                recipient_phone=patient.phone,
                message=res.get("message", ""),
                language=lang,
                type="anc_reminder",
                created_by=current_user.id,
                status="sent" if res.get("status") == "success" else "failed",
                sent_at=datetime.now()
            )
            db.add(sms_log)
        db.commit()
    
    background_tasks.add_task(send)
    
    return {"message": f"ANC reminders sent to {patient.phone}"}

@router.post("/sms/vaccine-reminder/{child_id}")
def send_vaccine_reminder(
    child_id: int,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Send vaccine reminder to child's mother"""
    
    child = db.query(Child).filter(Child.id == child_id).first()
    if not child:
        raise HTTPException(status_code=404, detail="Child not found")
    
    mother_phone = child.mother.phone if child.mother else None
    if not mother_phone:
        raise HTTPException(status_code=404, detail="Mother's phone not found")
    
    # Find next vaccine
    from app.api.vaccinations import KENYA_VACCINE_SCHEDULE
    
    today = datetime.now().date()
    next_vaccine = None
    due_date = None
    
    for vaccine in KENYA_VACCINE_SCHEDULE:
        due = child.date_of_birth + timedelta(days=vaccine["age_days"])
        if due >= today:
            next_vaccine = vaccine["name"]
            due_date = due
            break
    
    if not next_vaccine:
        return {"message": "No upcoming vaccines found"}
    
    def send():
        result = sms_service.send_vaccine_reminder(
            phone=mother_phone,
            child_name=f"{child.first_name} {child.last_name}",
            vaccine=next_vaccine,
            due_date=due_date.strftime("%Y-%m-%d")
        )
        
        for lang, res in result.items():
            sms_log = SMSLog(
                recipient_phone=mother_phone,
                message=res.get("message", ""),
                language=lang,
                type="vaccine_reminder",
                created_by=current_user.id,
                status="sent" if res.get("status") == "success" else "failed",
                sent_at=datetime.now()
            )
            db.add(sms_log)
        db.commit()
    
    background_tasks.add_task(send)
    
    return {"message": f"Vaccine reminders sent to {mother_phone}"}

@router.get("/sms/logs")
def get_sms_logs(
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get SMS logs"""
    logs = db.query(SMSLog).order_by(SMSLog.created_at.desc()).limit(limit).all()
    return logs

# ==================== USSD ENDPOINTS ====================

@router.post("/ussd/callback")
async def ussd_callback(
    sessionId: str,
    phoneNumber: str,
    text: str,
    serviceCode: str = None,
    networkCode: str = None
):
    """
    USSD Callback endpoint for Africa's Talking
    Call this endpoint from Africa's Talking USSD channel
    """
    
    response, should_close = ussd_menu.process_request(sessionId, phoneNumber, text)
    
    return {
        "response": response,
        "should_close": should_close
    }

@router.get("/ussd/menu")
def get_ussd_menu():
    """Get USSD menu structure (for testing)"""
    return ussd_menu.menus

# ==================== VOICE ENDPOINTS ====================

@router.post("/voice/menu")
def process_voice_menu(
    dtmf: str = None,
    session_data: Dict = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Process voice menu input"""
    result = voice_service.process_voice_input(dtmf, session_data)
    
    # Generate Voice XML response
    xml_response = voice_service.generate_voice_xml(
        result["response"], 
        gather=result.get("awaiting_input") is not None,
        hangup=result.get("should_hangup", False)
    )
    
    return Response(content=xml_response, media_type="application/xml")

@router.get("/voice/queue/{patient_id}")
def get_queue_voice_response(
    patient_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get voice response for queue position"""
    
    queue_entry = db.query(Queue).filter(
        Queue.patient_id == patient_id,
        Queue.status == "waiting"
    ).first()
    
    if not queue_entry:
        position = "unknown"
        wait_time = "unknown"
    else:
        # Calculate position
        position = db.query(Queue).filter(
            Queue.status == "waiting",
            Queue.check_in_time < queue_entry.check_in_time
        ).count() + 1
        wait_time = position * 15
    
    response_text = voice_service.generate_queue_response(position, wait_time)
    xml_response = voice_service.generate_voice_xml(response_text, hangup=True)
    
    return Response(content=xml_response, media_type="application/xml")

@router.post("/voice/callback")
async def voice_callback(
    callSessionId: str,
    phoneNumber: str,
    dtmfDigits: str = None,
    recordingUrl: str = None
):
    """Voice callback for Africa's Talking Voice API"""
    
    if not dtmfDigits:
        return {
            "response": voice_service.generate_voice_xml(
                voice_service.voice_menu["main"]["welcome"],
                gather=True
            )
        }
    
    session_data = {"menu": "main"}
    result = voice_service.process_voice_input(dtmfDigits, session_data)
    
    return {
        "response": voice_service.generate_voice_xml(
            result["response"],
            gather=False,
            hangup=result.get("should_hangup", False)
        )
    }

# ==================== EMAIL ENDPOINTS ====================

@router.post("/email/send")
def send_email(
    to_email: str,
    subject: str,
    body: str,
    html_body: str = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Send email"""
    return email_service.send_email(to_email, subject, body, html_body)

@router.post("/email/appointment-confirmation")
def send_appointment_confirmation_email(
    to_email: str,
    patient_name: str,
    appointment_date: str,
    doctor_name: str,
    department: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Send appointment confirmation email"""
    return email_service.send_appointment_confirmation(
        to_email, patient_name, appointment_date, doctor_name, department
    )

@router.post("/email/lab-results")
def send_lab_results_email(
    to_email: str,
    patient_name: str,
    test_name: str,
    result: str,
    interpretation: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Send lab results email"""
    return email_service.send_lab_results(
        to_email, patient_name, test_name, result, interpretation
    )

# ==================== PUSH NOTIFICATION ENDPOINTS ====================

@router.post("/push/send")
def send_push_notification(
    device_token: str,
    title: str,
    body: str,
    data: Dict = None,
    badge: int = 1,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Send push notification"""
    return push_notification_service.send_notification(
        device_token, title, body, data, badge
    )

@router.post("/push/appointment-reminder")
def send_appointment_reminder_push(
    device_token: str,
    patient_name: str,
    appointment_date: str,
    doctor_name: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Send appointment reminder push notification"""
    return push_notification_service.send_appointment_reminder(
        device_token, patient_name, appointment_date, doctor_name
    )

@router.post("/push/emergency-alert")
def send_emergency_alert_push(
    device_token: str,
    doctor_name: str,
    patient_name: str,
    room: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Send emergency alert push notification"""
    return push_notification_service.send_emergency_alert(
        device_token, doctor_name, patient_name, room
    )

@router.get("/push/logs")
def get_push_notification_logs(
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get push notification logs"""
    return push_notification_service.get_notification_logs(limit)

# ==================== TEMPLATE ENDPOINTS ====================

@router.get("/templates/sms/{template_name}")
def get_sms_template(
    template_name: str,
    language: str = "en",
    **kwargs
):
    """Get formatted SMS template"""
    try:
        message = message_templates.get_sms_template(template_name, language, **kwargs)
        return {"message": message}
    except KeyError:
        raise HTTPException(status_code=404, detail=f"Template '{template_name}' not found")

@router.get("/templates/email/{template_name}")
def get_email_template(
    template_name: str,
    **kwargs
):
    """Get formatted email template"""
    try:
        template = message_templates.get_email_template(template_name, **kwargs)
        return template
    except KeyError:
        raise HTTPException(status_code=404, detail=f"Template '{template_name}' not found")

@router.get("/templates/push/{template_name}")
def get_push_template(
    template_name: str,
    **kwargs
):
    """Get formatted push notification template"""
    try:
        template = message_templates.get_push_template(template_name, **kwargs)
        return template
    except KeyError:
        raise HTTPException(status_code=404, detail=f"Template '{template_name}' not found")

# ==================== TRANSLATION ENDPOINTS ====================

@router.get("/translate/{language}")
def get_translations(language: str):
    """Get translations for frontend"""
    
    translations = {
        "en": {
            "login": "Login",
            "dashboard": "Dashboard",
            "register_patient": "Register Patient",
            "queue_management": "Queue Management",
            "maternal_health": "Maternal Health",
            "vaccinations": "Vaccinations",
            "appointments": "Appointments",
            "analytics": "Analytics",
            "sms": "SMS",
            "lab_results": "Lab Results",
            "pharmacy": "Pharmacy",
            "emergency": "Emergency",
            "urgent": "Urgent",
            "normal": "Normal",
            "total_waiting": "Total Waiting",
            "call_next": "Call Next Patient",
            "logout": "Logout",
            "welcome": "Welcome! AI-Powered Healthcare Management"
        },
        "sw": {
            "login": "Ingia",
            "dashboard": "Dashibodi",
            "register_patient": "Sajili Mgonjwa",
            "queue_management": "Usimamizi wa Foleni",
            "maternal_health": "Afya ya Uzazi",
            "vaccinations": "Chanjo",
            "appointments": "Miadi",
            "analytics": "Takwimu",
            "sms": "SMS",
            "lab_results": "Matokeo ya Maabara",
            "pharmacy": "Famasi",
            "emergency": "Dharura",
            "urgent": "Haraka",
            "normal": "Kawaida",
            "total_waiting": "Jumla Inasubiri",
            "call_next": "Ita Mgonjwa Anayefuata",
            "logout": "Toka",
            "welcome": "Karibu! Usimamizi wa Afya unaoendeshwa na AI"
        }
    }
    
    return translations.get(language, translations["en"])