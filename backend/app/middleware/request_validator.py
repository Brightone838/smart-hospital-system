from fastapi import Request, HTTPException
from starlette.middleware.base import BaseHTTPMiddleware
import re

class RequestValidatorMiddleware(BaseHTTPMiddleware):
    """Validate incoming requests for security"""
    
    # Maximum request size in bytes (10MB)
    MAX_REQUEST_SIZE = 10 * 1024 * 1024
    
    # Blocked SQL injection patterns
    SQL_PATTERNS = [
        r"(\bSELECT\b.*\bFROM\b)",
        r"(\bINSERT\b.*\bINTO\b)",
        r"(\bUPDATE\b.*\bSET\b)",
        r"(\bDELETE\b.*\bFROM\b)",
        r"(\bDROP\b.*\bTABLE\b)",
        r"(\bUNION\b.*\bSELECT\b)",
        r"(--)",
        r"(;.*--)",
    ]
    
    # Blocked XSS patterns
    XSS_PATTERNS = [
        r"(<script.*?>.*?</script>)",
        r"(javascript:)",
        r"(onload=)",
        r"(onerror=)",
        r"(alert\()",
    ]
    
    async def dispatch(self, request: Request, call_next):
        # Check request size
        content_length = request.headers.get("content-length")
        if content_length and int(content_length) > self.MAX_REQUEST_SIZE:
            raise HTTPException(status_code=413, detail="Request too large")
        
        # Check for SQL injection in query parameters
        for param, value in request.query_params.items():
            if self._contains_malicious_pattern(str(value)):
                raise HTTPException(status_code=400, detail="Invalid characters in request")
        
        # Check for SQL injection in path parameters
        path_params = getattr(request, "path_params", {})
        for param, value in path_params.items():
            if self._contains_malicious_pattern(str(value)):
                raise HTTPException(status_code=400, detail="Invalid characters in request")
        
        # Process request
        response = await call_next(request)
        return response
    
    def _contains_malicious_pattern(self, text: str) -> bool:
        """Check if text contains malicious patterns"""
        text_lower = text.lower()
        
        # Check SQL injection
        for pattern in self.SQL_PATTERNS:
            if re.search(pattern, text_lower, re.IGNORECASE):
                return True
        
        # Check XSS
        for pattern in self.XSS_PATTERNS:
            if re.search(pattern, text_lower, re.IGNORECASE):
                return True
        
        # Check for unusual characters
        unusual_chars = ['\x00', '\x01', '\x1a', '%00', '%01']
        for char in unusual_chars:
            if char in text:
                return True
        
        return False