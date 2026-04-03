from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import date, datetime


class TrademarkBase(BaseModel):
    """Base trademark schema with common fields."""
    mark_name: str = Field(..., min_length=1, max_length=255)
    owner_name: str = Field(..., min_length=1, max_length=255)
    owner_contact: Optional[str] = Field(None, max_length=255)
    owner_phone: Optional[str] = Field(None, max_length=50)
    class_number: Optional[str] = Field(None, max_length=50)
    description: Optional[str] = None


class TrademarkCreate(TrademarkBase):
    """Schema for trademark registration."""
    image_source: str = Field(..., pattern="^(url|file)$")
    image_url: Optional[str] = Field(None, max_length=500)
    image_file: Optional[str] = None  # Base64 encoded image data


class TrademarkCreateDB(TrademarkBase):
    """Schema for creating trademark in database (internal use)."""
    image_url: Optional[str] = Field(None, max_length=500)


class TrademarkUpdate(BaseModel):
    """Schema for updating trademark (editor only)."""
    mark_name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    status: Optional[str] = Field(None, pattern="^(pending|registered|expired|rejected)$")
    notes: Optional[str] = None


class TrademarkApprove(BaseModel):
    """Schema for approving trademark application."""
    registration_date: date
    order_number: str = Field(..., min_length=1, max_length=50)
    admin_notes: Optional[str] = None


class TrademarkDeny(BaseModel):
    """Schema for denying trademark application."""
    reason: str = Field(..., min_length=1)
    admin_notes: Optional[str] = None


class TrademarkAssignEditor(BaseModel):
    """Schema for assigning editor to trademark."""
    editor_id: int
    assignment_notes: Optional[str] = None


class Trademark(TrademarkBase):
    """Schema for trademark response."""
    id: int
    order_number: Optional[str]
    application_date: Optional[date]
    registration_date: Optional[date]
    status: str
    image_url: Optional[str]
    created_by: Optional[int]
    assigned_editor: Optional[int]
    created_at: datetime
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class TrademarkList(BaseModel):
    """Schema for paginated trademark list."""
    total: int
    page: int
    limit: int
    data: list[Trademark]
