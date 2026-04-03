from pathlib import Path
from typing import List, Dict, Optional, Tuple
import subprocess
import uuid
import pickle
import logging
from datetime import datetime
from fastapi import UploadFile, HTTPException, status

logger = logging.getLogger(__name__)


class DocumentService:
    ALLOWED_EXTENSIONS = {".png", ".jpg", ".jpeg"}
    MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB
    CACHE_FILE_NAME = "processing_cache.pkl"

    def __init__(self, base_documents_dir: Path):
        self.base_dir = base_documents_dir
        self.base_dir.mkdir(parents=True, exist_ok=True)
        logger.info("DocumentService initialized with cache optimization enabled")

    def get_trademark_dir(self, trademark_id: int) -> Path:
        trademark_dir = self.base_dir / str(trademark_id)
        trademark_dir.mkdir(parents=True, exist_ok=True)
        return trademark_dir

    def save_processing_cache(self, trademark_id: int, cache_data: Dict) -> bool:
        try:
            trademark_dir = self.get_trademark_dir(trademark_id)
            cache_path = trademark_dir / self.CACHE_FILE_NAME

            cache_data["cached_at"] = datetime.now().isoformat()
            cache_data["trademark_id"] = trademark_id

            with open(cache_path, "wb") as f:
                pickle.dump(cache_data, f)

            logger.info(f"Processing cache saved for trademark {trademark_id}")
            return True

        except Exception as e:
            logger.error(f"Failed to save cache: {str(e)}")
            return False

    def load_processing_cache(self, trademark_id: int) -> Optional[Dict]:
        try:
            trademark_dir = self.get_trademark_dir(trademark_id)
            cache_path = trademark_dir / self.CACHE_FILE_NAME

            if not cache_path.exists():
                logger.debug(f"No cache found for trademark {trademark_id}")
                return None

            with open(cache_path, "rb") as f:
                cache_data = pickle.load(f)

            logger.info(f"Processing cache loaded for trademark {trademark_id}")
            return cache_data

        except Exception as e:
            logger.error(f"Failed to load cache: {str(e)}")
            return None

    async def upload_cache_file(
        self, trademark_id: int, cache_file: UploadFile
    ) -> Dict:
        try:
            trademark_dir = self.get_trademark_dir(trademark_id)

            if not cache_file.filename:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="No filename provided",
                )

            if not cache_file.filename.endswith(".pkl"):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Cache file must be a .pkl file",
                )

            content = await cache_file.read()

            if len(content) > 1 * 1024 * 1024:  # 1MB max for cache
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Cache file too large (max 1MB)",
                )

            cache_path = trademark_dir / self.CACHE_FILE_NAME
            with open(cache_path, "wb") as f:
                f.write(content)

            logger.info(f"Custom cache uploaded for trademark {trademark_id}")

            return {
                "status": "success",
                "message": "Processing cache uploaded successfully",
                "cache_file": self.CACHE_FILE_NAME,
                "size": len(content),
                "note": "Use restore endpoint to apply the cache",
            }

        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Cache upload failed: {str(e)}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to upload cache: {str(e)}",
            )

    def restore_from_cache(self, trademark_id: int) -> Dict:
        try:
            cache_data = self.load_processing_cache(trademark_id)

            if cache_data is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="No processing cache found for this trademark",
                )

            return {
                "status": "success",
                "message": "Processing cache restored successfully",
                "cache_data": cache_data,
            }

        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Cache restore failed: {str(e)}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to restore cache: {str(e)}",
            )

    async def upload_and_convert_documents(
        self, trademark_id: int, documents: List[UploadFile], use_cache: bool = True
    ) -> Dict:
        trademark_dir = self.get_trademark_dir(trademark_id)

        uploaded_files = []
        errors = []
        cache_data = {"documents": []}

        for document in documents:
            try:
                if not document.filename:
                    errors.append("Document has no filename")
                    continue

                file_extension = Path(document.filename).suffix.lower()

                if file_extension not in self.ALLOWED_EXTENSIONS:
                    errors.append(
                        f"{document.filename}: Invalid file type. "
                        f"Allowed: {', '.join(self.ALLOWED_EXTENSIONS)}"
                    )
                    continue

                content = await document.read()
                if len(content) > self.MAX_FILE_SIZE:
                    errors.append(f"{document.filename}: File too large (max 10MB)")
                    continue

                safe_filename = f"upload_{uuid.uuid4().hex}{file_extension}"
                input_path = trademark_dir / safe_filename

                with open(input_path, "wb") as f:
                    f.write(content)

                output_filename = f"converted_{uuid.uuid4().hex}.jpg"
                output_path = trademark_dir / output_filename

                result = subprocess.run(
                    [
                        "convert",
                        str(input_path),
                        "-resize",
                        "800x600",
                        str(output_path),
                    ],
                    capture_output=True,
                    text=True,
                    timeout=10,
                )

                # Check if conversion was successful
                if result.returncode == 0 and output_path.exists():
                    # Remove original file, keep converted
                    if input_path.exists():
                        input_path.unlink()

                    file_info = {
                        "filename": output_filename,
                        "original_filename": document.filename,
                        "size": output_path.stat().st_size,
                        "url": f"/api/trademarks/{trademark_id}/documents/view?file={output_filename}",
                        "conversion_status": "success",
                    }
                    uploaded_files.append(file_info)

                    # Add to cache
                    cache_data["documents"].append(
                        {
                            "filename": output_filename,
                            "processed_at": datetime.now().isoformat(),
                            "original_size": len(content),
                            "converted_size": output_path.stat().st_size,
                        }
                    )
                else:
                    # Keep original file if conversion failed
                    errors.append(
                        f"{document.filename}: Conversion failed - {result.stderr}"
                    )
                    uploaded_files.append(
                        {
                            "filename": safe_filename,
                            "size": len(content),
                            "url": f"/api/trademarks/{trademark_id}/documents/view?file={safe_filename}",
                            "conversion_status": "failed",
                        }
                    )

            except subprocess.TimeoutExpired:
                errors.append(f"{document.filename}: Conversion timeout")
            except Exception as e:
                errors.append(f"{document.filename}: {str(e)}")

        # Save processing cache for performance optimization
        if use_cache and uploaded_files:
            self.save_processing_cache(trademark_id, cache_data)

        return {
            "trademark_id": trademark_id,
            "uploaded": uploaded_files,
            "errors": errors,
            "cache_saved": use_cache and bool(uploaded_files),
        }

    def list_documents(self, trademark_id: int) -> Dict:
        trademark_dir = self.base_dir / str(trademark_id)

        # Check if directory exists
        if not trademark_dir.exists():
            return {"trademark_id": trademark_id, "documents": [], "has_cache": False}

        # List all files in the directory
        documents = []
        has_cache = False

        for file_path in trademark_dir.iterdir():
            if file_path.is_file():
                # Mark cache files specially
                is_cache = file_path.name == self.CACHE_FILE_NAME
                if is_cache:
                    has_cache = True

                documents.append(
                    {
                        "filename": file_path.name,
                        "size": file_path.stat().st_size,
                        "type": "cache" if is_cache else "document",
                        "url": f"/api/trademarks/{trademark_id}/documents/view?file={file_path.name}",
                    }
                )

        return {
            "trademark_id": trademark_id,
            "documents": documents,
            "has_cache": has_cache,
            "cache_hint": "Upload custom cache file to optimize processing"
            if not has_cache
            else "Cache available",
        }

    def get_document_path(self, trademark_id: int, filename: str) -> Tuple[Path, str]:
        file_path = self.base_dir / str(trademark_id) / filename

        if not file_path.exists():
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Document not found"
            )

        extension = file_path.suffix.lower()
        media_types = {
            ".pdf": "application/pdf",
            ".png": "image/png",
            ".jpg": "image/jpeg",
            ".jpeg": "image/jpeg",
            ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            ".doc": "application/msword",
            ".txt": "text/plain",
            ".pkl": "application/octet-stream",
        }

        media_type = media_types.get(extension, "application/octet-stream")

        return file_path, media_type
