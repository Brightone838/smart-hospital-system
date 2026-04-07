from typing import Dict, List, Optional

class DrugChecker:
    """Drug interaction checker and safety validator"""
    
    def __init__(self):
        self.drug_interactions = {
            ("Warfarin", "Aspirin"): {
                "severity": "HIGH",
                "effect": "Increased bleeding risk",
                "recommendation": "Avoid combination. Monitor INR closely."
            },
            ("Warfarin", "Ibuprofen"): {
                "severity": "HIGH",
                "effect": "Increased bleeding risk",
                "recommendation": "Use alternative pain reliever like Paracetamol."
            },
            ("Metformin", "Contrast Dye"): {
                "severity": "HIGH",
                "effect": "Risk of lactic acidosis",
                "recommendation": "Stop Metformin 48 hours before contrast procedure."
            },
            ("ACE Inhibitor", "ARB"): {
                "severity": "HIGH",
                "effect": "Increased risk of kidney injury",
                "recommendation": "Avoid dual blockade."
            },
            ("Simvastatin", "Amiodarone"): {
                "severity": "MODERATE",
                "effect": "Increased risk of myopathy",
                "recommendation": "Limit Simvastatin dose to 20mg/day."
            },
            ("Digoxin", "Amiodarone"): {
                "severity": "MODERATE",
                "effect": "Increased Digoxin levels",
                "recommendation": "Reduce Digoxin dose by 50%."
            },
            ("Theophylline", "Ciprofloxacin"): {
                "severity": "MODERATE",
                "effect": "Increased Theophylline toxicity risk",
                "recommendation": "Monitor Theophylline levels."
            }
        }
        
        self.drug_allergies = {
            "Penicillin": ["Amoxicillin", "Ampicillin", "Augmentin"],
            "Sulfa": ["Bactrim", "Septra", "Sulfasalazine"],
            "NSAIDs": ["Ibuprofen", "Naproxen", "Diclofenac", "Aspirin"]
        }
        
        self.drug_dosages = {
            "Paracetamol": {"adult": "500mg every 6 hours", "child": "10-15mg/kg every 6 hours", "max_daily": "4000mg"},
            "Ibuprofen": {"adult": "400mg every 8 hours", "child": "5-10mg/kg every 8 hours", "max_daily": "1200mg"},
            "Amoxicillin": {"adult": "500mg every 8 hours", "child": "20-40mg/kg/day divided", "max_daily": "3000mg"},
            "Metformin": {"adult": "500mg twice daily", "child": "Not recommended", "max_daily": "2000mg"},
            "Lisinopril": {"adult": "10mg daily", "child": "0.07mg/kg daily", "max_daily": "40mg"}
        }
    
    def check_interaction(self, drug1: str, drug2: str) -> Dict:
        """Check interaction between two drugs"""
        
        # Check both orders
        interaction = self.drug_interactions.get((drug1, drug2))
        if not interaction:
            interaction = self.drug_interactions.get((drug2, drug1))
        
        if interaction:
            return {
                "drug1": drug1,
                "drug2": drug2,
                "has_interaction": True,
                "severity": interaction["severity"],
                "effect": interaction["effect"],
                "recommendation": interaction["recommendation"]
            }
        
        return {
            "drug1": drug1,
            "drug2": drug2,
            "has_interaction": False,
            "message": "No known interaction between these medications"
        }
    
    def check_allergy(self, drug: str, allergies: List[str]) -> Dict:
        """Check if drug is contraindicated due to allergy"""
        
        for allergy in allergies:
            if allergy in self.drug_allergies:
                related_drugs = self.drug_allergies[allergy]
                if drug in related_drugs:
                    return {
                        "drug": drug,
                        "allergy": allergy,
                        "is_contraindicated": True,
                        "severity": "HIGH",
                        "recommendation": f"Do not prescribe {drug}. Patient has known {allergy} allergy."
                    }
        
        return {
            "drug": drug,
            "is_contraindicated": False,
            "message": "No known allergy contraindication"
        }
    
    def get_dosage(self, drug: str, age: int, weight: float = None) -> Dict:
        """Get recommended dosage based on age and weight"""
        
        if drug not in self.drug_dosages:
            return {"error": f"Dosage information not available for {drug}"}
        
        dosage_info = self.drug_dosages[drug]
        
        if age < 18:
            if weight:
                if "child" in dosage_info and "kg" in dosage_info["child"]:
                    return {
                        "drug": drug,
                        "dosage": dosage_info["child"],
                        "note": "Weight-based dosing recommended"
                    }
            return {
                "drug": drug,
                "dosage": dosage_info.get("child", "Consult pediatrician for dosing"),
                "note": "Pediatric dosing"
            }
        else:
            return {
                "drug": drug,
                "dosage": dosage_info.get("adult", "Standard adult dosing"),
                "max_daily": dosage_info.get("max_daily", "Follow prescribing information")
            }
    
    def check_pregnancy_safety(self, drug: str, trimester: int) -> Dict:
        """Check drug safety during pregnancy"""
        
        pregnancy_unsafe = {
            "Warfarin": "Contraindicated - teratogenic",
            "ACE Inhibitors": "Contraindicated in 2nd/3rd trimester",
            "Statins": "Contraindicated",
            "NSAIDs": "Avoid in 3rd trimester",
            "Lithium": "Use with caution - monitor levels"
        }
        
        for unsafe_drug, reason in pregnancy_unsafe.items():
            if unsafe_drug in drug:
                return {
                    "drug": drug,
                    "trimester": trimester,
                    "is_safe": False,
                    "reason": reason,
                    "recommendation": "Avoid during pregnancy. Consult obstetrician."
                }
        
        return {
            "drug": drug,
            "trimester": trimester,
            "is_safe": True,
            "message": "Generally considered safe, but consult obstetrician"
        }

drug_checker = DrugChecker()