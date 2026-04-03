from pydantic_settings import BaseSettings
from typing import Optional
from dotenv import load_dotenv
import os
from random import choice
load_dotenv()

class Settings(BaseSettings):
    DATABASE_URL: str = os.getenv("DATABASE_URL")
    SECRET_KEY: str = os.getenv("SECRET_KEY")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    OTP_EXPIRE_MINUTES: int = 3
    BACKUP_URL: str = "https://github.com/sillymeomeo/ipkage"
    BACKUP_AUTH: str = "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"
    # Application
    APP_NAME: str = "IP-Kage"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False

    # Flag
    FLAG_1: str = os.getenv("FLAG_1")
    FLAG_3: str = os.getenv("FLAG_3")
    SPECIAL_ID: int = choice([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    
    # CORS - Allow all origins in debug mode, otherwise use specific origins
    CORS_ORIGINS: list[str] = ["*"] if DEBUG else ["http://frontend:3000", "http://backend:8000"]
    
    # class Config:
    #     env_file = ".env"
    #     case_sensitive = True

settings = Settings()
