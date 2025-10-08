# main.py
from fastapi import FastAPI, Depends, HTTPException, status, BackgroundTasks, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse, FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from typing import List, Optional, Dict, Any
import os
import uuid
from datetime import datetime, timedelta
from pathlib import Path
import aiofiles
from PIL import Image, ImageOps
import io

from database import engine, get_db, init_db
from models import (
    User,
    Skill,
    Profile,
    Project,
    ProjectImage,
    Comment,
    Subscriber,
    Message,
    AuditLog
)
from schemas import (
    UserCreate, UserResponse, Token, ProfileCreate, ProfileResponse,
    ProjectCreate, ProjectResponse, SkillCreate, SkillResponse,
    ExperienceCreate, ExperienceResponse, CommentCreate, CommentResponse,
    SubscriberCreate, SubscriberResponse, MessageCreate, MessageResponse,
    AuditLogResponse, LoginRequest
)
from auth import (
    create_access_token, verify_password, get_password_hash,
    verify_token, get_current_user, SECRET_KEY, ALGORITHM, ACCESS_TOKEN_EXPIRE_MINUTES
)
from config import settings

# Import other services (kept if you use them elsewhere)
from email_service import send_email_notification
from tasks import process_image_upload, send_notification_email

app = FastAPI(
    title="DevVoyager Portfolio API",
    description="Advanced Portfolio Backend with FastAPI",
    version="2.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc"
)

# CORS - allow local dev origins widely; adjust for production
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # replace with settings.ALLOWED_HOSTS in prod
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ensure static dirs exist and mount
os.makedirs("static/uploads", exist_ok=True)
os.makedirs("static/images", exist_ok=True)
app.mount("/static", StaticFiles(directory="static"), name="static")


@app.on_event("startup")
async def startup_event():
    # Initialize DB (create tables, etc.)
    await init_db()
    print("✅ Database initialized successfully")

    # Create default admin user if not exists
    from sqlalchemy.future import select as _select
    from auth import get_password_hash as _get_password_hash
    from models import User as _User
    from database import get_db as _get_db

    async for db in _get_db():
        result = await db.execute(_select(_User).where(_User.email == "adelerekehinde01@gmail.com"))
        user = result.scalar_one_or_none()

        if not user:
            print("⚙️ Creating default admin user...")
            hashed_pw = _get_password_hash("admin1234")
            new_user = _User(
                email="adelerekehinde01@gmail.com",
                username="Admin",
                hashed_password=hashed_pw,
                is_active=True,
                is_superuser=True
            )
            db.add(new_user)
            await db.commit()
            print("✅ Default admin created: adelerekehinde01@gmail.com / admin1234")
        else:
            print("👤 Admin user already exists")


@app.get("/")
async def root():
    return {
        "message": "DevVoyager Portfolio API",
        "version": "2.0.0",
        "docs": "/api/docs",
        "status": "running"
    }


@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat(),
        "version": "2.0.0"
    }


# ------------------------
# Profile endpoints
# ------------------------
@app.get("/api/profile", response_model=ProfileResponse)
async def get_profile(db: AsyncSession = Depends(get_db)):
    """Get public profile data"""
    result = await db.execute(select(Profile))
    profile = result.scalar_one_or_none()

    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    return profile


@app.put("/api/profile", response_model=ProfileResponse)
async def update_profile(
    profile_data: ProfileCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Update profile (admin only)"""
    result = await db.execute(select(Profile))
    profile = result.scalar_one_or_none()

    if not profile:
        profile = Profile()
        db.add(profile)

    # Update profile fields
    for field, value in profile_data.dict(exclude_unset=True).items():
        setattr(profile, field, value)

    profile.updated_at = datetime.utcnow()

    await db.commit()
    await db.refresh(profile)

    return profile


# ------------------------
# Projects endpoints
# ------------------------
@app.get("/api/projects", response_model=List[ProjectResponse])
async def get_projects(
    featured: Optional[bool] = None,
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db)
):
    """
    Get all projects with optional filtering.
    Eager-load images and comments to avoid async lazy-loading errors.
    """
    query = select(Project).options(
        selectinload(Project.images),
        selectinload(Project.comments)
    )

    if featured is not None:
        query = query.where(Project.featured == featured)

    query = query.offset(skip).limit(limit).order_by(Project.order, Project.created_at.desc())

    result = await db.execute(query)
    # use unique() to avoid duplicates when using joined loading
    projects = result.scalars().unique().all()

    return projects


@app.get("/api/projects/{project_id}", response_model=ProjectResponse)
async def get_project(project_id: int, db: AsyncSession = Depends(get_db)):
    """Get specific project by ID. Eager-load images and comments."""
    result = await db.execute(
        select(Project)
        .options(selectinload(Project.images), selectinload(Project.comments))
        .where(Project.id == project_id)
    )
    project = result.scalar_one_or_none()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    return project


@app.post("/api/projects", response_model=ProjectResponse)
async def create_project(
    project_data: ProjectCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Create new project (admin only)"""
    project = Project(**project_data.dict())
    db.add(project)
    await db.commit()
    await db.refresh(project)

    return project


# ------------------------
# Skills endpoints
# ------------------------
@app.get("/api/skills", response_model=List[SkillResponse])
async def get_skills(
    category: Optional[str] = None,
    db: AsyncSession = Depends(get_db)
):
    """Get all skills with optional category filtering"""
    query = select(Skill)

    if category:
        query = query.where(Skill.category == category)

    query = query.order_by(Skill.category, Skill.order)

    result = await db.execute(query)
    skills = result.scalars().all()

    return skills


@app.post("/api/skills", response_model=SkillResponse)
async def create_skill(
    skill_data: SkillCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Create new skill (admin only)"""
    skill = Skill(**skill_data.dict())
    db.add(skill)
    await db.commit()
    await db.refresh(skill)

    return skill


# ------------------------
# Experience endpoints
# ------------------------
@app.get("/api/experiences", response_model=List[ExperienceResponse])
async def get_experiences(db: AsyncSession = Depends(get_db)):
    """Get all work experiences"""
    result = await db.execute(
        select(Experience).order_by(Experience.start_date.desc(), Experience.order)
    )
    experiences = result.scalars().all()

    return experiences


@app.post("/api/experiences", response_model=ExperienceResponse)
async def create_experience(
    experience_data: ExperienceCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Create new experience (admin only)"""
    experience = Experience(**experience_data.dict())
    db.add(experience)
    await db.commit()
    await db.refresh(experience)

    return experience


# ------------------------
# Authentication endpoints
# ------------------------
@app.post("/api/auth/register", response_model=UserResponse)
async def register(user_data: UserCreate, db: AsyncSession = Depends(get_db)):
    """Register a new admin user"""
    result = await db.execute(select(User).where(User.email == user_data.email))
    existing_user = result.scalar_one_or_none()

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User already exists"
        )

    hashed_password = get_password_hash(user_data.password)
    user = User(
        email=user_data.email,
        username=user_data.username,
        hashed_password=hashed_password,
        is_active=True,
        is_superuser=True
    )

    db.add(user)
    await db.commit()
    await db.refresh(user)

    return user


@app.post("/api/auth/login", response_model=Token)
async def login(login_data: LoginRequest, db: AsyncSession = Depends(get_db)):
    """Login and get access token"""
    result = await db.execute(select(User).where(User.email == login_data.email))
    user = result.scalar_one_or_none()

    if not user or not verify_password(login_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
            headers={"WWW-Authenticate": "Bearer"}
        )

    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.email, "user_id": user.id},
        expires_delta=access_token_expires
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "expires_in": ACCESS_TOKEN_EXPIRE_MINUTES * 60
    }


# ------------------------
# Comments endpoints
# ------------------------
@app.get("/api/comments", response_model=List[CommentResponse])
async def get_comments(
    approved: Optional[bool] = None,
    project_id: Optional[int] = None,
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db)
):
    """Get comments with filtering"""
    query = select(Comment)

    if approved is not None:
        query = query.where(Comment.approved == approved)

    if project_id:
        query = query.where(Comment.project_id == project_id)

    query = query.offset(skip).limit(limit).order_by(Comment.created_at.desc())

    result = await db.execute(query)
    comments = result.scalars().all()

    return comments


@app.post("/api/comments", response_model=CommentResponse)
async def create_comment(
    comment_data: CommentCreate,
    background_tasks: BackgroundTasks = BackgroundTasks(),
    db: AsyncSession = Depends(get_db)
):
    """Create new comment (public)"""
    if comment_data.project_id:
        result = await db.execute(select(Project).where(Project.id == comment_data.project_id))
        project = result.scalar_one_or_none()
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")

    comment = Comment(**comment_data.dict(), approved=False)
    db.add(comment)
    await db.commit()
    await db.refresh(comment)

    # (Optional) background task to send notification/email
    # background_tasks.add_task(send_notification_email, comment.id)

    return comment


# ------------------------
# Subscribers endpoints
# ------------------------
@app.get("/api/subscribers", response_model=List[SubscriberResponse])
async def get_subscribers(
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db)
):
    """Get all subscribers (admin only)"""
    result = await db.execute(
        select(Subscriber).offset(skip).limit(limit).order_by(Subscriber.subscribed_at.desc())
    )
    subscribers = result.scalars().all()

    return subscribers


@app.post("/api/subscribers", response_model=SubscriberResponse)
async def create_subscriber(
    subscriber_data: SubscriberCreate,
    db: AsyncSession = Depends(get_db)
):
    """Subscribe to newsletter (public)"""
    result = await db.execute(select(Subscriber).where(Subscriber.email == subscriber_data.email))
    existing_subscriber = result.scalar_one_or_none()

    if existing_subscriber:
        raise HTTPException(status_code=400, detail="Already subscribed")

    subscriber = Subscriber(**subscriber_data.dict())
    db.add(subscriber)
    await db.commit()
    await db.refresh(subscriber)

    return subscriber


# ------------------------
# Messages endpoints
# ------------------------
@app.post("/api/messages", response_model=MessageResponse)
async def create_message(
    message_data: MessageCreate,
    background_tasks: BackgroundTasks = BackgroundTasks(),
    db: AsyncSession = Depends(get_db)
):
    """Send contact message (public)"""
    message = Message(**message_data.dict())
    db.add(message)
    await db.commit()
    await db.refresh(message)

    # background_tasks.add_task(send_email_notification, message.id)

    return message


# Run
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        workers=1
    )
