import uuid
from sqlalchemy import Column, String, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship
from app.core.database import Base


class Campaign(Base):
    __tablename__ = "campaigns"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(255), nullable=False)
    segment_id = Column(String(36), ForeignKey("segments.id", ondelete="SET NULL"), nullable=True)
    channel = Column(String(50), nullable=False)  # WHATSAPP, SMS, EMAIL, PUSH
    template_id = Column(String(36), ForeignKey("notification_templates.id", ondelete="SET NULL"), nullable=True)
    status = Column(String(50), nullable=False, default="DRAFT")  # DRAFT, SCHEDULED, LIVE, COMPLETED, CANCELLED
    scheduled_at = Column(DateTime(timezone=True), nullable=True)
    created_by = Column(String(36), ForeignKey("admin_users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    segment = relationship("Segment", back_populates="campaigns")
    template = relationship("NotificationTemplate", back_populates="campaigns")
    responses = relationship("CampaignResponse", back_populates="campaign", cascade="all, delete-orphan")
