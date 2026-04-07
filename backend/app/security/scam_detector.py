import re
from typing import Dict

class ScamDetector:
    """Detect social engineering and scam attempts"""
    
    SUSPICIOUS_KEYWORDS = {
        "money": 10, "mpesa": 10, "bank": 8, "transfer": 8,
        "password": 10, "pin": 10, "otp": 10, "verification code": 10,
        "account": 7, "login": 5, "click here": 8, "urgent": 7,
        "immediately": 7, "asap": 6, "emergency payment": 10,
        "suspended": 8, "locked": 7, "verify now": 9, "update your": 6
    }
    
    FAKE_AUTHORITY_KEYWORDS = {
        "doctor": 8, "nurse": 6, "government": 7,
        "ministry of health": 9, "hospital": 5, "official": 6,
        "director": 7, "chief": 6
    }
    
    URGENCY_TRIGGERS = {
        "immediately": 8, "right now": 8, "as soon as possible": 7,
        "within 24 hours": 7, "deadline": 6, "expire": 7,
        "last chance": 8, "warning": 6
    }
    
    @classmethod
    def analyze_message(cls, message: str, sender: str = "unknown") -> Dict:
        """Analyze a message for scam indicators"""
        
        message_lower = message.lower()
        score = 0
        detected_patterns = []
        
        for keyword, weight in cls.SUSPICIOUS_KEYWORDS.items():
            if keyword in message_lower:
                score += weight
                detected_patterns.append(f"Found: '{keyword}'")
        
        for keyword, weight in cls.FAKE_AUTHORITY_KEYWORDS.items():
            if keyword in message_lower:
                score += weight
                detected_patterns.append(f"Authority claim: '{keyword}'")
        
        for trigger, weight in cls.URGENCY_TRIGGERS.items():
            if trigger in message_lower:
                score += weight
                detected_patterns.append(f"Urgency: '{trigger}'")
        
        if re.search(r"send.*phone|call.*number|whatsapp", message_lower):
            score += 8
            detected_patterns.append("Requests phone number")
        
        if re.search(r"pay|mpesa|send money|transfer", message_lower):
            score += 10
            detected_patterns.append("Requests payment")
        
        if score >= 30:
            risk_level = "CRITICAL"
            recommendation = "BLOCK IMMEDIATELY - This appears to be a scam"
        elif score >= 20:
            risk_level = "HIGH"
            recommendation = "WARN USER - Review before responding"
        elif score >= 10:
            risk_level = "MEDIUM"
            recommendation = "CAUTION - Suspicious content detected"
        else:
            risk_level = "LOW"
            recommendation = "SAFE - No scam indicators detected"
        
        return {
            "score": score,
            "risk_level": risk_level,
            "recommendation": recommendation,
            "detected_patterns": detected_patterns[:5],
            "sender": sender,
            "message_preview": message[:100]
        }
    
    @classmethod
    def analyze_phone_call(cls, caller_phone: str, claimed_identity: str, requested_action: str) -> Dict:
        """Analyze a phone call for social engineering attempts"""
        
        score = 0
        warnings = []
        
        if "doctor" in claimed_identity.lower() or "dr" in claimed_identity.lower():
            if any(word in requested_action.lower() for word in ["money", "mpesa", "password", "pin"]):
                score += 30
                warnings.append("Doctor would never ask for money or passwords over phone")
        
        if any(word in requested_action.lower() for word in ["pay", "send", "transfer"]):
            score += 20
            warnings.append("Never send money to someone claiming to be from the hospital")
        
        if any(word in requested_action.lower() for word in ["password", "pin", "otp", "id number"]):
            score += 25
            warnings.append("Never share passwords or PINs over phone")
        
        if score >= 40:
            risk = "SCAM CONFIRMED - Hang up immediately"
        elif score >= 20:
            risk = "HIGH RISK - Verify identity before proceeding"
        else:
            risk = "LOW RISK - Standard call"
        
        return {
            "score": score,
            "risk_level": risk,
            "warnings": warnings,
            "recommendation": "Do not share any personal information. Call the hospital directly to verify."
        }
    
    @classmethod
    def generate_security_notice(cls) -> str:
        return """🔒 SECURITY NOTICE: Smart Hospital NEVER asks for money, passwords, or OTP codes via phone or SMS. Report suspicious calls to 0800-123-456."""

scam_detector = ScamDetector()