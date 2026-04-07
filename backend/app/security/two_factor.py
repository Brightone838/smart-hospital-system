import pyotp
import qrcode
from io import BytesIO
import base64
from typing import Tuple, Optional
import secrets

class TwoFactorService:
    """Two-Factor Authentication Service"""
    
    def __init__(self):
        self.issuer_name = "SmartHospital"
    
    def generate_secret(self) -> str:
        return pyotp.random_base32()
    
    def get_totp_uri(self, secret: str, email: str) -> str:
        totp = pyotp.TOTP(secret)
        return totp.provisioning_uri(name=email, issuer_name=self.issuer_name)
    
    def generate_qr_code(self, secret: str, email: str) -> str:
        uri = self.get_totp_uri(secret, email)
        
        qr = qrcode.QRCode(version=1, box_size=10, border=5)
        qr.add_data(uri)
        qr.make(fit=True)
        
        img = qr.make_image(fill_color="black", back_color="white")
        
        buffered = BytesIO()
        img.save(buffered, format="PNG")
        img_str = base64.b64encode(buffered.getvalue()).decode()
        
        return f"data:image/png;base64,{img_str}"
    
    def verify_code(self, secret: str, code: str) -> bool:
        totp = pyotp.TOTP(secret)
        return totp.verify(code)
    
    def generate_backup_codes(self, count: int = 8) -> list:
        codes = []
        for _ in range(count):
            code = secrets.token_hex(4).upper()
            codes.append(code)
        return codes
    
    def verify_backup_code(self, code: str, stored_codes: list) -> Tuple[bool, Optional[list]]:
        if code in stored_codes:
            stored_codes.remove(code)
            return True, stored_codes
        return False, stored_codes

two_factor_service = TwoFactorService()