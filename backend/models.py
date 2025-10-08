from datetime import datetime
from enum import Enum as PyEnum
from sqlalchemy import (
    Column,
    Integer,
    String,
    DateTime,
    Text,
    Boolean,
    ForeignKey,
    JSON,
    Float,
    Enum
)
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from database import Base


# -----------------------------
# ENUMS
# -----------------------------
class SkillCategory(PyEnum):
    FRONTEND = "Frontend"
    BACKEND = "Backend"
    FULLSTACK = "Fullstack"
    MOBILE = "Mobile"
    DEVOPS = "DevOps"
    DESIGN = "Design"
    OTHER = "Other"


# -----------------------------
# SKILL MODEL
# -----------------------------
class Skill(Base):
    __tablename__ = "skills"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    level = Column(String(50), nullable=False)
    category = Column(Enum(SkillCategory), nullable=False)
    order = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)


# -----------------------------
# USER MODEL
# -----------------------------
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    username = Column(String(100), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)
    is_superuser = Column(Boolean, default=False)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())

    # Relationships
    audit_logs = relationship("AuditLog", back_populates="user")


# -----------------------------
# PROFILE MODEL
# -----------------------------
class Profile(Base):
    __tablename__ = "profiles"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    headline = Column(String(300), nullable=False)
    bio = Column(Text, nullable=False)
    location = Column(String(200))
    avatar_url = Column(String(500))
    resume_url = Column(String(500))
    contact_email = Column(String(255), nullable=False)
    phone = Column(String(50))
    social_links = Column(JSON, default=dict)
    meta = Column(JSON, default=dict)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())


# -----------------------------
# PROJECT MODEL
# -----------------------------
class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    short_description = Column(Text, nullable=False)
    detailed_description = Column(Text)
    tech_stack = Column(JSON, default=list)
    repo_url = Column(String(500))
    live_url = Column(String(500))
    featured = Column(Boolean, default=False)
    order = Column(Integer, default=0)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())

    # Relationships
    images = relationship("ProjectImage", back_populates="project", cascade="all, delete-orphan")
    comments = relationship("Comment", back_populates="project")


# -----------------------------
# PROJECT IMAGE MODEL
# -----------------------------
class ProjectImage(Base):
    __tablename__ = "project_images"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    image_url = Column(String(500), nullable=False)
    alt_text = Column(String(200))
    order = Column(Integer, default=0)
    created_at = Column(DateTime, default=func.now())

    # Relationships
    project = relationship("Project", back_populates="images")


# -----------------------------
# COMMENT MODEL
# -----------------------------
class Comment(Base):
    __tablename__ = "comments"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    project_id = Column(Integer, ForeignKey("projects.id"))
    approved = Column(Boolean, default=False)
    approved_at = Column(DateTime)
    created_at = Column(DateTime, default=func.now())

    # Relationships
    project = relationship("Project", back_populates="comments")


# -----------------------------
# SUBSCRIBER MODEL
# -----------------------------
class Subscriber(Base):
    __tablename__ = "subscribers"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, nullable=False)
    subscribed_at = Column(DateTime, default=func.now())
    confirmed = Column(Boolean, default=True)


# -----------------------------
# MESSAGE MODEL
# -----------------------------
class Message(Base):
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), nullable=False)
    subject = Column(String(200), nullable=False)
    message = Column(Text, nullable=False)
    attached_file_url = Column(String(500))
    status = Column(String(20), default="new")  # new, read, responded
    created_at = Column(DateTime, default=func.now())


# -----------------------------
# AUDIT LOG MODEL
# -----------------------------
class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    action = Column(String(200), nullable=False)
    model = Column(String(100), nullable=False)
    object_id = Column(String(100))
    details = Column(JSON, default=dict)
    created_at = Column(DateTime, default=func.now())

    # Relationships
    user = relationship("User", back_populates="audit_logs")