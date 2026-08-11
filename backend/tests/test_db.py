import pytest
from app.core.database import SessionLocal, Base, engine
from app.models import User, Account, Transaction, Prediction


def test_database_models():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # Create test user
        user = User(
            phone="+919111122222",
            email="test.user@example.com",
            name="Test User",
            kyc_status="PENDING"
        )
        db.add(user)
        db.commit()
        db.refresh(user)

        assert user.id is not None
        assert user.name == "Test User"

        # Create account
        acc = Account(
            user_id=user.id,
            account_type="SAVINGS",
            balance=5000.00,
            account_number="ACC_TEST_001"
        )
        db.add(acc)
        db.commit()
        db.refresh(acc)

        assert acc.id is not None
        assert acc.balance == 5000.00

        # Clean up
        db.delete(user)
        db.commit()
    finally:
        db.close()
