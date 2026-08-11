import uuid
from sqlalchemy import Column, String, Numeric, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship
from app.core.database import Base


class Account(Base):
    __tablename__ = "accounts"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    account_type = Column(String(50), nullable=False)  # SAVINGS, CURRENT, FD
    balance = Column(Numeric(15, 2), nullable=False, default=0.00)
    account_number = Column(String(30), unique=True, nullable=False, index=True)
    status = Column(String(50), nullable=False, default="ACTIVE")  # ACTIVE, DORMANT, FROZEN
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User", back_populates="accounts")
    transactions = relationship("Transaction", back_populates="account", cascade="all, delete-orphan")
