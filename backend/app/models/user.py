import uuid
from sqlalchemy import Column, String, Integer, Boolean, DateTime, func
from sqlalchemy.orm import relationship
from app.core.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    phone = Column(String(20), unique=True, nullable=False, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    name = Column(String(255), nullable=False)
    kyc_status = Column(String(50), nullable=False, default="PENDING")
    credit_score = Column(Integer, default=750)
    salary_band = Column(String(100), nullable=True)
    mpin_hash = Column(String(255), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    accounts = relationship("Account", back_populates="user", cascade="all, delete-orphan")
    loans = relationship("Loan", back_populates="user", cascade="all, delete-orphan")
    cards = relationship("Card", back_populates="user", cascade="all, delete-orphan")
    events = relationship("Event", back_populates="user")
    predictions = relationship("Prediction", back_populates="user", cascade="all, delete-orphan")
    campaign_responses = relationship("CampaignResponse", back_populates="user", cascade="all, delete-orphan")
