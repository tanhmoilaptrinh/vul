from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime


class ReportBase(BaseModel):
    """Base report schema with common fields."""
    trademark_id: int
    title: str = Field(..., min_length=1, max_length=255)
    content: str = Field(..., min_length=1)
    priority: str = Field(default="medium", pattern="^(low|medium|high)$")


class ReportCreate(ReportBase):
    """Schema for creating a report."""
    pass


class ReportUpdate(BaseModel):
    """Schema for updating report (editor)."""
    status: Optional[str] = Field(None, pattern="^(open|in_progress|resolved|rejected)$")
    response: Optional[str] = None
    resolution_notes: Optional[str] = None


class ReportAdminUpdate(BaseModel):
    """Schema for admin report update."""
    assigned_editor_id: Optional[int] = None
    priority: Optional[str] = Field(None, pattern="^(low|medium|high)$")
    admin_notes: Optional[str] = None


class Report(ReportBase):
    """Schema for report response."""
    id: int
    user_id: int
    status: str
    response: Optional[str]
    resolution_notes: Optional[str]
    assigned_editor: Optional[int]
    created_at: datetime
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class ReportList(BaseModel):
    """Schema for paginated report list."""
    total: int
    data: list[Report]
