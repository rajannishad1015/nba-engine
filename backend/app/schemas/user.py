from typing import Optional
from datetime import datetime
from pydantic import BaseModel, EmailStr


class UserBase(BaseModel):
    phone: str
    email: EmailStr
    name: str
    kyc_status: str = "PENDING"
    credit_score: Optional[int] = 750
    salary_band: Optional[str] = None


class UserCreate(UserBase):
    mpin: Optional[str] = None


class UserResponse(UserBase):
    id: str
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True
