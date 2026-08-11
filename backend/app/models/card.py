import uuid
from sqlalchemy import Column, String, Numeric, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship
from app.core.database import Base


class Card(Base):
    __tablename__ = "cards"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    card_type = Column(String(50), nullable=False)  # DEBIT, CREDIT
    masked_number = Column(String(20), nullable=False)
    limit = Column("limit", Numeric(15, 2), nullable=False)
    status = Column(String(50), nullable=False, default="ACTIVE")  # ACTIVE, BLOCKED, FROZEN
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User", back_populates="cards")
