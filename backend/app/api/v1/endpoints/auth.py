from datetime import timedelta
from typing import Any, Dict
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.database import get_db
from app.core.security import (
    create_access_token,
    generate_otp,
    get_password_hash,
    verify_password,
    decode_access_token
)
from app.core.rbac import get_current_user_payload
from app.models.user import User
from app.models.admin_user import AdminUser
from app.models.role import RolePermission
from app.schemas.auth import (
    OTPRequest,
    OTPVerify,
    AdminLoginRequest,
    TokenResponse,
    KYCVerifyRequest,
    SetMPINRequest
)
from app.schemas.user import UserResponse

router = APIRouter()

# In-memory mock store for active OTPs for development/simulation
OTP_STORE: Dict[str, str] = {}


@router.post("/otp/request", status_code=status.HTTP_200_OK)
def request_otp(payload: OTPRequest, db: Session = Depends(get_db)) -> Dict[str, Any]:
    """
    Request OTP for user registration or login (Section 8.1 / 13)
    """
    phone = payload.phone.strip()
    # In production, this connects to Twilio / SMS provider. For dev/demo, fix or generate.
    otp_code = "123456" if phone == "+919876543210" or phone == "9876543210" else generate_otp(6)
    OTP_STORE[phone] = otp_code
    
    return {
        "message": f"OTP sent successfully to {phone}",
        "phone": phone,
        "mock_otp": otp_code  # Exposed for dev testing convenience
    }


@router.post("/otp/verify", response_model=TokenResponse)
def verify_otp(payload: OTPVerify, db: Session = Depends(get_db)) -> TokenResponse:
    """
    Verify OTP and issue JWT access token (Section 8.1 / 13)
    """
    phone = payload.phone.strip()
    otp = payload.otp.strip()

    stored_otp = OTP_STORE.get(phone)
    if not stored_otp or stored_otp != otp:
        # Default fallback for demo phone
        if not (otp == "123456" and (phone == "+919876543210" or phone == "9876543210")):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or expired OTP"
            )

    # Check if user exists, else auto-register as new customer
    user = db.query(User).filter(User.phone == phone).first()
    if not user:
        user = User(
            phone=phone,
            email=f"user_{phone[-4:]}@example.com",
            name=f"Customer {phone[-4:]}",
            kyc_status="PENDING",
            credit_score=750,
            salary_band="₹50,000 - ₹1,000,000"
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    # Clear OTP
    OTP_STORE.pop(phone, None)

    # Issue token
    access_token = create_access_token(
        subject=user.id,
        roles_data={"type": "customer", "phone": user.phone}
    )

    return TokenResponse(
        access_token=access_token,
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user={
            "id": user.id,
            "name": user.name,
            "phone": user.phone,
            "email": user.email,
            "kyc_status": user.kyc_status,
            "credit_score": user.credit_score
        }
    )


@router.post("/supabase/sync", response_model=TokenResponse)
def supabase_auth_sync(payload: Dict[str, Any], db: Session = Depends(get_db)) -> TokenResponse:
    """
    Syncs a user authenticated via Supabase Auth with the local database.
    Accepts: { email, phone, name, supabase_id, access_token }
    Returns: TokenResponse with JWT token and local user object.
    """
    email = payload.get("email")
    phone = payload.get("phone")
    name = payload.get("name")
    if not name:
        if email:
            name = email.split("@")[0].capitalize()
        elif phone:
            name = f"Customer {phone[-4:]}"
        else:
            name = "Customer"
    supabase_id = payload.get("supabase_id")
    
    user = None
    if email:
        user = db.query(User).filter(User.email == email).first()
    if not user and phone and phone != "9876543210":
        user = db.query(User).filter(User.phone == phone).first()
        
    if not user:
        import random
        assigned_phone = phone or f"+91{random.randint(6000000000, 9999999999)}"
        while db.query(User).filter(User.phone == assigned_phone).first():
            assigned_phone = f"+91{random.randint(6000000000, 9999999999)}"

        user = User(
            phone=assigned_phone,
            email=email or f"user_{assigned_phone[-4:]}@example.com",
            name=name,
            kyc_status="VERIFIED",
            credit_score=720,
            salary_band="₹50,000 - ₹1,00,000"
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    elif user:
        changed = False
        if name and user.name != name and name != "Customer":
            user.name = name
            changed = True
        if email and user.email != email:
            user.email = email
            changed = True
        if changed:
            db.commit()
        
    access_token = create_access_token(
        subject=user.id,
        roles_data={"type": "customer", "phone": user.phone, "supabase_id": supabase_id}
    )
    
    return TokenResponse(
        access_token=access_token,
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user={
            "id": user.id,
            "name": user.name,
            "phone": user.phone,
            "email": user.email,
            "kyc_status": user.kyc_status,
            "credit_score": user.credit_score
        }
    )


@router.post("/admin/supabase-sync", response_model=TokenResponse)
def admin_supabase_auth_sync(payload: Dict[str, Any], db: Session = Depends(get_db)) -> TokenResponse:
    email = payload.get("email") or "admin@nba.com"
    name = payload.get("name") or "Admin User"
    
    admin = db.query(AdminUser).filter(AdminUser.email == email).first()
    if not admin:
        admin = AdminUser(
            email=email,
            name=name,
            password_hash=get_password_hash("admin123"),
            status="ACTIVE"
        )
        db.add(admin)
        db.commit()
        db.refresh(admin)
        
    access_token = create_access_token(
        subject=admin.id,
        roles_data={
            "type": "admin",
            "email": admin.email,
            "name": admin.name,
            "role_name": "SUPER_ADMIN"
        }
    )
    return TokenResponse(
        access_token=access_token,
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user={
            "id": admin.id,
            "name": admin.name,
            "email": admin.email,
            "role": "SUPER_ADMIN"
        }
    )


@router.post("/mpin/set", status_code=status.HTTP_200_OK)
def set_mpin(
    payload: SetMPINRequest,
    current_user: dict = Depends(get_current_user_payload),
    db: Session = Depends(get_db)
) -> Dict[str, str]:
    """
    Set or update 4/6-digit MPIN for transaction authorization (Section 8.1)
    """
    user_id = current_user.get("sub")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user.mpin_hash = get_password_hash(payload.mpin)
    db.commit()

    return {"message": "MPIN set successfully"}


@router.post("/kyc/verify", status_code=status.HTTP_200_OK)
def verify_kyc(
    payload: KYCVerifyRequest,
    current_user: dict = Depends(get_current_user_payload),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    """
    e-KYC Simulation (PAN / Aadhaar validation + stub selfie check per Section 8.1)
    """
    user_id = current_user.get("sub")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Format validation checks
    pan = payload.pan.strip().upper()
    aadhaar = payload.aadhaar.strip()

    if len(pan) != 10 or not pan[:5].isalpha() or not pan[5:9].isdigit() or not pan[9].isalpha():
        raise HTTPException(status_code=400, detail="Invalid PAN card format (e.g. ABCDE1234F)")

    if len(aadhaar) != 12 or not aadhaar.isdigit():
        raise HTTPException(status_code=400, detail="Invalid Aadhaar format (must be 12 digits)")

    # Simulate KYC approval
    user.kyc_status = "VERIFIED"
    db.commit()

    return {
        "status": "VERIFIED",
        "message": "e-KYC verification completed successfully",
        "user_id": user.id,
        "masked_pan": f"******{pan[-4:]}",
        "masked_aadhaar": f"********{aadhaar[-4:]}"
    }


@router.post("/admin/login", response_model=TokenResponse)
def admin_login(payload: AdminLoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    """
    Admin user authentication with RBAC role context (Section 9.1)
    """
    admin = db.query(AdminUser).filter(AdminUser.email == payload.email).first()
    if not admin or not verify_password(payload.password, admin.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )

    if admin.status != "ACTIVE":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin account is inactive"
        )

    role_name = "SUPER_ADMIN"
    if admin.role_id:
        role_perm = db.query(RolePermission).filter(RolePermission.id == admin.role_id).first()
        if role_perm:
            role_name = role_perm.role_name

    access_token = create_access_token(
        subject=admin.id,
        roles_data={
            "type": "admin",
            "email": admin.email,
            "name": admin.name,
            "role_name": role_name
        }
    )

    return TokenResponse(
        access_token=access_token,
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user={
            "id": admin.id,
            "name": admin.name,
            "email": admin.email,
            "role": role_name
        }
    )


@router.get("/me", status_code=status.HTTP_200_OK)
def get_me(
    current_user: dict = Depends(get_current_user_payload),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    """
    Get current logged in session details
    """
    user_id = current_user.get("sub")
    user_type = current_user.get("type", "customer")

    if user_type == "admin":
        admin = db.query(AdminUser).filter(AdminUser.id == user_id).first()
        if not admin:
            raise HTTPException(status_code=404, detail="Admin not found")
        role_name = current_user.get("role_name", "SUPER_ADMIN")
        return {
            "id": admin.id,
            "name": admin.name,
            "email": admin.email,
            "role": role_name,
            "type": "admin"
        }
    else:
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        return {
            "id": user.id,
            "name": user.name,
            "phone": user.phone,
            "email": user.email,
            "kyc_status": user.kyc_status,
            "credit_score": user.credit_score,
            "salary_band": user.salary_band,
            "type": "customer"
        }
