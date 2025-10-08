import asyncio
from database import init_db, get_db
from models import User
from auth import get_password_hash
from sqlalchemy.future import select
from sqlalchemy.ext.asyncio import AsyncSession

async def create_admin_user():
    async for db in get_db():
        result = await db.execute(select(User).where(User.email == "adelerekehinde01@gmail.com"))
        existing_user = result.scalar_one_or_none()
        
        if existing_user:
            print("✅ Admin user already exists.")
            return

        hashed_password = get_password_hash("admin1234")
        user = User(
            email="adelerekehinde01@gmail.com",
            username="Admin",
            hashed_password=hashed_password,
            is_active=True,
            is_superuser=True
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)

        print("✅ Admin user created successfully:")
        print("Email:", user.email)
        print("Password: admin1234")

asyncio.run(create_admin_user())
