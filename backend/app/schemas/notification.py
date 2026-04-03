from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime


class NotificationBase(BaseModel):
    """Base notification schema with common fields."""
    title: str = Field(..., min_length=1, max_length=255)
    message: str = Field(..., min_length=1)
    type: Optional[str] = Field(None, max_length=50)


class NotificationCreate(NotificationBase):
    """Schema for creating a notification."""
    recipient_id: int


class Notification(NotificationBase):
    """Schema for notification response."""
    id: int
    user_id: int
    is_read: bool
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class NotificationList(BaseModel):
    """Schema for notification list."""
    total: int
    data: list[Notification]
