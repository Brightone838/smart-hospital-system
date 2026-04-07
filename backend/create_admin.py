import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal, create_tables
from app.models import User
from app.security.auth import get_password_hash
from app.config import settings

def create_admin():
    create_tables()
    db = SessionLocal()
    
    # Check if admin exists
    existing_admin = db.query(User).filter(User.role == "admin").first()
    if existing_admin:
        print("Admin user already exists!")
        return
    
    admin = User(
        email=settings.ADMIN_EMAIL,
        phone=settings.ADMIN_PHONE,
        full_name="System Administrator",
        role="admin",
        hashed_password=get_password_hash(settings.ADMIN_PASSWORD),
        is_active=True,
        is_verified=True
    )
    
    db.add(admin)
    db.commit()
    
    print(f"✅ Admin user created!")
    print(f"   Phone: {settings.ADMIN_PHONE}")
    print(f"   Password: {settings.ADMIN_PASSWORD}")
    print(f"   Role: Admin")

if __name__ == "__main__":
    create_admin()