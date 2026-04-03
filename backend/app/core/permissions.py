
from fastapi import HTTPException, status
from app.models.trademark import Trademark
from app.schemas.user import User


class TrademarkPermissions:
    
    @staticmethod
    def check_can_upload_documents(trademark: Trademark, current_user: User) -> None:
        is_owner = trademark.created_by == current_user.id
        is_assigned_editor = (
            current_user.role == "editor" and 
            trademark.assigned_editor == current_user.id
        )
        is_admin = current_user.role == "admin"
        
        if not (is_owner or is_assigned_editor or is_admin):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You don't have permission to upload documents for this trademark"
            )
    
    @staticmethod
    def check_editor_assigned(trademark: Trademark, current_user: User) -> None:
        if current_user.role == "editor" and trademark.assigned_editor != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not assigned to this trademark"
            )
    
    @staticmethod
    def check_can_register(current_user: User) -> None:
        if current_user.role not in ["client", "editor", "admin"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only clients can register trademarks"
            )
