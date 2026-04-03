from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from datetime import timedelta
from app.db.database import get_db
from app.schemas.user import UserCreate, Token, User as UserSchema
from app.schemas.notification import NotificationCreate
from app.schemas.auth import ForgotPassword, VerifyOTP
from app.crud import user as user_crud
from app.core.security import verify_password, create_access_token, get_password_hash
from app.core.dependencies import get_current_user
from app.config import settings
from app.crud import notification as notification_crud
from app.crud import otp as otp_crud

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/register", response_model=UserSchema, status_code=status.HTTP_201_CREATED)
async def register(user: UserCreate, db: Session = Depends(get_db)):
    # Check if user already exists
    db_user = user_crud.get_user_by_email(db, email=user.email)
    if db_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # Create new user
    new_user = user_crud.create_user(db=db, user=user)
    notification = NotificationCreate(
            recipient_id=new_user.id,
            title="Đăng ký thành công",
            message="Chào mừng bạn đến với IP-Kage, hãy trải nghiệm tính năng hiện có của chúng tôi.",
            type="welcome"
        )
    notification_crud.create_notification(db, notification)
    return new_user


@router.post("/login", response_model=Token)
async def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):
    # Get user by email
    user = user_crud.get_user_by_email(db, email=form_data.username)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Verify password
    if not verify_password(form_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Create access token
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.email, "role": user.role},
        expires_delta=access_token_expires
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }

@router.post("/forgot-password")
async def forgot_password(
    forgot_password: ForgotPassword,
    db: Session = Depends(get_db)
):
    user = user_crud.get_user_by_email(db, email=forgot_password.email)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    if forgot_password.email == "bot@ipkage.vn":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Bot user cannot request password reset"
        )
    otp = otp_crud.create_otp(db, forgot_password.email)
    if otp:
        notification = NotificationCreate(
            recipient_id=user.id,
            title="Yêu cầu thay đổi mật khẩu",
            message="Hệ thống ghi nhận bạn đang yêu cầu thay đổi mật khẩu, nếu không phải bạn vui lòng bỏ qua thông báo này",
            type="forgot_password"
        )
        notification_crud.create_notification(db, notification)
        return {"status": "success"}
    else:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to send password reset email"
        )

@router.post("/verify-otp")
async def verify_otp(
    verify_otp: VerifyOTP,
    db: Session = Depends(get_db)
):
    user = user_crud.get_user_by_email(db, email=verify_otp.email)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    if otp_crud.verify_otp(db, verify_otp.email, verify_otp.otp):
        hashed_password = get_password_hash(verify_otp.new_password)
        user_crud.update_user_password(db, user.id, hashed_password)
        notification = NotificationCreate(
            recipient_id=user.id,
            title="Mật khẩu đã được thay đổi",
            message="Mật khẩu đã được thay đổi thành công",
            type="password_reset"
        )
        notification_crud.create_notification(db, notification)
        return {"status": "success"}
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid OTP"
        )

@router.get("/me", response_model=UserSchema)
async def get_current_user_info(
    current_user: UserSchema = Depends(get_current_user)
):
    return current_user

@router.get("/secret")
async def get_secret(
    current_user: UserSchema = Depends(get_current_user)
):
    if current_user.email != "bot@ipkage.vn":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to access this endpoint"
        )
    return {"secret": settings.FLAG_3}
