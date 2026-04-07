import math
from datetime import datetime, timedelta
from typing import Dict, Optional

class ETACalculator:
    def __init__(self):
        # Average speeds in km/h based on traffic conditions
        self.speeds = {
            "clear": 40,
            "moderate": 25,
            "heavy": 15,
            "emergency": 60  # Emergency vehicles with lights/sirens
        }
    
    def calculate_eta(self, from_lat: float, from_lon: float,
                     to_lat: float, to_lon: float,
                     traffic_condition: str = "moderate",
                     is_emergency: bool = True) -> Dict:
        """Calculate ETA with traffic consideration"""
        
        # Calculate distance
        distance = self._calculate_distance(from_lat, from_lon, to_lat, to_lon)
        
        # Determine speed
        if is_emergency:
            speed = self.speeds["emergency"]
        else:
            speed = self.speeds.get(traffic_condition, self.speeds["moderate"])
        
        # Calculate time
        eta_hours = distance / speed
        eta_minutes = round(eta_hours * 60)
        
        # Calculate arrival time
        arrival_time = datetime.now() + timedelta(minutes=eta_minutes)
        
        return {
            "distance_km": round(distance, 2),
            "eta_minutes": eta_minutes,
            "arrival_time": arrival_time.isoformat(),
            "traffic_condition": traffic_condition,
            "is_emergency": is_emergency,
            "estimated_speed_kmh": speed
        }
    
    def _calculate_distance(self, lat1: float, lon1: float,
                           lat2: float, lon2: float) -> float:
        """Calculate distance between two points in km (Haversine formula)"""
        R = 6371  # Earth's radius in km
        
        lat1_rad = math.radians(lat1)
        lat2_rad = math.radians(lat2)
        delta_lat = math.radians(lat2 - lat1)
        delta_lon = math.radians(lon2 - lon1)
        
        a = math.sin(delta_lat/2)**2 + math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(delta_lon/2)**2
        c = 2 * math.asin(math.sqrt(a))
        
        return R * c
    
    def get_traffic_condition(self, hour: int) -> str:
        """Get typical traffic condition based on hour"""
        if 7 <= hour <= 9 or 16 <= hour <= 19:
            return "heavy"
        elif 10 <= hour <= 15:
            return "moderate"
        else:
            return "clear"

eta_calculator = ETACalculator()