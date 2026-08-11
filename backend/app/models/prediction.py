import uuid
from sqlalchemy import Column, String, Numeric, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship
from app.core.database import Base


class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    predicted_action = Column(String(255), nullable=False)
    channel = Column(String(50), nullable=False)  # WHATSAPP, SMS, EMAIL, PUSH
    best_time = Column(String(100), nullable=True)
    offer_amount = Column(Numeric(15, 2), nullable=True)
    confidence_score = Column(Numeric(5, 4), nullable=False)
    model_version = Column(String(50), nullable=False)
    generated_at = Column(DateTime(timezone=True), server_default=func.now())
    status = Column(String(50), nullable=False, default="PENDING")  # PENDING, SENT, ACCEPTED, REJECTED, DISMISSED

    # Relationships
    user = relationship("User", back_populates="predictions")
