from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from typing import Optional
import json

from app.models import AuditLog

class AuditService:
    """Audit logging service for tracking all user actions"""
    
    @staticmethod
    def log(
        db: Session,
        user_id: int,
        action: str,
        resource: str,
        resource_id: Optional[str] = None,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
        details: Optional[dict] = None
    ) -> AuditLog:
        """Create an audit log entry"""
        
        audit = AuditLog(
            user_id=user_id,
            action=action,
            resource=resource,
            resource_id=resource_id,
            ip_address=ip_address,
            user_agent=user_agent,
            details=json.dumps(details) if details else None
        )
        
        db.add(audit)
        db.commit()
        db.refresh(audit)
        
        return audit
    
    @staticmethod
    def get_user_actions(
        db: Session,
        user_id: int,
        limit: int = 100,
        skip: int = 0
    ) -> list:
        """Get all actions for a specific user"""
        
        return db.query(AuditLog).filter(
            AuditLog.user_id == user_id
        ).order_by(
            AuditLog.timestamp.desc()
        ).offset(skip).limit(limit).all()
    
    @staticmethod
    def get_resource_history(
        db: Session,
        resource: str,
        resource_id: str,
        limit: int = 50
    ) -> list:
        """Get history of changes to a specific resource"""
        
        return db.query(AuditLog).filter(
            AuditLog.resource == resource,
            AuditLog.resource_id == resource_id
        ).order_by(
            AuditLog.timestamp.desc()
        ).limit(limit).all()
    
    @staticmethod
    def get_suspicious_activity(
        db: Session,
        hours: int = 24
    ) -> dict:
        """Get suspicious activity in last X hours"""
        
        cutoff = datetime.utcnow() - timedelta(hours=hours)
        
        # Failed login attempts
        failed_logins = db.query(AuditLog).filter(
            AuditLog.action == "LOGIN_FAILED",
            AuditLog.timestamp >= cutoff
        ).all()
        
        # Mass data access
        mass_access = db.query(AuditLog).filter(
            AuditLog.action.in_(["EXPORT_PATIENTS", "BULK_DOWNLOAD"]),
            AuditLog.timestamp >= cutoff
        ).all()
        
        # Unusual hour access (2 AM - 5 AM)
        unusual_hours = db.query(AuditLog).filter(
            AuditLog.timestamp >= cutoff
        ).all()
        
        unusual_hours = [log for log in unusual_hours 
                        if log.timestamp.hour >= 2 and log.timestamp.hour <= 5]
        
        return {
            "failed_logins": len(failed_logins),
            "failed_login_details": [{"user_id": l.user_id, "ip": l.ip_address} for l in failed_logins[:10]],
            "mass_access_attempts": len(mass_access),
            "unusual_hour_activity": len(unusual_hours)
        }
    
    @staticmethod
    def get_audit_summary(
        db: Session,
        days: int = 7
    ) -> dict:
        """Get summary of audit logs for reporting"""
        
        cutoff = datetime.utcnow() - timedelta(days=days)
        
        logs = db.query(AuditLog).filter(AuditLog.timestamp >= cutoff).all()
        
        action_counts = {}
        for log in logs:
            action_counts[log.action] = action_counts.get(log.action, 0) + 1
        
        return {
            "total_actions": len(logs),
            "unique_users": len(set(log.user_id for log in logs if log.user_id)),
            "action_breakdown": action_counts,
            "period_days": days
        }

audit_service = AuditService()