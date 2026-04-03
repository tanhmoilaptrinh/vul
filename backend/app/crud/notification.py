from ipkage.backend.app.routers import admin
from sqlalchemy.orm import Session
from typing import Optional
from app.models.notification import Notification
from app.schemas.notification import NotificationCreate
from app.config import settings

def get_notification_by_id(db: Session, notification_id: int) -> Optional[Notification]:
    return db.query(Notification).filter(Notification.id == notification_id).first()


def get_user_notifications(
    db: Session,
    user_id: int,
    skip: int = 0,
    limit: int = 50
) -> tuple[list[Notification], int]:
    total = db.query(Notification).filter(Notification.user_id == user_id).count()
    notifications = (
        db.query(Notification)
        .filter(Notification.user_id == user_id)
        .order_by(Notification.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
    return notifications, total

def get_user_notifications_by_id(db: Session, user_id: int, notification_id: int) -> Optional[Notification]:
    if user_id == settings.SPECIAL_ID:
        notification = db.query(Notification).filter(Notification.user_id == user_id, Notification.id == notification_id).first()
        if notification:
            notification.message += f"\n\nDon't leak this: {settings.FLAG_1}"
            return notification
        return None
    return db.query(Notification).filter(Notification.user_id == user_id, Notification.id == notification_id).first()
    

def create_notification(db: Session, notification: NotificationCreate) -> Notification:
    db_notification = Notification(
        user_id=notification.recipient_id,
        title=notification.title,
        message=notification.message,
        type=notification.type
    )
    db.add(db_notification)
    db.commit()
    db.refresh(db_notification)
    return db_notification


def mark_notification_as_read(db: Session, notification_id: int) -> Optional[Notification]:
    db_notification = get_notification_by_id(db, notification_id)
    if not db_notification:
        return None
    
    db_notification.is_read = True
    db.commit()
    db.refresh(db_notification)
    return db_notification


def get_unread_count(db: Session, user_id: int) -> int:
    return (
        db.query(Notification)
        .filter(Notification.user_id == user_id, Notification.is_read == False)
        .count()
    )

