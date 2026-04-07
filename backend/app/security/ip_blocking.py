from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from typing import Optional
import os

from app.models import BlockedIP, LoginAttempt, User

class IPBlockingService:
    """IP blocking service for rate limiting and security"""
    
    def __init__(self):
        self.max_attempts = int(os.getenv("RATE_LIMIT_ATTEMPTS", 5))
        self.block_minutes = int(os.getenv("RATE_LIMIT_WINDOW_MINUTES", 15))
    
    def record_failed_attempt(self, db: Session, ip_address: str, phone: Optional[str] = None) -> dict:
        """Record a failed login attempt from an IP"""
        
        # Check if IP is already blocked
        blocked = db.query(BlockedIP).filter(
            BlockedIP.ip_address == ip_address,
            BlockedIP.is_active == True,
            BlockedIP.blocked_until > datetime.utcnow()
        ).first()
        
        if blocked:
            return {"blocked": True, "reason": blocked.reason, "until": blocked.blocked_until}
        
        # Count recent attempts
        recent_attempts = db.query(LoginAttempt).filter(
            LoginAttempt.ip_address == ip_address,
            LoginAttempt.timestamp > datetime.utcnow() - timedelta(minutes=self.block_minutes)
        ).count()
        
        # Record this attempt
        attempt = LoginAttempt(
            ip_address=ip_address,
            phone=phone,
            success=False,
            timestamp=datetime.utcnow()
        )
        db.add(attempt)
        db.commit()
        
        # Check if should block
        if recent_attempts + 1 >= self.max_attempts:
            return self.block_ip(db, ip_address, f"Too many failed attempts ({self.max_attempts} in {self.block_minutes} minutes)")
        
        return {
            "blocked": False,
            "remaining_attempts": self.max_attempts - (recent_attempts + 1)
        }
    
    def record_successful_attempt(self, db: Session, ip_address: str, phone: str, user_id: int) -> None:
        """Record a successful login attempt"""
        
        attempt = LoginAttempt(
            ip_address=ip_address,
            phone=phone,
            user_id=user_id,
            success=True,
            timestamp=datetime.utcnow()
        )
        db.add(attempt)
        db.commit()
        
        # Clear old failed attempts for this IP
        db.query(LoginAttempt).filter(
            LoginAttempt.ip_address == ip_address,
            LoginAttempt.success == False,
            LoginAttempt.timestamp < datetime.utcnow() - timedelta(hours=1)
        ).delete()
        db.commit()
    
    def block_ip(
        self,
        db: Session,
        ip_address: str,
        reason: str,
        minutes: Optional[int] = None
    ) -> dict:
        """Block an IP address"""
        
        block_minutes = minutes or self.block_minutes
        blocked_until = datetime.utcnow() + timedelta(minutes=block_minutes)
        
        # Check if already blocked
        existing = db.query(BlockedIP).filter(
            BlockedIP.ip_address == ip_address,
            BlockedIP.is_active == True
        ).first()
        
        if existing:
            existing.blocked_until = blocked_until
            existing.reason = reason
            existing.updated_at = datetime.utcnow()
        else:
            blocked = BlockedIP(
                ip_address=ip_address,
                reason=reason,
                blocked_until=blocked_until,
                is_active=True
            )
            db.add(blocked)
        
        db.commit()
        
        return {
            "blocked": True,
            "ip": ip_address,
            "reason": reason,
            "until": blocked_until,
            "minutes": block_minutes
        }
    
    def unblock_ip(self, db: Session, ip_address: str) -> dict:
        """Unblock an IP address"""
        
        blocked = db.query(BlockedIP).filter(
            BlockedIP.ip_address == ip_address,
            BlockedIP.is_active == True
        ).first()
        
        if blocked:
            blocked.is_active = False
            db.commit()
            return {"unblocked": True, "ip": ip_address}
        
        return {"unblocked": False, "message": "IP not found or already unblocked"}
    
    def is_ip_blocked(self, db: Session, ip_address: str) -> bool:
        """Check if an IP is currently blocked"""
        
        blocked = db.query(BlockedIP).filter(
            BlockedIP.ip_address == ip_address,
            BlockedIP.is_active == True,
            BlockedIP.blocked_until > datetime.utcnow()
        ).first()
        
        return blocked is not None
    
    def get_blocked_ips(self, db: Session, limit: int = 50) -> list:
        """Get list of currently blocked IPs"""
        
        return db.query(BlockedIP).filter(
            BlockedIP.is_active == True,
            BlockedIP.blocked_until > datetime.utcnow()
        ).order_by(
            BlockedIP.blocked_until.desc()
        ).limit(limit).all()

ip_blocking_service = IPBlockingService()