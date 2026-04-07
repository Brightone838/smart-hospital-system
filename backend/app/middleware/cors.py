from fastapi.middleware.cors import CORSMiddleware

class CORSMiddlewareConfig:
    """CORS configuration for the application"""
    
    @staticmethod
    def get_config():
        return {
            "allow_origins": [
                "http://localhost:3000",
                "http://127.0.0.1:3000",
                "http://localhost:8080",
                "http://127.0.0.1:8080",
                "https://*.smarthospital.com"
            ],
            "allow_credentials": True,
            "allow_methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
            "allow_headers": ["*"],
            "expose_headers": ["*"],
            "max_age": 3600
        }