from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.schemas.report import Report, ReportCreate, ReportUpdate, ReportList
from app.schemas.user import User
from app.crud import report as report_crud
from app.crud import trademark as trademark_crud
from app.core.dependencies import get_current_user, require_editor

router = APIRouter(prefix="/api/reports", tags=["Reports"])


@router.post("", response_model=Report, status_code=status.HTTP_201_CREATED)
async def create_report(
    report: ReportCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    trademark = trademark_crud.get_trademark_by_id(db, trademark_id=report.trademark_id)
    if not trademark:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trademark not found"
        )
    
    new_report = report_crud.create_report(
        db=db,
        report=report,
        user_id=current_user.id
    )
    
    return new_report


@router.get("/{report_id}", response_model=Report)
async def get_report(
    report_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    report = report_crud.get_report_by_id(db, report_id=report_id)
    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Report not found"
        )
    
    if current_user.role not in ["editor", "admin"]:
        if report.user_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You don't have permission to view this report"
            )
    
    return report


@router.put("/{report_id}", response_model=Report)
async def update_report(
    report_id: int,
    report_update: ReportUpdate,
    current_user: User = Depends(require_editor),
    db: Session = Depends(get_db)
):
    report = report_crud.get_report_by_id(db, report_id=report_id)
    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Report not found"
        )
    
    if current_user.role == "editor" and report.assigned_editor != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not assigned to this report"
        )
    
    updated_report = report_crud.update_report(
        db=db,
        report_id=report_id,
        report_update=report_update
    )
    
    return updated_report
