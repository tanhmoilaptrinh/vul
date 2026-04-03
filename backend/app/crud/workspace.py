from sqlalchemy.orm import Session, joinedload
from typing import Optional
from app.models.workspace import UserWorkspace
from app.models.trademark import Trademark


def add_to_workspace(db: Session, user_id: int, trademark_id: int) -> Optional[UserWorkspace]:
    # Check if already exists
    existing = db.query(UserWorkspace).filter(
        UserWorkspace.user_id == user_id,
        UserWorkspace.trademark_id == trademark_id
    ).first()
    
    if existing:
        return existing
    
    # Create new workspace item
    workspace_item = UserWorkspace(
        user_id=user_id,
        trademark_id=trademark_id
    )
    db.add(workspace_item)
    db.commit()
    db.refresh(workspace_item)
    return workspace_item


def remove_from_workspace(db: Session, user_id: int, trademark_id: int) -> bool:
    workspace_item = db.query(UserWorkspace).filter(
        UserWorkspace.user_id == user_id,
        UserWorkspace.trademark_id == trademark_id
    ).first()
    
    if not workspace_item:
        return False
    
    db.delete(workspace_item)
    db.commit()
    return True


def get_user_workspace(db: Session, user_id: int) -> list[UserWorkspace]:
    workspace_items = db.query(UserWorkspace).filter(
        UserWorkspace.user_id == user_id
    ).options(
        joinedload(UserWorkspace.trademark)
    ).all()
    
    return workspace_items


def is_in_workspace(db: Session, user_id: int, trademark_id: int) -> bool:
    exists = db.query(UserWorkspace).filter(
        UserWorkspace.user_id == user_id,
        UserWorkspace.trademark_id == trademark_id
    ).first()
    
    return exists is not None


def get_workspace_item_by_id(db: Session, workspace_id: int, user_id: int) -> Optional[UserWorkspace]:
    return db.query(UserWorkspace).filter(
        UserWorkspace.id == workspace_id,
        UserWorkspace.user_id == user_id
    ).options(
        joinedload(UserWorkspace.trademark)
    ).first()
