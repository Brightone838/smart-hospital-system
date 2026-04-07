import requests
import json
from datetime import datetime
from typing import Dict, Any
import os

class SMSService:
    """Africa's Talking SMS Service for Kenya"""
    
    def __init__(self):
        self.api_key = os.getenv("AFRICASTALKING_API_KEY", "")
        self.username = os.getenv("AFRICASTALKING_USERNAME", "sandbox")
        self.sender_id = os.getenv("AFRICASTALKING_SENDER_ID", "SMARTHOSP")
        self.is_mock = not self.api_key
        
    def send_sms(self, phone: str, message: str, language: str = "en") -> Dict[str, Any]:
        """Send SMS to a single recipient"""
        
        # Format phone number to international format
        if phone.startswith("0"):
            phone = "254" + phone[1:]
        elif phone.startswith("254"):
            phone = phone
        else:
            phone = "254" + phone
            
        if self.is_mock:
            # Mock response for development
            return {
                "status": "success",
                "message": f"[MOCK] SMS sent to {phone}: {message[:50]}...",
                "SMSMessageData": {
                    "Recipients": [{"status": "Success", "number": phone}]
                }
            }
        
        try:
            url = "https://api.sandbox.africastalking.com/version1/messaging"
            headers = {
                "ApiKey": self.api_key,
                "Content-Type": "application/x-www-form-urlencoded",
                "Accept": "application/json"
            }
            data = {
                "username": self.username,
                "to": phone,
                "message": message,
                "from": self.sender_id
            }
            
            response = requests.post(url, headers=headers, data=data, timeout=30)
            return response.json()
            
        except Exception as e:
            return {"status": "error", "message": str(e)}
    
    def send_bulk_sms(self, recipients: list, message: str) -> list:
        """Send SMS to multiple recipients"""
        results = []
        for phone in recipients:
            result = self.send_sms(phone, message)
            results.append(result)
        return results
    
    def send_anc_reminder(self, phone: str, due_date: str, week: int) -> Dict[str, Any]:
        """Send ANC appointment reminder in English and Swahili"""
        
        english_message = f"""Smart Hospital: Your ANC checkup is due on {due_date}. 
You are at week {week} of pregnancy. Please visit the hospital on time.
Reply HELP for assistance. FREE reminder."""

        swahili_message = f"""Hospitali Smart: Uchunguzi wako wa ujauzito unatarajiwa tarehe {due_date}.
Uko katika wiki {week} ya ujauzito. Tafadhali tembelea hospitali kwa wakati.
Jibu HELP kwa usaidizi. UKUMBUSHO BURE."""
        
        # Send English first, then Swahili
        result_en = self.send_sms(phone, english_message, "en")
        result_sw = self.send_sms(phone, swahili_message, "sw")
        
        return {"english": result_en, "swahili": result_sw}
    
    def send_vaccine_reminder(self, phone: str, child_name: str, vaccine: str, due_date: str) -> Dict[str, Any]:
        """Send vaccine reminder for child"""
        
        english_message = f"""Smart Hospital: Your child {child_name} is due for {vaccine} vaccine on {due_date}.
Please visit the nearest health facility. Bring the child's immunization card.
FREE reminder."""

        swahili_message = f"""Hospitali Smart: Mtoto wako {child_name} anastahili chanjo ya {vaccine} tarehe {due_date}.
Tafadhali tembelea kituo cha afya kilicho karibu. Lete kadi ya chanjo ya mtoto.
UKUMBUSHO BURE."""
        
        result_en = self.send_sms(phone, english_message, "en")
        result_sw = self.send_sms(phone, swahili_message, "sw")
        
        return {"english": result_en, "swahili": result_sw}
    
    def send_queue_position(self, phone: str, position: int, wait_time: int) -> Dict[str, Any]:
        """Send queue position update"""
        
        message = f"""Smart Hospital: Your current queue position is #{position}.
Estimated wait time: {wait_time} minutes. Please wait in the waiting area.
We will call you when it's your turn."""
        
        return self.send_sms(phone, message, "en")
    
    def send_emergency_alert(self, phone: str, patient_name: str) -> Dict[str, Any]:
        """Send emergency alert to doctor"""
        
        message = f"""🚨 EMERGENCY ALERT 🚨
Patient: {patient_name} requires immediate attention!
Please go to the emergency room now."""
        
        return self.send_sms(phone, message, "en")

sms_service = SMSService()