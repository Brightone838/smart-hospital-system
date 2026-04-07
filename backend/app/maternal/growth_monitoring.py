from datetime import datetime, timedelta
from typing import Dict, List, Optional

class GrowthMonitoringService:
    """Child growth monitoring service with WHO percentiles"""
    
    def __init__(self):
        self.growth_records = []
        self.record_counter = 1
        
        self.who_standards = {
            "weight_boys": {
                0: {"p3": 2.5, "p50": 3.3, "p97": 4.0},
                3: {"p3": 4.5, "p50": 5.8, "p97": 7.0},
                6: {"p3": 6.0, "p50": 7.5, "p97": 9.0},
                9: {"p3": 7.0, "p50": 8.5, "p97": 10.5},
                12: {"p3": 7.8, "p50": 9.5, "p97": 11.5},
                18: {"p3": 9.0, "p50": 11.0, "p97": 13.5},
                24: {"p3": 10.0, "p50": 12.0, "p97": 14.5}
            },
            "weight_girls": {
                0: {"p3": 2.4, "p50": 3.2, "p97": 3.9},
                3: {"p3": 4.2, "p50": 5.4, "p97": 6.6},
                6: {"p3": 5.5, "p50": 6.9, "p97": 8.5},
                9: {"p3": 6.5, "p50": 8.0, "p97": 9.8},
                12: {"p3": 7.2, "p50": 8.8, "p97": 10.8},
                18: {"p3": 8.5, "p50": 10.5, "p97": 13.0},
                24: {"p3": 9.5, "p50": 11.5, "p97": 14.0}
            },
            "height_boys": {
                0: {"p3": 46.0, "p50": 49.0, "p97": 52.0},
                3: {"p3": 55.0, "p50": 59.0, "p97": 63.0},
                6: {"p3": 61.0, "p50": 66.0, "p97": 70.0},
                9: {"p3": 66.0, "p50": 71.0, "p97": 76.0},
                12: {"p3": 71.0, "p50": 76.0, "p97": 81.0},
                18: {"p3": 77.0, "p50": 83.0, "p97": 88.0},
                24: {"p3": 82.0, "p50": 88.0, "p97": 93.0}
            },
            "height_girls": {
                0: {"p3": 45.5, "p50": 48.5, "p97": 51.5},
                3: {"p3": 54.0, "p50": 58.0, "p97": 62.0},
                6: {"p3": 60.0, "p50": 65.0, "p97": 69.0},
                9: {"p3": 65.0, "p50": 70.0, "p97": 75.0},
                12: {"p3": 70.0, "p50": 75.0, "p97": 80.0},
                18: {"p3": 76.0, "p50": 82.0, "p97": 87.0},
                24: {"p3": 81.0, "p50": 87.0, "p97": 92.0}
            }
        }
    
    def calculate_percentile(self, value: float, age_months: int, 
                            gender: str, measurement_type: str) -> int:
        """Calculate percentile based on WHO standards"""
        
        if measurement_type == "weight":
            key = f"weight_{gender.lower()}s"
        else:
            key = f"height_{gender.lower()}s"
        
        standards = self.who_standards.get(key, {})
        
        closest_age = min(standards.keys(), key=lambda x: abs(x - age_months))
        std = standards[closest_age]
        
        if value <= std["p3"]:
            return 3
        elif value <= std["p50"]:
            return 50
        elif value <= std["p97"]:
            return 97
        else:
            return 99
    
    def record_growth(self, child_id: int, age_months: int,
                     weight: float = None, height: float = None,
                     head_circumference: float = None,
                     recorded_by: int = None,
                     gender: str = "Male") -> Dict:
        """Record child growth measurement"""
        
        record = {
            "record_id": self.record_counter,
            "child_id": child_id,
            "age_months": age_months,
            "weight": weight,
            "height": height,
            "head_circumference": head_circumference,
            "recorded_date": datetime.now().isoformat(),
            "recorded_by": recorded_by
        }
        
        if weight and gender:
            record["weight_percentile"] = self.calculate_percentile(weight, age_months, gender, "weight")
        if height and gender:
            record["height_percentile"] = self.calculate_percentile(height, age_months, gender, "height")
        
        self.growth_records.append(record)
        self.record_counter += 1
        
        if weight:
            record["assessment"] = self._assess_growth(record)
        
        return record
    
    def _assess_growth(self, record: Dict) -> str:
        """Assess growth based on percentiles"""
        
        weight_pct = record.get("weight_percentile")
        
        if weight_pct:
            if weight_pct <= 3:
                return "Severely underweight - Urgent nutrition intervention needed"
            elif weight_pct <= 15:
                return "Underweight - Monitor nutrition"
            elif weight_pct >= 97:
                return "Overweight - Dietary consultation recommended"
            elif weight_pct >= 85:
                return "At risk of overweight - Monitor diet"
            else:
                return "Normal growth - Continue current nutrition"
        
        return "Growth recorded successfully"
    
    def get_growth_chart_data(self, child_id: int) -> Dict:
        """Get growth data for chart visualization"""
        
        records = [r for r in self.growth_records if r["child_id"] == child_id]
        records.sort(key=lambda x: x["age_months"])
        
        return {
            "ages": [r["age_months"] for r in records],
            "weights": [r.get("weight") for r in records if r.get("weight")],
            "heights": [r.get("height") for r in records if r.get("height")],
            "weight_percentiles": [r.get("weight_percentile") for r in records if r.get("weight_percentile")],
            "height_percentiles": [r.get("height_percentile") for r in records if r.get("height_percentile")]
        }
    
    def get_milestones(self, age_months: int) -> List[str]:
        """Get developmental milestones for age"""
        
        milestones = {
            0: ["Lifts head briefly", "Responds to sound"],
            2: ["Smiles socially", "Follows objects with eyes"],
            4: ["Rolls over", "Reaches for objects"],
            6: ["Sits with support", "Babbles"],
            9: ["Sits without support", "Crawls"],
            12: ["Stands with support", "Says mama/dada"],
            15: ["Walks independently", "Points to objects"],
            18: ["Runs", "Uses spoon"],
            24: ["Jumps", "Speaks 2-3 word phrases"],
            36: ["Rides tricycle", "Knows name and age"]
        }
        
        closest = min(milestones.keys(), key=lambda x: abs(x - age_months))
        return milestones.get(closest, ["Regular checkup recommended"])

# Create singleton instance
growth_monitoring_service = GrowthMonitoringService()