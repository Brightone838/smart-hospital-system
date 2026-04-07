from typing import Dict, List, Optional
import json

class VoiceService:
    """Voice prompt service for illiterate patients"""
    
    def __init__(self):
        self.voice_menu = {
            "main": {
                "welcome": "Welcome to Smart Hospital System. Press 1 for queue position. Press 2 for appointment information. Press 3 for health tips. Press 4 to speak to an operator.",
                "options": {
                    "1": "queue",
                    "2": "appointment",
                    "3": "tips",
                    "4": "operator"
                }
            },
            "queue": {
                "prompt": "Please enter your patient ID followed by the hash key.",
                "response_template": "Your current queue position is {position}. Estimated wait time is {wait_time} minutes."
            },
            "appointment": {
                "prompt": "Please enter your patient ID followed by the hash key.",
                "response_template": "You have {count} upcoming appointments. Your next appointment is on {date} at {time}."
            },
            "tips": {
                "response_template": "Health tip: {tip}"
            },
            "operator": {
                "response_template": "Please hold while we connect you to an operator."
            }
        }
        
        self.health_tips = [
            "Drink 8 glasses of water daily for good health",
            "Wash your hands regularly to prevent infections",
            "Pregnant women should attend all ANC visits",
            "Complete all childhood vaccinations on time",
            "Exercise for 30 minutes daily",
            "Get 7-8 hours of sleep every night",
            "Eat fruits and vegetables daily",
            "Avoid smoking and alcohol during pregnancy"
        ]
    
    def process_voice_input(self, dtmf: str, session_data: Dict = None) -> Dict:
        """Process voice menu input and return response"""
        
        if not session_data:
            return {
                "response": self.voice_menu["main"]["welcome"],
                "menu": "main",
                "should_hangup": False
            }
        
        current_menu = session_data.get("menu", "main")
        
        if current_menu == "main":
            if dtmf in self.voice_menu["main"]["options"]:
                next_menu = self.voice_menu["main"]["options"][dtmf]
                if next_menu == "queue":
                    return {
                        "response": self.voice_menu["queue"]["prompt"],
                        "menu": "queue",
                        "should_hangup": False,
                        "awaiting_input": "patient_id"
                    }
                elif next_menu == "appointment":
                    return {
                        "response": self.voice_menu["appointment"]["prompt"],
                        "menu": "appointment",
                        "should_hangup": False,
                        "awaiting_input": "patient_id"
                    }
                elif next_menu == "tips":
                    import random
                    tip = random.choice(self.health_tips)
                    response = self.voice_menu["tips"]["response_template"].format(tip=tip)
                    return {
                        "response": response,
                        "menu": "main",
                        "should_hangup": True
                    }
                elif next_menu == "operator":
                    response = self.voice_menu["operator"]["response_template"]
                    return {
                        "response": response,
                        "menu": "main",
                        "should_hangup": True,
                        "transfer_to_operator": True
                    }
        
        return {
            "response": "Invalid option. " + self.voice_menu["main"]["welcome"],
            "menu": "main",
            "should_hangup": False
        }
    
    def generate_queue_response(self, position: int, wait_time: int) -> str:
        """Generate voice response for queue position"""
        return self.voice_menu["queue"]["response_template"].format(
            position=position, wait_time=wait_time
        )
    
    def generate_appointment_response(self, count: int, next_date: str, next_time: str) -> str:
        """Generate voice response for appointment info"""
        return self.voice_menu["appointment"]["response_template"].format(
            count=count, date=next_date, time=next_time
        )
    
    def generate_voice_xml(self, response_text: str, gather: bool = False, hangup: bool = False) -> str:
        """Generate Twilio-compatible Voice XML"""
        
        xml = '<?xml version="1.0" encoding="UTF-8"?>\n<Response>\n'
        
        if gather:
            xml += f'  <Gather numDigits="1" timeout="10">\n'
            xml += f'    <Say voice="woman" language="en">{response_text}</Say>\n'
            xml += f'  </Gather>\n'
        else:
            xml += f'  <Say voice="woman" language="en">{response_text}</Say>\n'
        
        if hangup:
            xml += '  <Hangup/>\n'
        
        xml += '</Response>'
        return xml

voice_service = VoiceService()