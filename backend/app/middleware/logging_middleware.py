from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
import time
import logging

logger = logging.getLogger(__name__)

class LoggingMiddleware(BaseHTTPMiddleware):
    """Log all requests and responses"""
    
    async def dispatch(self, request: Request, call_next):
        start_time = time.time()
        
        # Log request
        logger.info(f"REQUEST: {request.method} {request.url.path} from {request.client.host if request.client else 'unknown'}")
        
        # Process request
        response = await call_next(request)
        
        # Calculate duration
        duration = (time.time() - start_time) * 1000
        
        # Log response
        logger.info(f"RESPONSE: {request.method} {request.url.path} - {response.status_code} - {duration:.2f}ms")
        
        # Add response time header
        response.headers["X-Response-Time"] = f"{duration:.2f}ms"
        
        return response