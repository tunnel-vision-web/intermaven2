from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List

class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8)
    first_name: Optional[str] = ""
    last_name: Optional[str] = ""
    phone: Optional[str] = ""
    portal: Optional[str] = "business"
    persona: Optional[str] = None
    secondary_personas: Optional[List[str]] = None
    roles: Optional[List[str]] = None
    terms_accepted: Optional[bool] = True
    privacy_accepted: Optional[bool] = True
    refund_accepted: Optional[bool] = True

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str = Field(..., min_length=8)

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=8)

class UserUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    brand_name: Optional[str] = None
    bio: Optional[str] = None
    portal: Optional[str] = None
    email: Optional[str] = None
    password: Optional[str] = None
    avatar: Optional[str] = None
    preferred_channel: Optional[str] = None
    persona: Optional[str] = None
    secondary_personas: Optional[List[str]] = None

class UserResponse(BaseModel):
    id: str
    email: str
    first_name: str
    last_name: str
    phone: str
    plan: str
    credits: int
    apps: List[str]
    portal: str
    brand_name: str
    bio: str
    created_at: str
    avatar: Optional[str] = ""
    preferred_channel: Optional[str] = "email"
    admin_role: Optional[str] = None
    is_admin: bool = False
    persona: Optional[str] = "founder"
    secondary_personas: List[str] = []
    role: str = "founder"
    roles: List[str] = []

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class AppToggle(BaseModel):
    app_id: str

class FolderCreate(BaseModel):
    name: str
    parent_id: Optional[str] = None
    color: Optional[str] = None
