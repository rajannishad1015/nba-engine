import uuid
from sqlalchemy import Column, String, Numeric, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship
from app.core.database import Base


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    account_id = Column(String(36), ForeignKey("accounts.id", ondelete="CASCADE"), nullable=False, index=True)
    type = Column(String(50), nullable=False)  # DEBIT, CREDIT, TRANSFER
    amount = Column(Numeric(15, 2), nullable=False)
    counterparty = Column(String(255), nullable=True)
    status = Column(String(50), nullable=False, default="COMPLETED")  # PENDING, COMPLETED, FAILED
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), index=True)

    # Relationships
    account = relationship("Account", back_populates="transactions")
