from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from datetime import datetime

from app.database import get_db
from app.models import User, AuditLog
from app.security.auth import get_current_user, get_current_admin
from app.security.audit import audit_service
from app.security.ip_blocking import ip_blocking_service
from app.security.scam_detector import scam_detector

router = APIRouter(prefix="/security", tags=["Security"])

@router.get("/audit/logs")
def get_audit_logs(
    limit: int = 100,
    skip: int = 0,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    logs = db.query(AuditLog).order_by(
        AuditLog.timestamp.desc()
    ).offset(skip).limit(limit).all()
    return logs

@router.get("/audit/summary")
def get_audit_summary(
    days: int = 7,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    return audit_service.get_audit_summary(db, days)

@router.get("/audit/suspicious")
def get_suspicious_activity(
    hours: int = 24,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    return audit_service.get_suspicious_activity(db, hours)

@router.get("/ip/blocked")
def get_blocked_ips(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    return ip_blocking_service.get_blocked_ips(db)

@router.post("/ip/block")
def block_ip(
    ip_address: str,
    reason: str = "Manual block by admin",
    minutes: int = 60,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    return ip_blocking_service.block_ip(db, ip_address, reason, minutes)

@router.post("/ip/unblock")
def unblock_ip(
    ip_address: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    return ip_blocking_service.unblock_ip(db, ip_address)

@router.post("/scam/analyze")
def analyze_message(
    message: str,
    sender: str = "unknown",
    current_user: User = Depends(get_current_user)
):
    return scam_detector.analyze_message(message, sender)

@router.get("/scam/notice")
def get_security_notice():
    return {"notice": scam_detector.generate_security_notice()}

@router.get("/audit/user/{user_id}")
def get_user_audit(
    user_id: int,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    return audit_service.get_user_actions(db, user_id, limit)