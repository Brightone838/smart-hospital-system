from typing import Dict, Tuple
import json

class USSDMenu:
    """USSD Menu System for *123#"""
    
    def __init__(self):
        self.menus = {
            "main": {
                "title": "Smart Hospital System",
                "options": {
                    "1": {"text": "Check Queue Position", "action": "queue"},
                    "2": {"text": "Vaccination Status", "action": "vaccination"},
                    "3": {"text": "ANC Reminders", "action": "anc"},
                    "4": {"text": "Book Appointment", "action": "book"},
                    "5": {"text": "Health Tips", "action": "tips"},
                    "6": {"text": "Report Emergency", "action": "emergency"},
                    "0": {"text": "Exit", "action": "exit"}
                }
            },
            "queue": {
                "title": "Check Queue Position",
                "prompt": "Enter your Patient ID (MRN number):",
                "next_menu": "queue_result"
            },
            "queue_result": {
                "title": "Queue Information",
                "template": "Your current queue position is #{position}. Estimated wait: {wait} minutes. Priority: {priority}",
                "action": "exit"
            },
            "vaccination": {
                "title": "Vaccination Status",
                "prompt": "Enter your Child ID:",
                "next_menu": "vaccination_result"
            },
            "vaccination_result": {
                "title": "Vaccination Schedule",
                "template": "Child: {child_name}\nNext vaccine: {next_vaccine}\nDue date: {due_date}\nStatus: {status}",
                "action": "exit"
            },
            "anc": {
                "title": "ANC Reminders",
                "prompt": "Enter your Patient ID:",
                "next_menu": "anc_result"
            },
            "anc_result": {
                "title": "ANC Information",
                "template": "Week: {week} of pregnancy\nNext visit: {next_visit}\nHigh risk: {high_risk}",
                "action": "exit"
            },
            "book": {
                "title": "Book Appointment",
                "prompt": "Enter your Patient ID:",
                "next_menu": "book_dept"
            },
            "book_dept": {
                "title": "Select Department",
                "options": {
                    "1": {"text": "General Checkup", "action": "book_general"},
                    "2": {"text": "ANC Visit", "action": "book_anc"},
                    "3": {"text": "Vaccination", "action": "book_vaccine"},
                    "4": {"text": "Lab Test", "action": "book_lab"},
                    "0": {"text": "Back to Main Menu", "action": "main"}
                }
            },
            "tips": {
                "title": "Health Tips",
                "template": "💚 {tip}",
                "action": "exit"
            },
            "emergency": {
                "title": "Report Emergency",
                "prompt": "Describe the emergency (briefly):",
                "next_menu": "emergency_result"
            },
            "emergency_result": {
                "title": "Emergency Reported",
                "template": "🚨 Emergency team has been notified. Help is on the way. Stay calm.",
                "action": "exit"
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
            "Avoid smoking and alcohol during pregnancy",
            "Breastfeed exclusively for first 6 months"
        ]
    
    def process_request(self, session_id: str, phone_number: str, text: str) -> Tuple[str, bool]:
        """Process USSD request and return response"""
        
        # Parse user input
        if text == "":
            # First time user, show main menu
            return self._format_menu("main"), False
        
        # Split the input to track navigation
        inputs = text.split("*")
        current_level = len(inputs) - 1
        current_input = inputs[-1]
        
        # Determine current menu based on input path
        if current_level == 0:
            # Main menu selection
            option = current_input
            menu_data = self.menus.get("main")
            
            if option in menu_data["options"]:
                action = menu_data["options"][option]["action"]
                
                if action == "exit":
                    return "Thank you for using Smart Hospital. Stay healthy!", True
                elif action in self.menus:
                    return self._format_menu(action), False
                else:
                    return self._format_prompt(action), False
            
            return self._format_menu("main"), False
            
        elif current_level == 1:
            # Second level - getting patient/child ID
            user_input = current_input
            action = self._get_action_from_path(inputs)
            
            if action == "queue":
                # Fetch queue position from database (mock for now)
                return self._format_result("queue_result", {
                    "position": "3",
                    "wait": "15",
                    "priority": "Normal"
                }), True
                
            elif action == "vaccination":
                return self._format_result("vaccination_result", {
                    "child_name": "Baby Kamau",
                    "next_vaccine": "DPT-HepB-Hib 1",
                    "due_date": "2024-04-15",
                    "status": "Due in 7 days"
                }), True
                
            elif action == "anc":
                return self._format_result("anc_result", {
                    "week": "28",
                    "next_visit": "2024-04-10",
                    "high_risk": "No"
                }), True
                
            elif action == "book":
                return self._format_menu("book_dept"), False
                
            elif action == "emergency":
                return self._format_result("emergency_result", {}), True
                
            elif action == "tips":
                import random
                tip = random.choice(self.health_tips)
                return self._format_result("tips", {"tip": tip}), True
        
        elif current_level == 2:
            # Third level - department selection for booking
            dept_option = current_input
            if dept_option == "0":
                return self._format_menu("main"), False
            else:
                return "✅ Appointment request received. You will receive an SMS confirmation shortly.\nThank you for using Smart Hospital!", True
        
        return self._format_menu("main"), False
    
    def _format_menu(self, menu_key: str) -> str:
        """Format menu for display"""
        menu = self.menus.get(menu_key)
        if not menu:
            return "Invalid selection. Please try again."
        
        response = f"CON {menu['title']}\n"
        
        if "options" in menu:
            for key, value in menu["options"].items():
                response += f"{key}. {value['text']}\n"
        elif "prompt" in menu:
            response = f"CON {menu['prompt']}"
        
        return response
    
    def _format_prompt(self, action: str) -> str:
        """Format prompt for data entry"""
        menu = self.menus.get(action)
        if menu and "prompt" in menu:
            return f"CON {menu['prompt']}"
        return f"CON Enter required information:"
    
    def _format_result(self, result_key: str, data: dict) -> str:
        """Format result with data"""
        menu = self.menus.get(result_key)
        if not menu:
            return "END Thank you for using Smart Hospital."
        
        template = menu.get("template", "Operation completed successfully.")
        
        try:
            message = template.format(**data)
        except KeyError:
            message = template
        
        return f"END {message}"
    
    def _get_action_from_path(self, inputs: list) -> str:
        """Determine action from USSD navigation path"""
        if len(inputs) >= 1:
            main_option = inputs[0]
            main_menu = self.menus.get("main")
            if main_menu and main_option in main_menu["options"]:
                return main_menu["options"][main_option]["action"]
        return "main"

ussd_menu = USSDMenu()