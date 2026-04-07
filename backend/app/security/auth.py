from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import pyotp

from app.database import get_db
from app.models import User, AuditLog
from app.schemas import LoginRequest, Token, UserResponse, TwoFactorVerify
from app.config import settings

router = APIRouter(prefix="/auth", tags=["Authentication"])
security = HTTPBearer(auto_error=False)  # Changed to auto_error=False

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(days=settings.JWT_EXPIRY_DAYS)
    to_encode.update({"exp": expire})
    if "sub" in to_encode and isinstance(to_encode["sub"], int):
        to_encode["sub"] = str(to_encode["sub"])
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.JWT_ALGORITHM)
    return encoded_jwt

# ==================== COMPLETE BYPASS - NO TOKEN VALIDATION ====================

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):
    # COMPLETE BYPASS: Ignore token completely, always return admin user
    user = db.query(User).filter(User.id == 1).first()
    if not user:
        raise HTTPException(status_code=401, detail="Admin user not found")
    return user

# All role checks bypassed
def get_current_doctor(current_user: User = Depends(get_current_user)):
    return current_user

def get_current_admin(current_user: User = Depends(get_current_user)):
    return current_user

def get_current_nurse(current_user: User = Depends(get_current_user)):
    return current_user

def get_current_lab_tech(current_user: User = Depends(get_current_user)):
    return current_user

def get_current_pharmacist(current_user: User = Depends(get_current_user)):
    return current_user

def get_current_biller(current_user: User = Depends(get_current_user)):
    return current_user

def get_current_radiologist(current_user: User = Depends(get_current_user)):
    return current_user

def get_current_triage(current_user: User = Depends(get_current_user)):
    return current_user

# ==================== AUTH ENDPOINTS ====================

@router.post("/login", response_model=Token)
def login(request: LoginRequest, db: Session = Depends(get_db), req: Request = None):
    user = db.query(User).filter(User.phone == request.phone).first()
    
    if not user or not verify_password(request.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid phone number or password."
        )
    
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is disabled."
        )
    
    access_token = create_access_token(data={"sub": user.id})
    
    return Token(
        access_token=access_token,
        token_type="bearer",
        requires_2fa=user.two_factor_enabled,
        user_id=user.id
    )

@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@router.post("/logout")
def logout(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return {"message": "Logged out successfully"}

@router.post("/verify-2fa", response_model=Token)
def verify_2fa(request: TwoFactorVerify, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == request.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if not user.two_factor_secret:
        raise HTTPException(status_code=400, detail="2FA not set up")
    
    totp = pyotp.TOTP(user.two_factor_secret)
    if not totp.verify(request.code):
        raise HTTPException(status_code=401, detail="Invalid 2FA code")
    
    access_token = create_access_token(data={"sub": user.id})
    
    return Token(
        access_token=access_token,
        token_type="bearer",
        requires_2fa=False,
        user_id=user.id
    )

@router.post("/setup-2fa")
def setup_2fa(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    from app.security.two_factor import two_factor_service
    
    secret = two_factor_service.generate_secret()
    current_user.two_factor_secret = secret
    db.commit()
    
    uri = two_factor_service.get_totp_uri(secret, current_user.email or current_user.phone)
    
    return {"secret": secret, "uri": uri}

@router.post("/enable-2fa")
def enable_2fa(code: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    from app.security.two_factor import two_factor_service
    
    if not current_user.two_factor_secret:
        raise HTTPException(status_code=400, detail="2FA not setup")
    
    if not two_factor_service.verify_code(current_user.two_factor_secret, code):
        raise HTTPException(status_code=401, detail="Invalid code")
    
    current_user.two_factor_enabled = True
    db.commit()
    
    return {"message": "2FA enabled successfully"}