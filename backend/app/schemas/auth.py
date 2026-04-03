from pydantic import BaseModel, EmailStr, Field


class ForgotPassword(BaseModel):
    """Schema for forgot password request."""
    email: EmailStr


class VerifyOTP(BaseModel):
    """Schema for OTP verification."""
    email: EmailStr
    otp: str = Field(..., min_length=6, max_length=6)
    new_password: str = Field(..., min_length=8, max_length=100)
