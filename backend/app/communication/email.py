from typing import Dict, List, Optional
import os
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

class EmailService:
    """Email notification service"""
    
    def __init__(self):
        self.smtp_host = os.getenv("SMTP_HOST", "smtp.gmail.com")
        self.smtp_port = int(os.getenv("SMTP_PORT", 587))
        self.smtp_user = os.getenv("SMTP_USER", "")
        self.smtp_password = os.getenv("SMTP_PASSWORD", "")
        self.from_email = os.getenv("FROM_EMAIL", "noreply@smarthospital.com")
        self.is_mock = not self.smtp_user
    
    def send_email(self, to_email: str, subject: str, body: str, html_body: str = None) -> Dict:
        """Send email to recipient"""
        
        if self.is_mock:
            return {
                "status": "mock_sent",
                "to": to_email,
                "subject": subject,
                "message": f"[MOCK] Email would be sent to {to_email}"
            }
        
        try:
            msg = MIMEMultipart("alternative")
            msg["Subject"] = subject
            msg["From"] = self.from_email
            msg["To"] = to_email
            
            # Attach plain text body
            part1 = MIMEText(body, "plain")
            msg.attach(part1)
            
            # Attach HTML body if provided
            if html_body:
                part2 = MIMEText(html_body, "html")
                msg.attach(part2)
            
            # Send email
            with smtplib.SMTP(self.smtp_host, self.smtp_port) as server:
                server.starttls()
                server.login(self.smtp_user, self.smtp_password)
                server.send_message(msg)
            
            return {"status": "sent", "to": to_email, "subject": subject}
        
        except Exception as e:
            return {"status": "failed", "error": str(e)}
    
    def send_appointment_confirmation(self, to_email: str, patient_name: str, 
                                      appointment_date: str, doctor_name: str,
                                      department: str) -> Dict:
        """Send appointment confirmation email"""
        
        subject = f"Appointment Confirmation - Smart Hospital"
        
        body = f"""
Dear {patient_name},

Your appointment has been confirmed.

Appointment Details:
- Date: {appointment_date}
- Department: {department}
- Doctor: Dr. {doctor_name}

Please arrive 15 minutes before your appointment time.
Bring your ID and any relevant medical records.

Thank you for choosing Smart Hospital.
        """
        
        html_body = f"""
<!DOCTYPE html>
<html>
<head><style>
    body {{ font-family: Arial, sans-serif; }}
    .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
    .header {{ background: #0ea5e9; color: white; padding: 20px; text-align: center; }}
    .content {{ padding: 20px; }}
    .details {{ background: #f0fdf4; padding: 15px; border-radius: 8px; margin: 15px 0; }}
    .footer {{ font-size: 12px; color: #64748b; text-align: center; margin-top: 20px; }}
</style></head>
<body>
<div class="container">
    <div class="header">
        <h2>Smart Hospital System</h2>
    </div>
    <div class="content">
        <h3>Appointment Confirmation</h3>
        <p>Dear {patient_name},</p>
        <p>Your appointment has been confirmed.</p>
        <div class="details">
            <p><strong>📅 Date:</strong> {appointment_date}</p>
            <p><strong>🏥 Department:</strong> {department}</p>
            <p><strong>👨‍⚕️ Doctor:</strong> Dr. {doctor_name}</p>
        </div>
        <p>Please arrive 15 minutes before your appointment time.</p>
        <p>Thank you for choosing Smart Hospital.</p>
    </div>
    <div class="footer">
        <p>Smart Hospital System | AI-Powered Healthcare</p>
    </div>
</div>
</body>
</html>
        """
        
        return self.send_email(to_email, subject, body, html_body)
    
    def send_lab_results(self, to_email: str, patient_name: str, 
                         test_name: str, result: str, interpretation: str) -> Dict:
        """Send lab results email"""
        
        subject = f"Your Lab Results are Ready - Smart Hospital"
        
        body = f"""
Dear {patient_name},

Your lab results are now available.

Test: {test_name}
Result: {result}
Interpretation: {interpretation}

Please contact your doctor if you have any questions.

Thank you for choosing Smart Hospital.
        """
        
        html_body = f"""
<!DOCTYPE html>
<html>
<head><style>
    body {{ font-family: Arial, sans-serif; }}
    .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
    .header {{ background: #0ea5e9; color: white; padding: 20px; text-align: center; }}
    .content {{ padding: 20px; }}
    .result {{ background: #e0f2fe; padding: 15px; border-radius: 8px; margin: 15px 0; }}
</style></head>
<body>
<div class="container">
    <div class="header">
        <h2>Lab Results Available</h2>
    </div>
    <div class="content">
        <p>Dear {patient_name},</p>
        <p>Your lab results are now available.</p>
        <div class="result">
            <p><strong>Test:</strong> {test_name}</p>
            <p><strong>Result:</strong> {result}</p>
            <p><strong>Interpretation:</strong> {interpretation}</p>
        </div>
        <p>Please contact your doctor if you have any questions.</p>
    </div>
</div>
</body>
</html>
        """
        
        return self.send_email(to_email, subject, body, html_body)

email_service = EmailService()