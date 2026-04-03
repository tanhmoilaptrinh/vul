from typing import Optional, Tuple
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.services.image_service import ImageService
from app.crud import trademark as trademark_crud
from app.crud import user as user_crud
from app.schemas.trademark import TrademarkCreate, TrademarkCreateDB, TrademarkUpdate
from app.schemas.user import User
from app.models.trademark import Trademark


class TrademarkService:

    @staticmethod
    def check_trademark_limit(db: Session, user: User) -> None:
        if user.role == "client":
            trademark_count = user_crud.get_user_trademark_count(db, user_id=user.id)
            if trademark_count >= 2:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Maximum 2 trademarks allowed. Contact admin to upgrade."
                )
    
    @staticmethod
    def process_trademark_image(
        image_source: str,
        image_url: Optional[str] = None,
        image_file: Optional[str] = None,
        max_size: int = 5 * 1024 * 1024
    ) -> Optional[str]:
        processed_image_url = None
        
        if image_source == "url" and image_url:
            # Download and save image from URL
            file_path, error = ImageService.save_image_from_url(image_url, max_size=max_size)
            if error:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Image upload failed: {error}"
                )
            processed_image_url = file_path
            # Resize image
            if file_path:
                ImageService.resize_image(file_path)
                
        elif image_source == "file" and image_file:
            # Save base64 encoded image
            file_path, error = ImageService.save_base64_image(image_file, max_size=max_size)
            if error:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Image upload failed: {error}"
                )
            processed_image_url = file_path
            # Resize image
            if file_path:
                ImageService.resize_image(file_path)
        
        return processed_image_url
    
    @staticmethod
    def create_trademark_application(
        db: Session,
        trademark: TrademarkCreate,
        user_id: int
    ) -> Trademark:
        # Process image if provided
        image_url = TrademarkService.process_trademark_image(
            image_source=trademark.image_source,
            image_url=trademark.image_url,
            image_file=trademark.image_file,
            max_size=5 * 1024 * 1024
        )
        
        # Create trademark with processed image URL
        trademark_data = trademark.model_dump(exclude={"image_source", "image_file"})
        trademark_data["image_url"] = image_url
        
        trademark_create = TrademarkCreateDB(**trademark_data)
        
        new_trademark = trademark_crud.create_trademark(
            db=db,
            trademark=trademark_create,
            user_id=user_id
        )
        
        return new_trademark
    
    @staticmethod
    def update_trademark_image(
        db: Session,
        trademark: Trademark,
        image_source: str,
        image_url: Optional[str] = None,
        image_file: Optional[str] = None
    ) -> Trademark:
        # Process new image
        new_image_url = TrademarkService.process_trademark_image(
            image_source=image_source,
            image_url=image_url,
            image_file=image_file,
            max_size=10 * 1024 * 1024
        )
        
        if not new_image_url:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid image source or missing image data"
            )
        
        # Update trademark with new image URL
        trademark.image_url = new_image_url
        db.commit()
        db.refresh(trademark)
        
        return trademark
