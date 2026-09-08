from datetime import datetime, timedelta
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
        admin_users_data = [
            ("Rajan Sharma", "admin@bankoftomorrow.com", "Admin@123456", "SUPER_ADMIN"),
            ("Priya Mehta", "priya.m@bankoftomorrow.com", "Admin@123456", "MARKETING_MANAGER"),
            ("Amit Verma", "amit.v@bankoftomorrow.com", "Admin@123456", "DATA_ANALYST"),
            ("Sneha Iyer", "sneha.i@bankoftomorrow.com", "Admin@123456", "MARKETING_MANAGER"),
            ("Arjun Nair", "arjun.n@bankoftomorrow.com", "Admin@123456", "DATA_ANALYST"),
        ]

        for name, email, pwd, role_name in admin_users_data:
            if not db.query(AdminUser).filter(AdminUser.email == email).first():
                r_obj = db.query(RolePermission).filter(RolePermission.role_name == role_name).first()
                admin_user = AdminUser(
                    name=name,
                    email=email,
                    password_hash=get_password_hash(pwd),
                    role_id=r_obj.id if r_obj else None,
                    status="ACTIVE"
                )
                db.add(admin_user)
        db.commit()

        # 3. Create Sample Retail Banking Customers
        customers_data = [
            {"name": "Raj Sharma",   "phone": "+919876543210", "email": "raj.sharma@example.com",   "credit": 785, "salary": "₹90,000/month", "kyc": "VERIFIED"},
            {"name": "Priya Patel",  "phone": "+919876543211", "email": "priya.patel@example.com",  "credit": 810, "salary": "₹1,50,000/month", "kyc": "VERIFIED"},
            {"name": "Amit Shah",    "phone": "+919876543212", "email": "amit.shah@example.com",    "credit": 720, "salary": "₹65,000/month", "kyc": "VERIFIED"},
            {"name": "Sneha Roy",    "phone": "+919876543213", "email": "sneha.roy@example.com",    "credit": 690, "salary": "₹45,000/month", "kyc": "VERIFIED"},
            {"name": "Arjun Reddy",  "phone": "+919876543214", "email": "arjun.reddy@example.com",  "credit": 760, "salary": "₹1,10,000/month", "kyc": "VERIFIED"},
            {"name": "Neha Gupta",   "phone": "+919876543215", "email": "neha.gupta@example.com",   "credit": 640, "salary": "₹35,000/month", "kyc": "PENDING"},
            {"name": "Rohit Kumar",  "phone": "+919876543216", "email": "rohit.kumar@example.com",  "credit": 775, "salary": "₹95,000/month", "kyc": "VERIFIED"},
        ]

        for c in customers_data:
            user_obj = db.query(User).filter(User.phone == c["phone"]).first()
            if not user_obj:
                user_obj = User(
                    name=c["name"],
                    phone=c["phone"],
                    email=c["email"],
                    kyc_status=c["kyc"],
                    credit_score=c["credit"],
                    salary_band=c["salary"],
                    mpin_hash=get_password_hash("1234")
                )
                db.add(user_obj)
                db.flush()

                # Accounts
                savings = Account(user_id=user_obj.id, account_type="SAVINGS", balance=124560.00, account_number=f"SB{c['phone'][-6:]}", status="ACTIVE")
                current = Account(user_id=user_obj.id, account_type="CURRENT", balance=75340.25, account_number=f"CA{c['phone'][-6:]}", status="ACTIVE")
                fd = Account(user_id=user_obj.id, account_type="FD", balance=250000.00, account_number=f"FD{c['phone'][-6:]}", status="ACTIVE")
                db.add_all([savings, current, fd])
                db.flush()

                # Transactions
                txns = [
                    Transaction(account_id=savings.id, type="DEBIT", amount=650.00, counterparty="Zomato", status="COMPLETED", timestamp=datetime.utcnow()-timedelta(days=1)),
                    Transaction(account_id=savings.id, type="CREDIT", amount=90000.00, counterparty="Salary Credit", status="COMPLETED", timestamp=datetime.utcnow()-timedelta(days=3)),
                    Transaction(account_id=savings.id, type="DEBIT", amount=1299.00, counterparty="Amazon Pay", status="COMPLETED", timestamp=datetime.utcnow()-timedelta(days=4)),
                    Transaction(account_id=savings.id, type="DEBIT", amount=1850.00, counterparty="Electricity Bill", status="COMPLETED", timestamp=datetime.utcnow()-timedelta(days=5)),
                    Transaction(account_id=savings.id, type="DEBIT", amount=2000.00, counterparty="UPI Transfer to Rahul", status="COMPLETED", timestamp=datetime.utcnow()-timedelta(days=6)),
                ]
                db.add_all(txns)

                # Cards
                card1 = Card(user_id=user_obj.id, card_type="DEBIT", masked_number="4532 **** **** 9012", limit=200000.00, status="ACTIVE")
                card2 = Card(user_id=user_obj.id, card_type="CREDIT", masked_number="5241 **** **** 8834", limit=500000.00, status="ACTIVE")
                db.add_all([card1, card2])

                # Loans
                loan1 = Loan(user_id=user_obj.id, product_type="HOME_LOAN", amount=5000000, tenure=240, interest_rate=8.40, status="IN_REVIEW")
                db.add(loan1)

                # Events
                ev1 = Event(user_id=user_obj.id, event_type="HOME_LOAN_CALCULATOR_USED", metadata_json={"tenure": 20, "amount": 5000000})
                ev2 = Event(user_id=user_obj.id, event_type="LOGIN_SUCCESS", metadata_json={"platform": "Mobile Web"})
                db.add_all([ev1, ev2])

                # Prediction
                pred = Prediction(
                    user_id=user_obj.id,
                    predicted_action="Home Loan",
                    channel="WHATSAPP",
                    best_time="Morning_09_12",
                    offer_amount=5000000.00,
                    confidence_score=0.9100,
                    model_version="v1.2.0-xgboost-ensemble",
                    status="PENDING"
                )
                db.add(pred)

        # 4. Create Notification Templates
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

        # 5. Create Segments & Campaigns
        if db.query(Segment).count() == 0:
            seg1 = Segment(name="High Value Home Loan Leads", rule_definition={"credit_score_gt": 750, "balance_gt": 100000})
            seg2 = Segment(name="Credit Card Upgrade Eligible", rule_definition={"salary_band": "HIGH", "credit_score_gt": 700})
            db.add_all([seg1, seg2])
            db.flush()

            cmp1 = Campaign(name="Festive Home Loan Bonanza", channel="WHATSAPP", segment_id=seg1.id, status="LIVE", scheduled_at=datetime.utcnow())
            cmp2 = Campaign(name="Credit Card Limit Booster", channel="SMS", segment_id=seg2.id, status="COMPLETED", scheduled_at=datetime.utcnow()-timedelta(days=7))
            db.add_all([cmp1, cmp2])

        # 6. Create Audit Logs
        if db.query(AuditLog).count() == 0:
            al1 = AuditLog(action="USER_LOGIN", target_entity="Authentication", after_value={"ip": "103.21.244.12", "user": "Rajan Sharma"})
            al2 = AuditLog(action="UPDATE_CAMPAIGN", target_entity="Campaigns", after_value={"campaign_id": "CMP-1245", "budget": 150000})
            al3 = AuditLog(action="BATCH_SCORING", target_entity="NBA Engine", after_value={"scored_count": 7, "model": "v1.2.0"})
            db.add_all([al1, al2, al3])

        # 7. Model Registry
        if db.query(ModelRegistry).count() == 0:
            mr = ModelRegistry(
                version="v1.2.0-xgboost-ensemble",
                metrics={"auc_roc": 0.965, "precision": 0.924, "recall": 0.912, "f1_score": 0.918},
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
