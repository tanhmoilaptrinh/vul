from sqlalchemy.orm import Session
from typing import Optional
from app.models.report import Report
from app.schemas.report import ReportCreate, ReportUpdate


def get_report_by_id(db: Session, report_id: int) -> Optional[Report]:
    return db.query(Report).filter(Report.id == report_id).first()


def get_reports(db: Session, skip: int = 0, limit: int = 100) -> tuple[list[Report], int]:
    total = db.query(Report).count()
    reports = db.query(Report).offset(skip).limit(limit).all()
    return reports, total


def create_report(db: Session, report: ReportCreate, user_id: int) -> Report:
    db_report = Report(
        user_id=user_id,
        trademark_id=report.trademark_id,
        title=report.title,
        content=report.content,
        priority=report.priority,
        status="open"
    )
    db.add(db_report)
    db.commit()
    db.refresh(db_report)
    return db_report


def update_report(
    db: Session,
    report_id: int,
    report_update: ReportUpdate
) -> Optional[Report]:
    db_report = get_report_by_id(db, report_id)
    if not db_report:
        return None
    
    update_data = report_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_report, field, value)
    
    db.commit()
    db.refresh(db_report)
    return db_report


def assign_editor_to_report(db: Session, report_id: int, editor_id: int) -> Optional[Report]:
    db_report = get_report_by_id(db, report_id)
    if not db_report:
        return None
    
    db_report.assigned_editor = editor_id
    db.commit()
    db.refresh(db_report)
    return db_report


def get_user_reports(db: Session, user_id: int) -> list[Report]:
    return db.query(Report).filter(Report.user_id == user_id).all()


def get_editor_reports(db: Session, editor_id: int) -> list[Report]:
    return db.query(Report).filter(Report.assigned_editor == editor_id).all()


def get_open_reports(db: Session) -> list[Report]:
    return db.query(Report).filter(Report.status == "open").all()
