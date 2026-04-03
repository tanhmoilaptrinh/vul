from pydantic import BaseModel, ConfigDict
from datetime import datetime
from app.schemas.trademark import Trademark


class WorkspaceItemBase(BaseModel):
    """Base workspace item schema."""
    trademark_id: int


class WorkspaceItemCreate(WorkspaceItemBase):
    """Schema for adding trademark to workspace."""
    pass


class WorkspaceItem(WorkspaceItemBase):
    """Schema for workspace item response."""
    id: int
    user_id: int
    added_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class WorkspaceItemWithTrademark(BaseModel):
    """Schema for workspace item with full trademark details."""
    id: int
    user_id: int
    trademark_id: int
    added_at: datetime
    trademark: Trademark
    
    model_config = ConfigDict(from_attributes=True)
