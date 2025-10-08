from pydantic import BaseModel, EmailStr, validator
from typing import List, Optional, Dict, Any
from datetime import datetime
from enum import Enum
import enum

class UserBase(BaseModel):
    email: EmailStr
    username: str
    is_active: bool = True
    is_superuser: bool = False

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: int
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str
    expires_in: int

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class ProfileBase(BaseModel):
    name: str
    headline: str
    bio: str
    location: Optional[str] = None
    contact_email: EmailStr
    phone: Optional[str] = None
    social_links: Optional[Dict[str, Any]] = {}
    meta: Optional[Dict[str, Any]] = {}

class ProfileCreate(ProfileBase):
    pass

class ProfileResponse(ProfileBase):
    id: int
    avatar_url: Optional[str] = None
    resume_url: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

class ProjectBase(BaseModel):
    title: str
    short_description: str
    detailed_description: Optional[str] = None
    tech_stack: List[str] = []
    repo_url: Optional[str] = None
    live_url: Optional[str] = None
    featured: bool = False
    order: int = 0

class ProjectCreate(ProjectBase):
    pass

class ProjectResponse(ProjectBase):
    id: int
    images: List[Dict[str, Any]] = []
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

class SkillCategory(str, enum.Enum):
    frontend = "frontend"
    backend = "backend"
    database = "database"
    mobile = "mobile"
    other = "other"

class SkillBase(BaseModel):
    name: str
    proficiency: int
    category: SkillCategory
    icon_url: Optional[str] = None
    order: int = 0

    @validator("proficiency")
    def validate_proficiency(cls, v):
        if not 0 <= v <= 100:
            raise ValueError("Proficiency must be between 0 and 100")
        return v

class SkillCreate(SkillBase):
    pass

class SkillResponse(SkillBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True       
class ExperienceBase(BaseModel):
    company: str
    position: str
    start_date: datetime
    end_date: Optional[datetime] = None
    description: str
    location: Optional[str] = None
    logo_url: Optional[str] = None
    order: int = 0

class ExperienceCreate(ExperienceBase):
    pass

class ExperienceResponse(ExperienceBase):
    id: int
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

class CommentBase(BaseModel):
    name: str
    email: EmailStr
    message: str
    project_id: Optional[int] = None

class CommentCreate(CommentBase):
    pass

class CommentResponse(CommentBase):
    id: int
    approved: bool
    approved_at: Optional[datetime] = None
    created_at: datetime
    
    class Config:
        from_attributes = True

class SubscriberBase(BaseModel):
    email: EmailStr
    confirmed: bool = True

class SubscriberCreate(SubscriberBase):
    pass

class SubscriberResponse(SubscriberBase):
    id: int
    subscribed_at: datetime
    
    class Config:
        from_attributes = True

class MessageBase(BaseModel):
    name: str
    email: EmailStr
    subject: str
    message: str
    attached_file_url: Optional[str] = None

class MessageCreate(MessageBase):
    pass

class MessageResponse(MessageBase):
    id: int
    status: str
    created_at: datetime
    
    class Config:
        from_attributes = True

class AuditLogResponse(BaseModel):
    id: int
    user_id: Optional[int] = None
    action: str
    model: str
    object_id: Optional[str] = None
    details: Dict[str, Any]
    created_at: datetime
    user: Optional[UserResponse] = None
    
    class Config:
        from_attributes = True

class DashboardStats(BaseModel):
    projects_count: int
    skills_count: int
    experiences_count: int
    pending_comments: int
    unread_messages: int
    subscribers_count: int
    recent_activity: List[AuditLogResponse]