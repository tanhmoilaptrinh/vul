from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.database import Base


class Report(Base):
    __tablename__ = "reports"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    trademark_id = Column(Integer, ForeignKey("trademarks.id"), nullable=False)
    title = Column(String(255), nullable=False)
    content = Column(Text, nullable=False)
    priority = Column(String(50), default="medium", nullable=False)
    status = Column(String(50), default="open", nullable=False, index=True)
    response = Column(Text, nullable=True)
    resolution_notes = Column(Text, nullable=True)
    assigned_editor = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
    
    # Relationships
    user = relationship("User", back_populates="reports", foreign_keys=[user_id])
    trademark = relationship("Trademark", back_populates="reports")
    assigned_editor_rel = relationship("User", back_populates="assigned_reports", foreign_keys=[assigned_editor])
