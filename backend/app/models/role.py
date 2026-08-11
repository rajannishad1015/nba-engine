import uuid
from sqlalchemy import Column, String
from sqlalchemy.orm import relationship
from app.core.database import Base


class RolePermission(Base):
    __tablename__ = "roles_permissions"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    role_name = Column(String(100), nullable=False, index=True)  # SUPER_ADMIN, MARKETING_MANAGER, DATA_ANALYST, RELATIONSHIP_MANAGER, SUPPORT_VIEWER
    module = Column(String(100), nullable=False)
    permission_level = Column(String(50), nullable=False)  # FULL, VIEW, CREATE_EDIT, APPROVE, NONE

    # Relationships
    admin_users = relationship("AdminUser", back_populates="role")
