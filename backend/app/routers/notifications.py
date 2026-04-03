from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.schemas.notification import Notification, NotificationCreate, NotificationList
from app.schemas.user import User
from app.crud import notification as notification_crud
from app.core.dependencies import get_current_user, require_editor

router = APIRouter(prefix="/api/notifications", tags=["Notifications"])


@router.get("", response_model=NotificationList)
async def get_my_notifications(
    skip: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=10),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    notifications, total = notification_crud.get_user_notifications(
        db=db,
        user_id=current_user.id,
        skip=skip,
        limit=limit
    )
    
    return {
        "total": total,
        "data": notifications
    }

@router.get("/{user_id}/{notification_id}", response_model=Notification)
async def get_user_notification_by_id(
    user_id: int,
    notification_id: int,
    db: Session = Depends(get_db)
):
    notification = notification_crud.get_user_notifications_by_id(db, user_id=user_id, notification_id=notification_id)
    if not notification:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found"
        )
    return notification

@router.put("/{notification_id}/read", response_model=Notification)
async def mark_notification_as_read(
    notification_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    notification = notification_crud.get_notification_by_id(db, notification_id=notification_id)
    if not notification:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found"
        )
    
    if notification.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have permission to update this notification"
        )
    
    updated_notification = notification_crud.mark_notification_as_read(
        db=db,
        notification_id=notification_id
    )
    
    return updated_notification


@router.post("", response_model=Notification, status_code=status.HTTP_201_CREATED)
async def send_notification(
    notification: NotificationCreate,
    current_user: User = Depends(require_editor),
    db: Session = Depends(get_db)
):
    new_notification = notification_crud.create_notification(
        db=db,
        notification=notification
    )
    
    return new_notification


@router.get("/unread-count")
async def get_unread_count(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    count = notification_crud.get_unread_count(db=db, user_id=current_user.id)
    return {"unread_count": count}
