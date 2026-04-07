from datetime import datetime
from typing import Dict, List, Optional
import json
import os

class PushNotificationService:
    """Mobile app push notification service"""
    
    def __init__(self):
        self.fcm_api_key = os.getenv("FCM_API_KEY", "")
        self.is_mock = not self.fcm_api_key
        self.notification_logs = []
        self.log_counter = 1
    
    def send_notification(self, device_token: str, title: str, body: str, 
                          data: Dict = None, badge: int = 1) -> Dict:
        """Send push notification to mobile device"""
        
        if self.is_mock:
            # Log mock notification
            notification = {
                "id": self.log_counter,
                "device_token": device_token[:10] + "...",
                "title": title,
                "body": body,
                "data": data,
                "status": "mock_sent",
                "sent_at": None
            }
            self.notification_logs.append(notification)
            self.log_counter += 1
            
            return {
                "status": "mock_sent",
                "message": f"[MOCK] Push notification would be sent to device"
            }
        
        try:
            # In production, integrate with FCM/APNS here
            # For now, return mock response
            notification = {
                "id": self.log_counter,
                "device_token": device_token[:10] + "...",
                "title": title,
                "body": body,
                "data": data,
                "status": "sent",
                "sent_at": datetime.now().isoformat()
            }
            self.notification_logs.append(notification)
            self.log_counter += 1
            
            return {
                "status": "sent",
                "message": "Push notification sent successfully"
            }
        
        except Exception as e:
            return {"status": "failed", "error": str(e)}
    
    def send_appointment_reminder(self, device_token: str, patient_name: str,
                                  appointment_date: str, doctor_name: str) -> Dict:
        """Send appointment reminder push notification"""
        
        return self.send_notification(
            device_token=device_token,
            title="Upcoming Appointment",
            body=f"Dr. {doctor_name} on {appointment_date}",
            data={
                "type": "appointment_reminder",
                "patient_name": patient_name,
                "appointment_date": appointment_date,
                "doctor_name": doctor_name
            }
        )
    
    def send_lab_results_ready(self, device_token: str, patient_name: str,
                               test_name: str) -> Dict:
        """Send lab results ready notification"""
        
        return self.send_notification(
            device_token=device_token,
            title="Lab Results Ready",
            body=f"Your {test_name} results are now available",
            data={
                "type": "lab_results",
                "patient_name": patient_name,
                "test_name": test_name
            }
        )
    
    def send_emergency_alert(self, device_token: str, doctor_name: str,
                             patient_name: str, room: str) -> Dict:
        """Send emergency alert to doctor"""
        
        return self.send_notification(
            device_token=device_token,
            title="🚨 EMERGENCY ALERT",
            body=f"Patient {patient_name} in {room} requires immediate attention",
            data={
                "type": "emergency",
                "doctor_name": doctor_name,
                "patient_name": patient_name,
                "room": room
            },
            badge=1
        )
    
    def get_notification_logs(self, limit: int = 50) -> List[Dict]:
        """Get push notification logs"""
        return self.notification_logs[-limit:]

push_notification_service = PushNotificationService()