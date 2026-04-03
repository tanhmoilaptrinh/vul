from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from typing import Optional
import random
import string
from app.models.otp import OTPCode
from app.config import settings
import hashlib
from sqlalchemy import or_

def generate_otp() -> str:
    return ''.join(random.choices(string.digits, k=6))


def create_otp(db: Session, email: str) -> OTPCode:
    otp_code = generate_otp()
    otp_hash = hashlib.md5(otp_code.encode()).hexdigest()
    cleanup_expired_otps(db)
    duplicate_otp = db.query(OTPCode).filter(OTPCode.email == email, OTPCode.is_used == False).first()
    expires_at = datetime.utcnow() + timedelta(minutes=settings.OTP_EXPIRE_MINUTES)
    
    if duplicate_otp:
        time_since_creation = datetime.utcnow() - duplicate_otp.created_at.replace(tzinfo=None)
        time_to_check = timedelta(minutes=1)
        
        if time_since_creation < time_to_check:
            return duplicate_otp

        db.delete(duplicate_otp)
        db.commit()
    
    db_otp = OTPCode(
        email=email,
        otp_code=otp_hash,
        expires_at=expires_at
    )
    db.add(db_otp)
    db.commit()
    db.refresh(db_otp)
    return db_otp


def verify_otp(db: Session, email: str, otp_code: str) -> bool:
    otp_hash = hashlib.md5(otp_code.encode()).hexdigest()
    db_otp = (
        db.query(OTPCode)
        .filter(
            OTPCode.email == email,
            OTPCode.otp_code == otp_hash,
            OTPCode.is_used == False,
            OTPCode.expires_at > datetime.utcnow()
        )
        .first()
    )
    
    if not db_otp:
        db_otp = (
            db.query(OTPCode)
            .filter(
                OTPCode.email == email,
                OTPCode.is_used == False,
                OTPCode.expires_at > datetime.utcnow()
            )
            .first()
        )
        if not db_otp:
            return False
        db_otp.is_used = True
        db.commit()
        db.refresh(db_otp)
        return False
    
    db_otp.is_used = True
    db.commit()
    return True

def cleanup_expired_otps(db: Session) -> int:
    result = (
        db.query(OTPCode)
        .filter(
            or_(
                OTPCode.expires_at < datetime.utcnow(), 
                OTPCode.is_used == True
            )
        )
        .delete()
    )
    db.commit()
    return result
