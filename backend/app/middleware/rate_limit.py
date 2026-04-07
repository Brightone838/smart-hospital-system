from fastapi import Request, HTTPException
from starlette.middleware.base import BaseHTTPMiddleware
from collections import defaultdict
from datetime import datetime, timedelta
import time

class RateLimitMiddleware(BaseHTTPMiddleware):
    """Rate limiting middleware to prevent brute force attacks"""
    
    def __init__(self, app, requests_per_minute: int = 60, block_duration_minutes: int = 15):
        super().__init__(app)
        self.requests_per_minute = requests_per_minute
        self.block_duration_minutes = block_duration_minutes
        self.request_counts = defaultdict(list)
        self.blocked_ips = {}
    
    async def dispatch(self, request: Request, call_next):
        client_ip = request.client.host if request.client else "unknown"
        
        # Check if IP is blocked
        if client_ip in self.blocked_ips:
            block_until = self.blocked_ips[client_ip]
            if datetime.now() < block_until:
                raise HTTPException(
                    status_code=429,
                    detail=f"Too many requests. IP blocked until {block_until.strftime('%H:%M:%S')}"
                )
            else:
                del self.blocked_ips[client_ip]
        
        # Clean old requests
        now = datetime.now()
        cutoff = now - timedelta(minutes=1)
        self.request_counts[client_ip] = [
            req_time for req_time in self.request_counts[client_ip] 
            if req_time > cutoff
        ]
        
        # Check rate limit
        if len(self.request_counts[client_ip]) >= self.requests_per_minute:
            self.blocked_ips[client_ip] = now + timedelta(minutes=self.block_duration_minutes)
            raise HTTPException(
                status_code=429,
                detail=f"Rate limit exceeded. IP blocked for {self.block_duration_minutes} minutes"
            )
        
        # Record request
        self.request_counts[client_ip].append(now)
        
        # Process request
        response = await call_next(request)
        
        # Add rate limit headers
        response.headers["X-RateLimit-Limit"] = str(self.requests_per_minute)
        response.headers["X-RateLimit-Remaining"] = str(self.requests_per_minute - len(self.request_counts[client_ip]))
        response.headers["X-RateLimit-Reset"] = str(60 - (now - cutoff).total_seconds())
        
        return response