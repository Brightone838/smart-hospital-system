from pydantic_settings import BaseSettings
from typing import Optional
import os
from dotenv import load_dotenv

# Force load .env
load_dotenv()

class Settings(BaseSettings):
    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", "postgresql://postgres:Bright123@localhost:5432/hospital_db")
    
    # Security - MUST match exactly with .env
    SECRET_KEY: str = os.getenv("SECRET_KEY", "hospital_system_super_secret_key_2026_365_days_expiry")
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRY_DAYS: int = 365
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 525600
    
    # 2FA
    TWO_FACTOR_ISSUER: str = "SmartHospital"
    
    # Environment
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")
    DEBUG: bool = True
    
    # Rate Limiting
    RATE_LIMIT_ATTEMPTS: int = 5
    RATE_LIMIT_WINDOW_MINUTES: int = 5
    
    # Admin
    ADMIN_EMAIL: str = os.getenv("ADMIN_EMAIL", "admin@smarthospital.com")
    ADMIN_PHONE: str = os.getenv("ADMIN_PHONE", "254700000000")
    ADMIN_PASSWORD: str = os.getenv("ADMIN_PASSWORD", "Admin@Secure123!")
    
    # Africa's Talking
    AFRICASTALKING_API_KEY: Optional[str] = None
    AFRICASTALKING_USERNAME: str = "sandbox"
    AFRICASTALKING_SENDER_ID: str = "SMARTHOSP"
    
    # SHA
    SHA_API_URL: Optional[str] = None
    SHA_API_KEY: Optional[str] = None
    SHA_CLIENT_ID: Optional[str] = None
    SHA_CLIENT_SECRET: Optional[str] = None
    
    # eCitizen
    ECITIZEN_API_URL: Optional[str] = None
    ECITIZEN_API_KEY: Optional[str] = None
    ECITIZEN_USERNAME: Optional[str] = None
    ECITIZEN_PASSWORD: Optional[str] = None
    
    # DHIS2
    DHIS2_URL: Optional[str] = None
    DHIS2_USERNAME: Optional[str] = None
    DHIS2_PASSWORD: Optional[str] = None
    DHIS2_API_KEY: Optional[str] = None
    
    # Google Maps
    GOOGLE_MAPS_API_KEY: Optional[str] = None
    
    # OpenAI
    OPENAI_API_KEY: Optional[str] = None
    
    # Redis
    REDIS_URL: str = "redis://localhost:6379"
    
    # Backup
    BACKUP_PATH: str = "/backups"
    BACKUP_SCHEDULE: str = "0 2 * * *"
    BACKUP_RETENTION_DAYS: int = 30
    
    # Feature Flags
    ENABLE_SMS: bool = True
    ENABLE_USSD: bool = True
    ENABLE_2FA: bool = True
    ENABLE_SHA: bool = False
    ENABLE_DHIS2: bool = False
    ENABLE_ECITIZEN: bool = False
    ENABLE_TELEMEDICINE: bool = False
    ENABLE_WEARABLE: bool = False
    
    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()

# Print confirmation
print(f"✅ Config loaded - SECRET_KEY: {settings.SECRET_KEY[:20]}...")
print(f"✅ JWT_EXPIRY_DAYS: {settings.JWT_EXPIRY_DAYS} days")
print(f"✅ ENVIRONMENT: {settings.ENVIRONMENT}")