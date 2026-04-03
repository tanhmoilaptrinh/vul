from sqlalchemy.orm import Session
from sqlalchemy import or_, text
from typing import Optional
from datetime import date
from app.models.trademark import Trademark
from app.schemas.trademark import TrademarkCreate, TrademarkCreateDB, TrademarkUpdate


def get_trademark_by_id(db: Session, trademark_id: int) -> Optional[Trademark]:
    return db.query(Trademark).filter(Trademark.id == trademark_id).first()


def get_total_trademarks(db: Session, query: Optional[str] = None, status: Optional[str] = None, class_number: Optional[str] = None) -> int:
    count_sql = db.query(Trademark)
    if query:
        count_sql = count_sql.filter(or_(Trademark.mark_name.ilike(f"%{query}%"), Trademark.owner_name.ilike(f"%{query}%")))
    if status:
        count_sql = count_sql.filter(Trademark.status == status)
    if class_number:
        count_sql = count_sql.filter(Trademark.class_number == class_number)

    return count_sql.count()

def get_trademarks(
    db: Session,
    skip: int = 0,
    limit: int = 20,
    query: Optional[str] = None,
    status: Optional[str] = None,
    class_number: Optional[str] = None
) -> list[Trademark]:
    
    if query:
        sql = f"""
        SELECT * FROM trademarks 
        WHERE (mark_name ILIKE '%{query}%' OR owner_name ILIKE '%{query}%')
        """
        
        if status:
            sql += f" AND status = '{status}'"
        
        if class_number:
            sql += f" AND class_number = '{class_number}'"
        
        sql += f" LIMIT {limit} OFFSET {skip}"
        
        result = db.execute(text(sql))
        trademarks = [Trademark(**dict(row._mapping)) for row in result]
        
        return trademarks
    else:
        db_query = db.query(Trademark)
        
        if status:
            db_query = db_query.filter(Trademark.status == status)
        
        if class_number:
            db_query = db_query.filter(Trademark.class_number == class_number)
        
        trademarks = db_query.offset(skip).limit(limit).all()
        
        return trademarks


def create_trademark(db: Session, trademark: TrademarkCreateDB, user_id: int) -> Trademark:
    db_trademark = Trademark(
        mark_name=trademark.mark_name,
        owner_name=trademark.owner_name,
        owner_contact=trademark.owner_contact,
        owner_phone=trademark.owner_phone,
        class_number=trademark.class_number,
        description=trademark.description,
        image_url=trademark.image_url,
        application_date=date.today(),
        status="pending",
        created_by=user_id
    )
    db.add(db_trademark)
    db.commit()
    db.refresh(db_trademark)
    return db_trademark


def update_trademark(
    db: Session,
    trademark_id: int,
    trademark_update: TrademarkUpdate
) -> Optional[Trademark]:
    db_trademark = get_trademark_by_id(db, trademark_id)
    if not db_trademark:
        return None
    
    update_data = trademark_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_trademark, field, value)
    
    db.commit()
    db.refresh(db_trademark)
    return db_trademark


def approve_trademark(
    db: Session,
    trademark_id: int,
    order_number: str,
    registration_date: date
) -> Optional[Trademark]:
    db_trademark = get_trademark_by_id(db, trademark_id)
    if not db_trademark:
        return None
    
    db_trademark.status = "registered"
    db_trademark.order_number = order_number
    db_trademark.registration_date = registration_date
    
    db.commit()
    db.refresh(db_trademark)
    return db_trademark


def deny_trademark(db: Session, trademark_id: int) -> Optional[Trademark]:
    db_trademark = get_trademark_by_id(db, trademark_id)
    if not db_trademark:
        return None
    
    db_trademark.status = "rejected"
    db.commit()
    db.refresh(db_trademark)
    return db_trademark


def assign_editor(db: Session, trademark_id: int, editor_id: int) -> Optional[Trademark]:
    db_trademark = get_trademark_by_id(db, trademark_id)
    if not db_trademark:
        return None
    
    db_trademark.assigned_editor = editor_id
    db.commit()
    db.refresh(db_trademark)
    return db_trademark


def get_user_trademarks(db: Session, user_id: int) -> list[Trademark]:
    return db.query(Trademark).filter(Trademark.created_by == user_id).all()


def get_editor_trademarks(db: Session, editor_id: int) -> list[Trademark]:
    return db.query(Trademark).filter(Trademark.assigned_editor == editor_id).all()


def get_pending_applications(db: Session) -> list[Trademark]:
    return db.query(Trademark).filter(Trademark.status == "pending").all()
