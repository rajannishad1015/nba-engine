import uuid
from sqlalchemy import Column, String, Text, DateTime, JSON, func
from sqlalchemy.orm import relationship
from app.core.database import Base


class NotificationTemplate(Base):
    __tablename__ = "notification_templates"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    channel = Column(String(50), nullable=False)  # WHATSAPP, SMS, EMAIL, PUSH
    name = Column(String(255), nullable=False)
    content = Column(Text, nullable=False)
    variables = Column(JSON, default=[])
    approval_status = Column(String(50), default="APPROVED")  # PENDING, APPROVED, REJECTED
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    campaigns = relationship("Campaign", back_populates="template")
