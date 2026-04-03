from sqlalchemy import Column, Integer, String, Boolean, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.database import Base


class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    name = Column(String(255), nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(50), default="client", nullable=False)
    phone = Column(String(50), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
    
    # Relationships
    trademarks = relationship("Trademark", back_populates="creator", foreign_keys="Trademark.created_by")
    assigned_trademarks = relationship("Trademark", back_populates="editor", foreign_keys="Trademark.assigned_editor")
    reports = relationship("Report", back_populates="user", foreign_keys="Report.user_id")
    assigned_reports = relationship("Report", back_populates="assigned_editor_rel", foreign_keys="Report.assigned_editor")
    notifications = relationship("Notification", back_populates="user")
    workspace_items = relationship("UserWorkspace", back_populates="user")
