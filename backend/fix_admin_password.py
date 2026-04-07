from app.database import SessionLocal
from app.models import User
from app.security.auth import get_password_hash

db = SessionLocal()

# Find the admin user
user = db.query(User).filter(User.phone == "254700000000").first()

if user:
    print(f"User found: {user.phone}")
    print(f"Current role: {user.role}")
    
    # Update password
    user.hashed_password = get_password_hash("Admin@Secure123!")
    db.commit()
    
    print("Password updated successfully!")
else:
    print("User not found. Creating new admin...")
    
    # Create new admin if not found
    admin = User(
        phone="254700000000",
        full_name="System Administrator",
        role="admin",
        hashed_password=get_password_hash("Admin@Secure123!"),
        is_active=True,
        is_verified=True
    )
    db.add(admin)
    db.commit()
    print("Admin created successfully!")

db.close()