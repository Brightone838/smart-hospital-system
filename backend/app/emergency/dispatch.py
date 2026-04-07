from datetime import datetime
from typing import Dict, Optional
from .ambulance_tracker import ambulance_tracker, AmbulanceStatus
from .eta import eta_calculator

class DispatchService:
    def __init__(self):
        self.active_dispatches: Dict[int, Dict] = {}
        self.dispatch_counter = 1
    
    def dispatch_ambulance(self, patient_id: int, patient_name: str,
                          patient_phone: str, location_lat: float,
                          location_lon: float, symptoms: str,
                          priority: str = "emergency") -> Dict:
        """Dispatch nearest available ambulance to emergency location"""
        
        # Find nearest ambulance
        nearest = ambulance_tracker.get_nearest_ambulance(location_lat, location_lon)
        
        if not nearest:
            return {
                "success": False,
                "message": "No available ambulances at this time"
            }
        
        # Calculate ETA
        eta_result = eta_calculator.calculate_eta(
            nearest["latitude"], nearest["longitude"],
            location_lat, location_lon
        )
        
        # Update ambulance status
        ambulance_tracker.update_status(
            nearest["id"], 
            AmbulanceStatus.EN_ROUTE,
            patient_id
        )
        
        # Create dispatch record
        dispatch_id = self.dispatch_counter
        self.dispatch_counter += 1
        
        dispatch = {
            "dispatch_id": dispatch_id,
            "ambulance_id": nearest["id"],
            "ambulance_vehicle": nearest["vehicle_number"],
            "driver_name": nearest["driver_name"],
            "driver_phone": nearest["driver_phone"],
            "patient_id": patient_id,
            "patient_name": patient_name,
            "patient_phone": patient_phone,
            "location": {"lat": location_lat, "lon": location_lon},
            "symptoms": symptoms,
            "priority": priority,
            "eta_minutes": eta_result["eta_minutes"],
            "distance_km": eta_result["distance_km"],
            "dispatched_at": datetime.now().isoformat(),
            "status": "dispatched"
        }
        
        self.active_dispatches[dispatch_id] = dispatch
        
        return {
            "success": True,
            "dispatch_id": dispatch_id,
            "ambulance": nearest,
            "eta_minutes": eta_result["eta_minutes"],
            "distance_km": eta_result["distance_km"],
            "message": f"Ambulance {nearest['vehicle_number']} dispatched. ETA: {eta_result['eta_minutes']} minutes"
        }
    
    def get_active_dispatch(self, dispatch_id: int) -> Optional[Dict]:
        """Get active dispatch by ID"""
        return self.active_dispatches.get(dispatch_id)
    
    def get_all_active_dispatches(self) -> list:
        """Get all active dispatches"""
        return list(self.active_dispatches.values())
    
    def update_dispatch_status(self, dispatch_id: int, status: str) -> Dict:
        """Update dispatch status"""
        dispatch = self.active_dispatches.get(dispatch_id)
        if not dispatch:
            return {"error": "Dispatch not found"}
        
        dispatch["status"] = status
        if status == "completed":
            # Free up ambulance
            ambulance_tracker.update_status(dispatch["ambulance_id"], AmbulanceStatus.AVAILABLE)
        
        return dispatch
    
    def cancel_dispatch(self, dispatch_id: int, reason: str) -> Dict:
        """Cancel active dispatch"""
        dispatch = self.active_dispatches.get(dispatch_id)
        if not dispatch:
            return {"error": "Dispatch not found"}
        
        dispatch["status"] = "cancelled"
        dispatch["cancellation_reason"] = reason
        dispatch["cancelled_at"] = datetime.now().isoformat()
        
        # Free up ambulance
        ambulance_tracker.update_status(dispatch["ambulance_id"], AmbulanceStatus.AVAILABLE)
        
        return {"success": True, "message": f"Dispatch {dispatch_id} cancelled"}

dispatch_service = DispatchService()