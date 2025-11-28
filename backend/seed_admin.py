import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext
from datetime import datetime
import os
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

async def seed_admin():
    mongo_url = os.environ['MONGO_URL']
    client = AsyncIOMotorClient(mongo_url)
    db = client[os.environ['DB_NAME']]
    
    # Check if admin already exists
    existing_admin = await db.users.find_one({"email": "admin@servicecondos.com"})
    if existing_admin:
        print("Admin user already exists")
        return
    
    # Create admin user
    admin_data = {
        "email": "admin@servicecondos.com",
        "password": pwd_context.hash("admin123"),
        "nome": "Administrador do Sistema",
        "telefone": "(11) 99999-9999",
        "user_type": "admin",
        "created_at": datetime.utcnow(),
        "approved": True,
    }
    
    result = await db.users.insert_one(admin_data)
    print(f"Admin user created successfully with ID: {result.inserted_id}")
    print("Email: admin@servicecondos.com")
    print("Password: admin123")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(seed_admin())
