from sqlalchemy import Column, Integer, String, Date, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.database import Base


class Trademark(Base):
    __tablename__ = "trademarks"
    
    id = Column(Integer, primary_key=True, index=True)
    order_number = Column(String(50), unique=True, nullable=True, index=True)
    mark_name = Column(String(255), nullable=False, index=True)
    owner_name = Column(String(255), nullable=False)
    owner_contact = Column(String(255), nullable=True)
    owner_phone = Column(String(50), nullable=True)
    application_date = Column(Date, nullable=True)
    registration_date = Column(Date, nullable=True)
    status = Column(String(50), default="pending", nullable=False, index=True)
    class_number = Column(String(50), nullable=True)
    description = Column(Text, nullable=True)
    image_url = Column(String(500), nullable=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    assigned_editor = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
    
    # Relationships
    creator = relationship("User", back_populates="trademarks", foreign_keys=[created_by])
    editor = relationship("User", back_populates="assigned_trademarks", foreign_keys=[assigned_editor])
    reports = relationship("Report", back_populates="trademark")
    workspace_users = relationship("UserWorkspace", back_populates="trademark")
