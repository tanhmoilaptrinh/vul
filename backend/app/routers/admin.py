from fastapi import APIRouter, Depends, HTTPException, status, Query
from fastapi.responses import StreamingResponse, FileResponse
from sqlalchemy.orm import Session
from pathlib import Path
import subprocess
import os
import tempfile
from app.db.database import get_db
from app.schemas.user import User, UserUpdateRole
from app.schemas.trademark import Trademark, TrademarkApprove, TrademarkDeny, TrademarkAssignEditor
from app.schemas.report import Report, ReportList, ReportAdminUpdate
from app.crud import user as user_crud
from app.crud import trademark as trademark_crud
from app.crud import report as report_crud
from app.core.dependencies import require_admin

router = APIRouter(prefix="/api/admin", tags=["Admin"])


@router.get("/dashboard")
async def get_admin_dashboard(
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    from app.models.user import User as UserModel
    from app.models.trademark import Trademark as TrademarkModel
    from app.models.report import Report as ReportModel
    
    total_users = db.query(UserModel).count()
    total_trademarks = db.query(TrademarkModel).count()
    pending_applications = db.query(TrademarkModel).filter(TrademarkModel.status == "pending").count()
    open_reports = db.query(ReportModel).filter(ReportModel.status == "open").count()
    active_editors = db.query(UserModel).filter(UserModel.role == "editor").count()
    
    return {
        "total_users": total_users,
        "total_trademarks": total_trademarks,
        "pending_applications": pending_applications,
        "open_reports": open_reports,
        "active_editors": active_editors
    }


@router.get("/users", response_model=list[User])
async def get_all_users(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    users = user_crud.get_users(db=db, skip=skip, limit=limit)
    return users


@router.put("/users/{user_id}/role", response_model=User)
async def change_user_role(
    user_id: int,
    role_update: UserUpdateRole,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    user = user_crud.update_user_role(db=db, user_id=user_id, role=role_update.role)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    return user


@router.get("/applications", response_model=list[Trademark])
async def get_pending_applications(
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    applications = trademark_crud.get_pending_applications(db=db)
    return applications


@router.post("/applications/{application_id}/approve", response_model=Trademark)
async def approve_application(
    application_id: int,
    approve_data: TrademarkApprove,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    trademark = trademark_crud.approve_trademark(
        db=db,
        trademark_id=application_id,
        order_number=approve_data.order_number,
        registration_date=approve_data.registration_date
    )
    
    if not trademark:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found"
        )
    
    return trademark


@router.post("/applications/{application_id}/deny", response_model=Trademark)
async def deny_application(
    application_id: int,
    deny_data: TrademarkDeny,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    trademark = trademark_crud.deny_trademark(db=db, trademark_id=application_id)
    
    if not trademark:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found"
        )
    
    return trademark


@router.post("/trademarks/{trademark_id}/assign-editor", response_model=Trademark)
async def assign_editor_to_trademark(
    trademark_id: int,
    assign_data: TrademarkAssignEditor,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    # Verify editor exists and has editor role
    editor = user_crud.get_user_by_id(db, user_id=assign_data.editor_id)
    if not editor or editor.role not in ["editor", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid editor ID or user is not an editor"
        )
    
    trademark = trademark_crud.assign_editor(
        db=db,
        trademark_id=trademark_id,
        editor_id=assign_data.editor_id
    )
    
    if not trademark:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trademark not found"
        )
    
    return trademark


@router.get("/reports", response_model=ReportList)
async def get_all_reports(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    reports, total = report_crud.get_reports(db=db, skip=skip, limit=limit)
    return {
        "total": total,
        "data": reports
    }


@router.get("/reports/{report_id}", response_model=Report)
async def get_report_detail(
    report_id: int,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    report = report_crud.get_report_by_id(db, report_id=report_id)
    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Report not found"
        )
    return report


@router.put("/reports/{report_id}", response_model=Report)
async def update_report_admin(
    report_id: int,
    report_update: ReportAdminUpdate,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    report = report_crud.get_report_by_id(db, report_id=report_id)
    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Report not found"
        )
    
    updated = False
    
    if report_update.assigned_editor_id is not None:
        report.assigned_editor = report_update.assigned_editor_id
        updated = True
    
    if report_update.priority is not None:
        report.priority = report_update.priority
        updated = True
    
    if report_update.admin_notes is not None:
        pass
    
    if updated:
        db.commit()
        db.refresh(report)
    
    return report

@router.get("/backup-trademarks")
async def get_backup_trademarks(
    backup_name: str = Query(default="backup_trademarks", description="Name of the backup file"),
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    if not backup_name.endswith(".tar.gz"):
        backup_name = f"{backup_name}.tar.gz"

    backup_path = os.path.join("/tmp/", backup_name)
    
    source_dir = Path("uploads/trademarks")
    
    if not source_dir.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trademarks uploads directory not found"
        )
    
    try:
        result = os.system(f"tar -czf {backup_path} -C {str(source_dir.parent)} {source_dir.name}")
        
        if result != 0:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to create backup"
            )
        
        if not os.path.exists(backup_path):
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Backup file was not created"
            )
        
        def cleanup_file():
            try:
                if os.path.exists(backup_path):
                    os.remove(backup_path)
            except Exception:
                pass
        
        def generate():
            try:
                with open(backup_path, "rb") as f:
                    while True:
                        chunk = f.read(8192)  # Read in 8KB chunks
                        if not chunk:
                            break
                        yield chunk
            finally:
                cleanup_file()
        
        return StreamingResponse(
            generate(),
            media_type="application/gzip",
            headers={
                "Content-Disposition": f"attachment; filename={backup_name}",
                "Content-Type": "application/gzip"
            }
        )
        
    except subprocess.TimeoutExpired:
        if os.path.exists(backup_path):
            os.remove(backup_path)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Backup operation timed out"
        )
    except Exception as e:
        if os.path.exists(backup_path):
            os.remove(backup_path)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error: {str(e)}"
        )