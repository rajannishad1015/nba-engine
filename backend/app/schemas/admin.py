from typing import Optional
from datetime import datetime
from pydantic import BaseModel, EmailStr


class RolePermissionResponse(BaseModel):
    id: str
    role_name: str
    module: str
    permission_level: str

    class Config:
        from_attributes = True


class AdminUserBase(BaseModel):
    name: str
    email: EmailStr
    role_id: Optional[str] = None
    status: str = "ACTIVE"


class AdminUserCreate(AdminUserBase):
    password: str


class AdminUserResponse(AdminUserBase):
    id: str
    role_name: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True
