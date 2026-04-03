from fastapi import APIRouter, Depends, HTTPException, status, Query, File, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from typing import Optional, List
from pathlib import Path

from app.db.database import get_db
from app.schemas.trademark import (
    Trademark,
    TrademarkCreate,
    TrademarkUpdate,
    TrademarkList,
    TrademarkApprove,
    TrademarkDeny,
    TrademarkAssignEditor,
)
from app.schemas.user import User
from app.crud import trademark as trademark_crud
from app.core.dependencies import get_current_user, require_admin, require_editor
from app.services.document_service import DocumentService
from app.core.permissions import TrademarkPermissions
from app.services.trademark_service import TrademarkService

router = APIRouter(prefix="/api/trademarks", tags=["Trademarks"])

# Initialize document service
DOCUMENTS_DIR = Path("documents")
DOCUMENTS_DIR.mkdir(parents=True, exist_ok=True)
document_service = DocumentService(DOCUMENTS_DIR)


@router.get("", response_model=TrademarkList)
async def search_trademarks(
    query: Optional[str] = Query(None, description="Search term"),
    status: Optional[str] = Query(None, description="Filter by status"),
    class_number: Optional[str] = Query(None, description="Filter by class number"),
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(20, ge=1, le=100, description="Results per page"),
    db: Session = Depends(get_db),
):
    skip = (page - 1) * limit

    forced_status = "registered"

    trademarks = trademark_crud.get_trademarks(
        db=db,
        skip=skip,
        limit=limit,
        query=query,
        status=forced_status,
        class_number=class_number,
    )
    total = trademark_crud.get_total_trademarks(
        db=db,
        query=query,
        status=forced_status,
        class_number=class_number,
    )

    return TrademarkList(
        total=total, page=page, limit=limit, data=trademarks
    )

@router.get("/{trademark_id}", response_model=Trademark)
async def get_trademark(trademark_id: int, db: Session = Depends(get_db)):
    trademark = trademark_crud.get_trademark_by_id(db, trademark_id=trademark_id)
    if not trademark:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Trademark not found"
        )

    return trademark


@router.post("/register", response_model=Trademark, status_code=status.HTTP_201_CREATED)
async def register_trademark(
    trademark: TrademarkCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    TrademarkPermissions.check_can_register(current_user)
    TrademarkService.check_trademark_limit(db, current_user)

    new_trademark = TrademarkService.create_trademark_application(
        db=db, trademark=trademark, user_id=current_user.id
    )

    return new_trademark


@router.post("/{trademark_id}/upload-documents", response_model=dict)
async def upload_trademark_documents(
    trademark_id: int,
    documents: List[UploadFile] = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    trademark = trademark_crud.get_trademark_by_id(db, trademark_id=trademark_id)
    if not trademark:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Trademark not found"
        )

    TrademarkPermissions.check_can_upload_documents(trademark, current_user)

    result = await document_service.upload_and_convert_documents(
        trademark_id=trademark_id, documents=documents
    )

    return result


@router.get("/applications/{application_id}", response_model=Trademark)
async def get_application_details(
    application_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    trademark = trademark_crud.get_trademark_by_id(db, trademark_id=application_id)
    if not trademark:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Application not found"
        )

    return trademark


@router.put("/{trademark_id}", response_model=Trademark)
async def update_trademark(
    trademark_id: int,
    trademark_update: TrademarkUpdate,
    current_user: User = Depends(require_editor),
    db: Session = Depends(get_db),
):
    trademark = trademark_crud.get_trademark_by_id(db, trademark_id=trademark_id)
    if not trademark:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Trademark not found"
        )

    TrademarkPermissions.check_editor_assigned(trademark, current_user)

    updated_trademark = trademark_crud.update_trademark(
        db=db, trademark_id=trademark_id, trademark_update=trademark_update
    )

    return updated_trademark


@router.post("/{trademark_id}/upload-image", response_model=Trademark)
async def upload_trademark_image(
    trademark_id: int,
    image_source: str = Query(..., pattern="^(url|file)$"),
    image_url: Optional[str] = Query(None),
    image_file: Optional[str] = Query(None),
    current_user: User = Depends(require_editor),
    db: Session = Depends(get_db),
):
    trademark = trademark_crud.get_trademark_by_id(db, trademark_id=trademark_id)
    if not trademark:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Trademark not found"
        )

    TrademarkPermissions.check_editor_assigned(trademark, current_user)

    updated_trademark = TrademarkService.update_trademark_image(
        db=db,
        trademark=trademark,
        image_source=image_source,
        image_url=image_url,
        image_file=image_file,
    )

    return updated_trademark


@router.get("/{trademark_id}/documents")
async def list_trademark_documents(trademark_id: int, db: Session = Depends(get_db)):
    trademark = trademark_crud.get_trademark_by_id(db, trademark_id=trademark_id)
    if not trademark:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Trademark not found"
        )

    return document_service.list_documents(trademark_id)


@router.get("/{trademark_id}/documents/view")
async def get_trademark_document(
    trademark_id: int, file: str, db: Session = Depends(get_db)
):
    trademark = trademark_crud.get_trademark_by_id(db, trademark_id=trademark_id)
    if not trademark:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Trademark not found"
        )

    file_path, media_type = document_service.get_document_path(trademark_id, file)
    if "env" in str(file_path):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden"
        )
    return FileResponse(path=str(file_path), media_type=media_type, filename=file)


@router.post("/{trademark_id}/cache/upload", response_model=dict)
async def upload_processing_cache(
    trademark_id: int,
    cache_file: UploadFile = File(...),
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    trademark = trademark_crud.get_trademark_by_id(db, trademark_id=trademark_id)
    if not trademark:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Trademark not found"
        )

    result = await document_service.upload_cache_file(
        trademark_id=trademark_id, cache_file=cache_file
    )

    return result


@router.post("/{trademark_id}/cache/restore", response_model=dict)
async def restore_processing_cache(
    trademark_id: int,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    trademark = trademark_crud.get_trademark_by_id(db, trademark_id=trademark_id)
    if not trademark:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Trademark not found"
        )

    result = document_service.restore_from_cache(trademark_id)

    return result
