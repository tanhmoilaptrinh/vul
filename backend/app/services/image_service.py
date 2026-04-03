import os
import base64
import uuid
from typing import Optional, Tuple
from pathlib import Path
from PIL import Image
from io import BytesIO
import requests


class ImageService:
    UPLOAD_DIR = Path("uploads/trademarks")
    ALLOWED_EXTENSIONS = {".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp"}
    MAX_FILE_SIZE = 10 * 1024 * 1024
    
    def __init__(self):
        self.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    
    @staticmethod
    def validate_image_extension(filename: str) -> bool:
        ext = Path(filename).suffix.lower()
        return ext in ImageService.ALLOWED_EXTENSIONS
    
    @staticmethod
    def generate_unique_filename(original_filename: str) -> str:
        ext = Path(original_filename).suffix.lower()
        unique_id = str(uuid.uuid4())
        return f"{unique_id}{ext}"
    
    @classmethod
    def save_base64_image(
        cls, 
        base64_data: str, 
        max_size: int = None
    ) -> Tuple[Optional[str], Optional[str]]:
        if max_size is None:
            max_size = cls.MAX_FILE_SIZE
            
        try:
            if "," in base64_data:
                base64_data = base64_data.split(",")[1]
            
            image_data = base64.b64decode(base64_data)
            
            if len(image_data) > max_size:
                return None, f"Image size exceeds maximum allowed size of {max_size // (1024 * 1024)}MB"
            
            image = Image.open(BytesIO(image_data))
            
            ext = f".{image.format.lower()}" if image.format else ".png"
            filename = f"{uuid.uuid4()}{ext}"
            file_path = cls.UPLOAD_DIR / filename
            
            image.save(str(file_path))
            
            return f"uploads/trademarks/{filename}", None
            
        except Exception as e:
            return None, f"Error processing image: {str(e)}"
    
    @classmethod
    def save_image_from_url(
        cls, 
        url: str, 
        max_size: int = None
    ) -> Tuple[Optional[str], Optional[str]]:
        if max_size is None:
            max_size = cls.MAX_FILE_SIZE
            
        try:
            headers = {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            }
            response = requests.get(url, headers=headers, timeout=10, stream=True)
            response.raise_for_status()
            
            content_type = response.headers.get("content-type", "")
            if not content_type.startswith("image/"):
                return None, "URL does not point to an image"
            
            content_length = response.headers.get("content-length")
            if content_length and int(content_length) > max_size:
                return None, f"Image size exceeds maximum allowed size of {max_size // (1024 * 1024)}MB"
            
            image_data = BytesIO()
            total_size = 0
            for chunk in response.iter_content(chunk_size=8192):
                total_size += len(chunk)
                if total_size > max_size:
                    return None, f"Image size exceeds maximum allowed size of {max_size // (1024 * 1024)}MB"
                image_data.write(chunk)
            
            image_data.seek(0)
            
            image = Image.open(image_data)
            
            ext = f".{image.format.lower()}" if image.format else ".png"
            filename = f"{uuid.uuid4()}{ext}"
            file_path = cls.UPLOAD_DIR / filename
            
            image.save(file_path)
            
            return f"uploads/trademarks/{filename}", None
            
        except requests.RequestException as e:
            return None, f"Error downloading image: {str(e)}"
        except Exception as e:
            return None, f"Error processing image: {str(e)}"
    
    @staticmethod
    def delete_image(file_path: str) -> bool:
        try:
            full_path = Path(file_path)
            if full_path.exists():
                full_path.unlink()
                return True
            return False
        except Exception as e:
            print(f"Error deleting image: {e}")
            return False
    
    @staticmethod
    def resize_image(
        image_path: str,
        max_width: int = 1200,
        max_height: int = 1200,
        quality: int = 85
    ) -> bool:
        try:
            image = Image.open(image_path)
            
            width, height = image.size
            if width <= max_width and height <= max_height:
                return True
            
            aspect = width / height
            if width > height:
                new_width = min(width, max_width)
                new_height = int(new_width / aspect)
            else:
                new_height = min(height, max_height)
                new_width = int(new_height * aspect)
            
            resized_image = image.resize((new_width, new_height), Image.Resampling.LANCZOS)
            
            resized_image.save(image_path, quality=quality, optimize=True)
            
            return True
            
        except Exception as e:
            print(f"Error resizing image: {e}")
            return False
    
    @staticmethod
    def create_thumbnail(
        image_path: str,
        thumbnail_size: Tuple[int, int] = (300, 300)
    ) -> Optional[str]:
        try:
            image = Image.open(image_path)
            
            image.thumbnail(thumbnail_size, Image.Resampling.LANCZOS)
            
            path = Path(image_path)
            thumbnail_filename = f"{path.stem}_thumb{path.suffix}"
            thumbnail_path = path.parent / thumbnail_filename
            
            image.save(thumbnail_path, quality=85, optimize=True)
            
            return str(thumbnail_path)
            
        except Exception as e:
            print(f"Error creating thumbnail: {e}")
            return None
