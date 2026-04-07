from datetime import datetime, timedelta
from typing import Dict, List, Optional
from dataclasses import dataclass
from enum import Enum

class AmbulanceStatus(str, Enum):
    AVAILABLE = "available"
    EN_ROUTE = "en_route"
    ON_SCENE = "on_scene"
    TRANSPORTING = "transporting"
    AT_HOSPITAL = "at_hospital"
    OFF_DUTY = "off_duty"

@dataclass
class Ambulance:
    id: int
    vehicle_number: str
    driver_name: str
    driver_phone: str
    latitude: float
    longitude: float
    status: AmbulanceStatus
    current_patient_id: Optional[int] = None
    destination_hospital: Optional[str] = None
    eta_minutes: Optional[int] = None
    last_update: datetime = None

class AmbulanceTracker:
    def __init__(self):
        self.ambulances: Dict[int, Ambulance] = {}
        self._init_mock_ambulances()
    
    def _init_mock_ambulances(self):
        """Initialize mock ambulance data"""
        mock_ambulances = [
            Ambulance(1, "AMB-001", "John Driver", "254711223344", 
                     -1.286389, 36.817223, AmbulanceStatus.AVAILABLE),
            Ambulance(2, "AMB-002", "Peter Omondi", "254722334455",
                     -1.292222, 36.821111, AmbulanceStatus.AVAILABLE),
            Ambulance(3, "AMB-003", "Mary Wanjiku", "254733445566",
                     -1.280000, 36.810000, AmbulanceStatus.EN_ROUTE),
        ]
        for amb in mock_ambulances:
            amb.last_update = datetime.now()
            self.ambulances[amb.id] = amb
    
    def get_all_ambulances(self) -> List[Dict]:
        """Get all ambulances with current status"""
        return [self._to_dict(amb) for amb in self.ambulances.values()]
    
    def get_ambulance(self, ambulance_id: int) -> Optional[Dict]:
        """Get specific ambulance by ID"""
        amb = self.ambulances.get(ambulance_id)
        return self._to_dict(amb) if amb else None
    
    def update_location(self, ambulance_id: int, latitude: float, longitude: float) -> Dict:
        """Update ambulance GPS location"""
        amb = self.ambulances.get(ambulance_id)
        if not amb:
            return {"error": "Ambulance not found"}
        
        amb.latitude = latitude
        amb.longitude = longitude
        amb.last_update = datetime.now()
        
        return self._to_dict(amb)
    
    def update_status(self, ambulance_id: int, status: AmbulanceStatus, 
                      patient_id: Optional[int] = None) -> Dict:
        """Update ambulance status"""
        amb = self.ambulances.get(ambulance_id)
        if not amb:
            return {"error": "Ambulance not found"}
        
        amb.status = status
        if patient_id:
            amb.current_patient_id = patient_id
        if status == AmbulanceStatus.AVAILABLE:
            amb.current_patient_id = None
            amb.destination_hospital = None
        
        amb.last_update = datetime.now()
        return self._to_dict(amb)
    
    def get_nearest_ambulance(self, latitude: float, longitude: float) -> Optional[Dict]:
        """Find nearest available ambulance"""
        import math
        
        nearest = None
        min_distance = float('inf')
        
        for amb in self.ambulances.values():
            if amb.status == AmbulanceStatus.AVAILABLE:
                distance = self._calculate_distance(
                    latitude, longitude, amb.latitude, amb.longitude
                )
                if distance < min_distance:
                    min_distance = distance
                    nearest = amb
        
        if nearest:
            return self._to_dict(nearest)
        return None
    
    def _calculate_distance(self, lat1: float, lon1: float, 
                            lat2: float, lon2: float) -> float:
        """Calculate distance between two points in km (Haversine formula)"""
        import math
        R = 6371  # Earth's radius in km
        
        lat1_rad = math.radians(lat1)
        lat2_rad = math.radians(lat2)
        delta_lat = math.radians(lat2 - lat1)
        delta_lon = math.radians(lon2 - lon1)
        
        a = math.sin(delta_lat/2)**2 + math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(delta_lon/2)**2
        c = 2 * math.asin(math.sqrt(a))
        
        return R * c
    
    def _to_dict(self, amb: Ambulance) -> Dict:
        return {
            "id": amb.id,
            "vehicle_number": amb.vehicle_number,
            "driver_name": amb.driver_name,
            "driver_phone": amb.driver_phone,
            "latitude": amb.latitude,
            "longitude": amb.longitude,
            "status": amb.status.value,
            "current_patient_id": amb.current_patient_id,
            "destination_hospital": amb.destination_hospital,
            "eta_minutes": amb.eta_minutes,
            "last_update": amb.last_update.isoformat() if amb.last_update else None
        }

ambulance_tracker = AmbulanceTracker()