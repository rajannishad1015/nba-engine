from sqlalchemy.orm import Session
from app.core.database import SessionLocal, engine, Base
from app.core.security import get_password_hash
from app.models import (
    User, Account, Transaction, Loan, Card, Event,
    Prediction, Segment, NotificationTemplate, Campaign,
    CampaignResponse, RolePermission, AdminUser, AuditLog, ModelRegistry
)

def seed_database():
    Base.metadata.create_all(bind=engine)
    db: Session = SessionLocal()
    try:
        print("[SEED] Seeding database with initial data...")

        # 1. Create Roles & Permissions
        roles_data = [
            ("SUPER_ADMIN", "All Modules", "FULL"),
            ("MARKETING_MANAGER", "Campaign Manager", "CREATE_EDIT"),
            ("DATA_ANALYST", "Model Monitoring", "FULL"),
            ("RELATIONSHIP_MANAGER", "Customer 360", "VIEW"),
            ("SUPPORT_VIEWER", "NBA Dashboard", "VIEW"),
        ]
        
        super_admin_role = None
        for r_name, mod, level in roles_data:
            existing = db.query(RolePermission).filter(RolePermission.role_name == r_name).first()
            if not existing:
                role_obj = RolePermission(role_name=r_name, module=mod, permission_level=level)
                db.add(role_obj)
                db.flush()
                if r_name == "SUPER_ADMIN":
                    super_admin_role = role_obj
            elif r_name == "SUPER_ADMIN":
                super_admin_role = existing
                
        db.commit()

        # 2. Create Admin Users
        admin_email = "admin@bankoftomorrow.com"
        if not db.query(AdminUser).filter(AdminUser.email == admin_email).first():
            admin_user = AdminUser(
                name="Rajan Sharma",
                email=admin_email,
                password_hash=get_password_hash("Admin@123456"),
                role_id=super_admin_role.id if super_admin_role else None,
                status="ACTIVE"
            )
            db.add(admin_user)
            db.commit()
            print(f"[OK] Created Super Admin: {admin_email} (password: Admin@123456)")

        # 3. Create Sample End Customer (Raj Sharma matching User_UI_Demo.png)
        raj_phone = "+919876543210"
        user_raj = db.query(User).filter(User.phone == raj_phone).first()
        if not user_raj:
            user_raj = User(
                name="Raj Sharma",
                phone=raj_phone,
                email="raj.sharma@example.com",
                kyc_status="VERIFIED",
                credit_score=785,
                salary_band="90000/month",
                mpin_hash=get_password_hash("1234")
            )
            db.add(user_raj)
            db.commit()
            db.refresh(user_raj)
            print(f"[OK] Created User: {user_raj.name} ({user_raj.phone})")

        # 4. Create Linked Accounts for Raj
        if db.query(Account).filter(Account.user_id == user_raj.id).count() == 0:
            savings_acc = Account(
                user_id=user_raj.id,
                account_type="SAVINGS",
                balance=124560.00,
                account_number="XXXX 1234 5678",
                status="ACTIVE"
            )
            current_acc = Account(
                user_id=user_raj.id,
                account_type="CURRENT",
                balance=75340.25,
                account_number="XXXX 8765 4321",
                status="ACTIVE"
            )
            fd_acc = Account(
                user_id=user_raj.id,
                account_type="FD",
                balance=250000.00,
                account_number="XXXX 4455 6677",
                status="ACTIVE"
            )
            db.add_all([savings_acc, current_acc, fd_acc])
            db.commit()
            db.refresh(savings_acc)

            # 5. Create Transactions for Raj (matching User_UI_Demo.png)
            txns = [
                Transaction(account_id=savings_acc.id, type="DEBIT", amount=650.00, counterparty="Zomato", status="COMPLETED"),
                Transaction(account_id=savings_acc.id, type="CREDIT", amount=90000.00, counterparty="Salary Credit", status="COMPLETED"),
                Transaction(account_id=savings_acc.id, type="DEBIT", amount=1299.00, counterparty="Amazon Pay", status="COMPLETED"),
                Transaction(account_id=savings_acc.id, type="DEBIT", amount=1850.00, counterparty="Electricity Bill", status="COMPLETED"),
                Transaction(account_id=savings_acc.id, type="DEBIT", amount=2000.00, counterparty="UPI Transfer to Rahul", status="COMPLETED"),
            ]
            db.add_all(txns)

        # 6. Create Cards for Raj
        if db.query(Card).filter(Card.user_id == user_raj.id).count() == 0:
            card1 = Card(user_id=user_raj.id, card_type="DEBIT", masked_number="4532 **** **** 9012", limit=200000.00, status="ACTIVE")
            card2 = Card(user_id=user_raj.id, card_type="CREDIT", masked_number="5241 **** **** 8834", limit=500000.00, status="ACTIVE")
            db.add_all([card1, card2])

        # 7. Create Sample NBA Predictions for Raj (matching User_UI_Demo.png & Admin_UI_Demo.png)
        if db.query(Prediction).filter(Prediction.user_id == user_raj.id).count() == 0:
            pred1 = Prediction(
                user_id=user_raj.id,
                predicted_action="Home Loan",
                channel="WHATSAPP",
                best_time="20:00 IST",
                offer_amount=5000000.00,
                confidence_score=0.9100,
                model_version="v1.3",
                status="PENDING"
            )
            pred2 = Prediction(
                user_id=user_raj.id,
                predicted_action="Personal Loan",
                channel="PUSH",
                best_time="14:00 IST",
                offer_amount=750000.00,
                confidence_score=0.8800,
                model_version="v1.3",
                status="PENDING"
            )
            db.add_all([pred1, pred2])

        # 8. Create Notification Templates
        if db.query(NotificationTemplate).count() == 0:
            tmpl1 = NotificationTemplate(
                channel="WHATSAPP",
                name="Home Loan Pre-approved Offer",
                content="Hi {{customer_name}}, congratulations! You are eligible for a Home Loan up to INR {{offer_amount}} at 8.40% interest.",
                variables=["customer_name", "offer_amount"],
                approval_status="APPROVED"
            )
            tmpl2 = NotificationTemplate(
                channel="EMAIL",
                name="Credit Card Limit Upgrade",
                content="Dear {{customer_name}}, upgrade your credit card limit today up to INR {{offer_amount}}.",
                variables=["customer_name", "offer_amount"],
                approval_status="APPROVED"
            )
            db.add_all([tmpl1, tmpl2])

        # 9. Create Active Model Registry Record
        if db.query(ModelRegistry).count() == 0:
            mr = ModelRegistry(
                version="v1.3",
                metrics={"auc_roc": 0.912, "precision": 0.876, "recall": 0.821, "f1_score": 0.847},
                status="ACTIVE"
            )
            db.add(mr)

        db.commit()
        print("[SUCCESS] Database seeding completed successfully!")

    except Exception as e:
        db.rollback()
        print(f"[ERROR] Error seeding database: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()
