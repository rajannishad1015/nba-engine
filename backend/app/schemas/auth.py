from typing import Optional
from pydantic import BaseModel, EmailStr, Field


class OTPRequest(BaseModel):
    phone: str = Field(..., description="Mobile phone number with country code")


class OTPVerify(BaseModel):
    phone: str = Field(..., description="Mobile phone number")
    otp: str = Field(..., description="6-digit OTP code")


class AdminLoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: Optional[dict] = None


class KYCVerifyRequest(BaseModel):
    pan: str = Field(..., description="10-character PAN number")
    aadhaar: str = Field(..., description="12-digit Aadhaar number")
    selfie_image_base64: Optional[str] = None


class SetMPINRequest(BaseModel):
    mpin: str = Field(..., min_length=4, max_length=6, description="4 or 6 digit transaction MPIN")
