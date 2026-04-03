from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.schemas.user import User, UserUpdate
from app.schemas.trademark import Trademark
from app.schemas.report import Report
from app.schemas.workspace import WorkspaceItem, WorkspaceItemCreate, WorkspaceItemWithTrademark
from app.crud import user as user_crud
from app.crud import trademark as trademark_crud
from app.crud import report as report_crud
from app.crud import workspace as workspace_crud
from app.core.dependencies import get_current_user

router = APIRouter(prefix="/api/users", tags=["Users"])


@router.get("", response_model=User)
async def get_my_profile(current_user: User = Depends(get_current_user)):
    return current_user


@router.put("", response_model=User)
async def update_my_profile(
    user_update: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    updated_user = user_crud.update_user(
        db=db,
        user_id=current_user.id,
        user_update=user_update
    )
    
    if not updated_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    return updated_user


@router.get("/trademarks", response_model=list[Trademark])
async def get_my_trademarks(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    trademarks = trademark_crud.get_user_trademarks(db=db, user_id=current_user.id)
    return trademarks


@router.get("/reports", response_model=list[Report])
async def get_my_reports(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    reports = report_crud.get_user_reports(db=db, user_id=current_user.id)
    return reports


@router.get("/workspace", response_model=list[WorkspaceItemWithTrademark])
async def get_my_workspace(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    workspace_items = workspace_crud.get_user_workspace(db=db, user_id=current_user.id)
    return workspace_items


@router.post("/workspace", response_model=WorkspaceItem, status_code=status.HTTP_201_CREATED)
async def add_to_my_workspace(
    workspace_item: WorkspaceItemCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    trademark = trademark_crud.get_trademark_by_id(db, trademark_id=workspace_item.trademark_id)
    if not trademark:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trademark not found"
        )
    
    new_item = workspace_crud.add_to_workspace(
        db=db,
        user_id=current_user.id,
        trademark_id=workspace_item.trademark_id
    )
    
    return new_item


@router.delete("/workspace/{trademark_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_from_my_workspace(
    trademark_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    success = workspace_crud.remove_from_workspace(
        db=db,
        user_id=current_user.id,
        trademark_id=trademark_id
    )
    
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trademark not found in workspace"
        )
    
    return None


@router.get("/workspace/{trademark_id}/check", response_model=dict)
async def check_in_workspace(
    trademark_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    in_workspace = workspace_crud.is_in_workspace(
        db=db,
        user_id=current_user.id,
        trademark_id=trademark_id
    )
    
    return {"in_workspace": in_workspace}
