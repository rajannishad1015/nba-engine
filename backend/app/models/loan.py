import uuid
from sqlalchemy import Column, String, Integer, Numeric, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship
from app.core.database import Base


class Loan(Base):
    __tablename__ = "loans"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    product_type = Column(String(100), nullable=False)  # HOME_LOAN, PERSONAL_LOAN, CAR_LOAN, EDUCATION_LOAN
    amount = Column(Numeric(15, 2), nullable=False)
    tenure = Column(Integer, nullable=False)  # months
    interest_rate = Column(Numeric(5, 2), nullable=False)
    status = Column(String(50), nullable=False, default="APPLIED")  # APPLIED, IN_REVIEW, APPROVED, REJECTED, DISBURSED
    applied_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User", back_populates="loans")
