from typing import Dict, List, Optional
from datetime import datetime

class MessageTemplates:
    """Message templates for SMS, Email, and Push notifications"""
    
    # SMS Templates
    SMS_TEMPLATES = {
        "appointment_confirmation": {
            "en": "Smart Hospital: Appointment confirmed for {date} at {time} with Dr. {doctor}. Arrive 15 mins early. Reply HELP for assistance.",
            "sw": "Hospitali Smart: Miadi imethibitishwa tarehe {date} saa {time} na Dk. {doctor}. Fika dakika 15 kabla. Jibu HELP kwa usaidizi."
        },
        "appointment_reminder": {
            "en": "REMINDER: You have an appointment at Smart Hospital on {date} at {time} with Dr. {doctor}. Please arrive on time.",
            "sw": "KUMBUSHO: Una miadi Hospitali Smart tarehe {date} saa {time} na Dk. {doctor}. Tafadhali fika kwa wakati."
        },
        "appointment_cancelled": {
            "en": "Smart Hospital: Your appointment on {date} at {time} has been cancelled. Reason: {reason}. Please call us to reschedule.",
            "sw": "Hospitali Smart: Miadi yako tarehe {date} saa {time} imeghairiwa. Sababu: {reason}. Tafadhali tupigie kupanga ratiba mpya."
        },
        "lab_results_ready": {
            "en": "Smart Hospital: Your lab results are ready. Please log in to your patient portal to view them.",
            "sw": "Hospitali Smart: Matokeo yako ya maabara yapo. Tafadhali ingia kwenye akaunti yako kuyaona."
        },
        "vaccine_reminder": {
            "en": "Smart Hospital: Your child {child_name} is due for {vaccine} vaccine on {date}. Please visit the nearest health facility.",
            "sw": "Hospitali Smart: Mtoto wako {child_name} anastahili chanjo ya {vaccine} tarehe {date}. Tafadhali tembelea kituo cha afya."
        },
        "anc_reminder": {
            "en": "Smart Hospital: Your ANC checkup is due on {date}. Week {week} of pregnancy. Please visit the hospital.",
            "sw": "Hospitali Smart: Uchunguzi wako wa ujauzito unatarajiwa tarehe {date}. Wiki {week} ya ujauzito. Tafadhali tembelea hospitali."
        },
        "queue_position": {
            "en": "Smart Hospital: Your queue position is #{position}. Estimated wait: {wait} minutes.",
            "sw": "Hospitali Smart: Nafasi yako kwenye foleni ni #{position}. Subiri takriban dakika {wait}."
        },
        "emergency_alert": {
            "en": "🚨 EMERGENCY: Patient {patient_name} requires immediate attention in {room}. Please respond immediately.",
            "sw": "🚨 DHARURA: Mgonjwa {patient_name} anahitaji matibabu ya haraka katika {room}. Tafadhali jibu haraka."
        }
    }
    
    # Email Templates
    EMAIL_TEMPLATES = {
        "welcome": {
            "subject": "Welcome to Smart Hospital System",
            "body": """
Dear {name},

Welcome to Smart Hospital System! We are pleased to have you on board.

Your account has been successfully created. You can now:
- Book appointments online
- View your medical records
- Receive health tips and reminders
- Access lab results

Login at: {login_url}

Thank you for choosing Smart Hospital.
            """
        },
        "password_reset": {
            "subject": "Password Reset Request",
            "body": """
Dear {name},

We received a request to reset your password. Click the link below to create a new password:

{reset_link}

This link will expire in 1 hour.

If you did not request this, please ignore this email.

Smart Hospital Team
            """
        }
    }
    
    # Push Notification Templates
    PUSH_TEMPLATES = {
        "appointment_reminder": {
            "title": "Upcoming Appointment",
            "body": "Dr. {doctor} on {date} at {time}"
        },
        "lab_results": {
            "title": "Lab Results Ready",
            "body": "Your {test} results are now available"
        },
        "vaccine_due": {
            "title": "Vaccination Due",
            "body": "{child_name} needs {vaccine} vaccine"
        },
        "emergency": {
            "title": "🚨 EMERGENCY ALERT",
            "body": "Patient {patient_name} in {room}"
        }
    }
    
    @classmethod
    def get_sms_template(cls, template_name: str, language: str = "en", **kwargs) -> str:
        """Get formatted SMS template"""
        template = cls.SMS_TEMPLATES.get(template_name, {}).get(language, "")
        if not template:
            template = cls.SMS_TEMPLATES.get(template_name, {}).get("en", "")
        return template.format(**kwargs)
    
    @classmethod
    def get_email_template(cls, template_name: str, **kwargs) -> Dict:
        """Get formatted email template"""
        template = cls.EMAIL_TEMPLATES.get(template_name, {})
        return {
            "subject": template.get("subject", "").format(**kwargs),
            "body": template.get("body", "").format(**kwargs)
        }
    
    @classmethod
    def get_push_template(cls, template_name: str, **kwargs) -> Dict:
        """Get formatted push notification template"""
        template = cls.PUSH_TEMPLATES.get(template_name, {})
        return {
            "title": template.get("title", "").format(**kwargs),
            "body": template.get("body", "").format(**kwargs)
        }

message_templates = MessageTemplates()