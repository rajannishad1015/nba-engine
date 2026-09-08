from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import engine, Base, SessionLocal
from app.core.security import get_password_hash
from app.api.v1.router import api_router
from app.models.user import User
from app.models.prediction import Prediction
from app.models.admin_user import AdminUser
from app.models.role import RolePermission

# Ensure all tables are created on startup
Base.metadata.create_all(bind=engine)

# ─── Auto seed database ───────────────────────────────────────────────────────
try:
    db = SessionLocal()

    # 1. Seed default SUPER_ADMIN role
    if db.query(RolePermission).filter(RolePermission.role_name == "SUPER_ADMIN").count() == 0:
        super_role = RolePermission(role_name="SUPER_ADMIN", module="ALL", permission_level="FULL")
        db.add(super_role)
        db.commit()
        db.refresh(super_role)
    else:
        super_role = db.query(RolePermission).filter(RolePermission.role_name == "SUPER_ADMIN").first()

    # 2. Seed default admin user: admin@nba.com / Admin@123
    if db.query(AdminUser).filter(AdminUser.email == "admin@nba.com").count() == 0:
        admin = AdminUser(
            name="Rajan Sharma",
            email="admin@nba.com",
            password_hash=get_password_hash("Admin@123"),
            role_id=super_role.id,
            status="ACTIVE"
        )
        db.add(admin)
        db.commit()

    # 3. Seed sample customers
    if db.query(User).count() == 0:
        u1 = User(name="Alice Smith",   email="alice.smith@example.com",   phone="+919876543210", credit_score=720, salary_band="HIGH",      kyc_status="APPROVED")
        u2 = User(name="Bob Jones",     email="bob.jones@example.com",     phone="+919876543211", credit_score=780, salary_band="VERY_HIGH",  kyc_status="APPROVED")
        u3 = User(name="Charlie Brown", email="charlie.brown@example.com", phone="+919876543212", credit_score=590, salary_band="LOW",        kyc_status="PENDING")
        u4 = User(name="Diana Prince",  email="diana.prince@example.com",  phone="+919876543213", credit_score=740, salary_band="HIGH",       kyc_status="APPROVED")
        u5 = User(name="Evan Wright",   email="evan.wright@example.com",   phone="+919876543214", credit_score=680, salary_band="MEDIUM",     kyc_status="APPROVED")
        db.add_all([u1, u2, u3, u4, u5])
        db.commit()
        for u in [u1, u2, u3, u4, u5]:
            db.refresh(u)

        # 4. Seed predictions
        preds = [
            Prediction(user_id=u1.id, model_version="v1.3.0-xgboost", predicted_action="Personal_Loan",      channel="WHATSAPP", best_time="Morning_09_12",  confidence_score=0.88, status="PENDING"),
            Prediction(user_id=u2.id, model_version="v1.3.0-xgboost", predicted_action="Credit_Card_Upgrade",channel="EMAIL",    best_time="Evening_18_21",  confidence_score=0.92, status="PENDING"),
            Prediction(user_id=u3.id, model_version="v1.3.0-xgboost", predicted_action="Savings_Account",    channel="SMS",      best_time="Afternoon_12_15",confidence_score=0.35, status="PENDING"),
            Prediction(user_id=u4.id, model_version="v1.3.0-xgboost", predicted_action="Home_Loan",          channel="WHATSAPP", best_time="Morning_09_12",  confidence_score=0.91, status="PENDING"),
            Prediction(user_id=u5.id, model_version="v1.3.0-xgboost", predicted_action="Investment_Plan",    channel="EMAIL",    best_time="Evening_18_21",  confidence_score=0.78, status="PENDING"),
        ]
        db.add_all(preds)
        db.commit()
finally:
    db.close()



app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Next Best Action (NBA) Engine API — Intelligent Banking Platform Backend Service",
    version="1.0.0",
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Set up CORS middleware
if settings.BACKEND_CORS_ORIGINS:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[str(origin) for origin in settings.BACKEND_CORS_ORIGINS],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

app.include_router(api_router, prefix=settings.API_V1_STR)


@app.get("/health", tags=["Health"])
@app.get(f"{settings.API_V1_STR}/health", tags=["Health"])
def health_check():
    return {
        "status": "healthy",
        "service": settings.PROJECT_NAME,
        "version": "1.0.0"
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
