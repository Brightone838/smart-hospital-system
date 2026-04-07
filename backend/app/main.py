from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import logging

from app.database import create_tables
from app.api import auth, patients, queue
from app.api import maternal, vaccinations, communication
from app.api import security, appointments, clinical, emergency
from app.api import analytics, ai
from app.config import settings

# Import middleware
from app.middleware.rate_limit import RateLimitMiddleware
from app.middleware.security_headers import SecurityHeadersMiddleware
from app.middleware.request_validator import RequestValidatorMiddleware
from app.middleware.logging_middleware import LoggingMiddleware

# Configure logging
logging.basicConfig(
    level=logging.INFO if not settings.DEBUG else logging.DEBUG,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("Starting Smart Hospital System...")
    create_tables()
    logger.info("Database tables created/verified")
    yield
    # Shutdown
    logger.info("Shutting down...")

app = FastAPI(
    title="Smart Hospital Management System",
    description="AI-Powered Hospital Queue + Triage System | Maternal & Child Health | Vaccinations | SMS | Security | Appointments | Emergency | Clinical | Analytics | AI Services",
    version="2.0.0",
    lifespan=lifespan
)

# Add middleware (order matters - they execute in this order)
app.add_middleware(RateLimitMiddleware, requests_per_minute=60, block_duration_minutes=15)
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(RequestValidatorMiddleware)
app.add_middleware(LoggingMiddleware)

# CORS middleware (FastAPI's built-in)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8080",
        "http://127.0.0.1:8080",
        "*"
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allow_headers=["*"],
    expose_headers=["*"],
)

# Include all routers
app.include_router(auth.router)
app.include_router(patients.router)
app.include_router(queue.router)
app.include_router(maternal.router)
app.include_router(vaccinations.router)
app.include_router(communication.router)
app.include_router(security.router)
app.include_router(appointments.router)
app.include_router(clinical.router)
app.include_router(emergency.router)
app.include_router(analytics.router)
app.include_router(ai.router)

@app.get("/")
async def root():
    return {
        "message": "Smart Hospital Management System",
        "status": "running",
        "version": "2.0.0",
        "features": [
            "AI Triage",
            "Priority Queue",
            "Patient Registration",
            "JWT Authentication",
            "2FA Ready",
            "Maternal Health",
            "Child Vaccination (Kenya Schedule)",
            "SMS Communication",
            "USSD Menu",
            "Security Hardening",
            "Audit Logging",
            "IP Blocking",
            "Scam Detection",
            "Appointment Booking",
            "Doctor Schedules",
            "Lab Results",
            "Pharmacy",
            "Emergency Dispatch",
            "Ambulance Tracking",
            "Childbirth Services",
            "Growth Monitoring",
            "High Risk Pregnancy",
            "Postnatal Care",
            "Ultrasound Tracking",
            "Analytics Dashboard",
            "Forecasting",
            "Outbreak Detection",
            "Drug Interaction Checker",
            "AI Disease Prediction"
        ]
    }

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "environment": settings.ENVIRONMENT,
        "version": "2.0.0"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8080,
        reload=settings.DEBUG
    )