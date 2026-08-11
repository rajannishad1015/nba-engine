from typing import List, Callable
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from app.core.security import decode_access_token

security = HTTPBearer()


class RBACPermission:
    def __init__(self, module: str, required_level: str = "VIEW"):
        self.module = module
        self.required_level = required_level

    def __call__(self, credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
        token = credentials.credentials
        payload = decode_access_token(token)
        if not payload:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired authorization token",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        user_role = payload.get("role_name", "")
        if not user_role:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="User role information missing in authentication context"
            )

        if user_role == "SUPER_ADMIN":
            return payload

        # Role permission checks according to PRD Section 18
        permissions_matrix = {
            "MARKETING_MANAGER": {
                "Customer 360": ["VIEW"],
                "NBA Dashboard": ["FULL", "VIEW"],
                "Campaign Manager": ["CREATE_EDIT", "VIEW"],
                "Campaign Approval": ["REQUEST"],
                "Segment Builder": ["FULL", "CREATE_EDIT", "VIEW"],
                "Analytics/Reports": ["FULL", "VIEW"]
            },
            "DATA_ANALYST": {
                "Customer 360": ["VIEW"],
                "NBA Dashboard": ["VIEW"],
                "Campaign Manager": ["VIEW"],
                "Model Monitoring": ["FULL", "VIEW"],
                "Segment Builder": ["VIEW"],
                "Analytics/Reports": ["FULL", "VIEW"]
            },
            "RELATIONSHIP_MANAGER": {
                "Customer 360": ["VIEW"],
                "NBA Dashboard": ["VIEW"],
                "Analytics/Reports": ["VIEW"]
            },
            "SUPPORT_VIEWER": {
                "Customer 360": ["VIEW"],
                "NBA Dashboard": ["VIEW"],
                "Analytics/Reports": ["VIEW"]
            }
        }

        role_perms = permissions_matrix.get(user_role, {})
        allowed_levels = role_perms.get(self.module, [])

        if self.required_level not in allowed_levels and "FULL" not in allowed_levels:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Role '{user_role}' does not have '{self.required_level}' access to module '{self.module}'"
            )

        return payload


def get_current_user_payload(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    payload = decode_access_token(credentials.credentials)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token"
        )
    return payload
