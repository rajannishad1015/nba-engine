import uuid
from sqlalchemy import Column, String, DateTime, JSON, func
from app.core.database import Base


class ModelRegistry(Base):
    __tablename__ = "model_registry"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    version = Column(String(50), unique=True, nullable=False, index=True)
    trained_at = Column(DateTime(timezone=True), server_default=func.now())
    metrics = Column(JSON, nullable=False)
    status = Column(String(50), nullable=False, default="ACTIVE")  # ACTIVE, ARCHIVED
