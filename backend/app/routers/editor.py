from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.schemas.user import User
from app.schemas.trademark import Trademark
from app.schemas.report import Report
from app.crud import trademark as trademark_crud
from app.crud import report as report_crud
from app.core.dependencies import require_editor

router = APIRouter(prefix="/api/editor", tags=["Editor"])


@router.get("/dashboard")
async def get_editor_dashboard(
    current_user: User = Depends(require_editor),
    db: Session = Depends(get_db)
):
    assigned_trademarks_count = len(trademark_crud.get_editor_trademarks(db=db, editor_id=current_user.id))
    all_reports = report_crud.get_editor_reports(db=db, editor_id=current_user.id)
    assigned_reports_count = len(all_reports)
    pending_reports_count = len([r for r in all_reports if r.status == "open"])
    
    return {
        "assigned_trademarks": assigned_trademarks_count,
        "assigned_reports": assigned_reports_count,
        "pending_reports": pending_reports_count
    }


@router.get("/trademarks", response_model=list[Trademark])
async def get_assigned_trademarks(
    current_user: User = Depends(require_editor),
    db: Session = Depends(get_db)
):
    trademarks = trademark_crud.get_editor_trademarks(db=db, editor_id=current_user.id)
    return trademarks


@router.get("/reports", response_model=list[Report])
async def get_assigned_reports(
    current_user: User = Depends(require_editor),
    db: Session = Depends(get_db)
):
    reports = report_crud.get_editor_reports(db=db, editor_id=current_user.id)
    return reports
