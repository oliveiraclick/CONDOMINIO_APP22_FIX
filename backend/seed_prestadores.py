import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from datetime import datetime
import os
from dotenv import load_dotenv
from passlib.context import CryptContext

load_dotenv()

MONGO_URL = os.getenv("MONGO_URL", "mongodb://localhost:27017")
DB_NAME = os.getenv("DB_NAME", "test_database")

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

async def seed_prestadores():
    client = AsyncIOMotorClient(MONGO_URL)
    db = client[DB_NAME]
    
    print(f"📦 Usando database: {DB_NAME}")
    print("🔍 Buscando categorias e condomínios...")
    
    # Buscar categorias
    professor_ingles = await db.service_categories.find_one({"nome": "Professor de Inglês"})
    eletricista = await db.service_categories.find_one({"nome": "Eletricista"})
    churrasqueiro = await db.service_categories.find_one({"nome": "Churrasqueiro"})
    
    # Buscar um condomínio para associar
    condominio = await db.condominios.find_one({})
    if not condominio:
        print("⚠️  Nenhum condomínio encontrado. Criando um...")
        condominio_data = {
            "nome": "Condomínio Exemplo",
            "endereco": "Rua Exemplo, 123",
            "created_at": datetime.utcnow()
        }
        result = await db.condominios.insert_one(condominio_data)
        condominio_id = str(result.inserted_id)
    else:
        condominio_id = str(condominio["_id"])
    
    print(f"✅ Condomínio ID: {condominio_id}")
    
    # Senha padrão: 123456
    hashed_password = pwd_context.hash("123456")
    
    prestadores_data = [
        {
            "nome": "João Silva - Professor de Inglês",
            "email": "joao.ingles@example.com",
            "password": hashed_password,
            "telefone": "(11) 98765-4321",
            "whatsapp": "11987654321",
            "user_type": "prestador",
            "condominio_id": condominio_id,
            "category_ids": [str(professor_ingles["_id"])] if professor_ingles else [],
            "cnpj": "12.345.678/0001-90",
            "approval_status": "approved",
            "documentos": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="],
            "is_morador_condominio": True,  # João é morador do condomínio
            "disponivel": True,
            "plano": "plus",
            "created_at": datetime.utcnow()
        },
        {
            "nome": "Carlos Oliveira - Eletricista",
            "email": "carlos.eletricista@example.com",
            "password": hashed_password,
            "telefone": "(11) 97654-3210",
            "whatsapp": "11976543210",
            "user_type": "prestador",
            "condominio_id": condominio_id,
            "category_ids": [str(eletricista["_id"])] if eletricista else [],
            "cnpj": "98.765.432/0001-10",
            "approval_status": "approved",
            "documentos": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="],
            "is_morador_condominio": False,
            "disponivel": False,
            "plano": "basico",
            "created_at": datetime.utcnow()
        },
        {
            "nome": "Ricardo Santos - Churrasqueiro Profissional",
            "email": "ricardo.churrasqueiro@example.com",
            "password": hashed_password,
            "telefone": "(11) 96543-2109",
            "whatsapp": "11965432109",
            "user_type": "entretenimento",
            "condominio_id": condominio_id,
            "category_ids": [str(churrasqueiro["_id"])] if churrasqueiro else [],
            "cnpj": "11.222.333/0001-44",
            "approval_status": "approved",
            "documentos": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="],
            "is_morador_condominio": True,  # Ricardo também mora no condomínio
            "disponivel": True,
            "plano": "basico",
            "created_at": datetime.utcnow()
        }
    ]
    
    print("\n👥 Criando prestadores...")
    
    for prestador in prestadores_data:
        existing = await db.users.find_one({"email": prestador["email"]})
        if existing:
            # Atualizar se já existir
            await db.users.update_one(
                {"_id": existing["_id"]},
                {"$set": prestador}
            )
            print(f"✅ Prestador '{prestador['nome']}' atualizado")
        else:
            await db.users.insert_one(prestador)
            print(f"✅ Prestador '{prestador['nome']}' criado")
    
    print("\n🎉 Seed de prestadores concluído!")
    print("\nPrestadores criados:")
    print("  📚 João Silva - Professor de Inglês (Educação)")
    print("     Login: joao.ingles@example.com / Senha: 123456")
    print("\n  🔧 Carlos Oliveira - Eletricista (Serviços)")
    print("     Login: carlos.eletricista@example.com / Senha: 123456")
    print("\n  🎵 Ricardo Santos - Churrasqueiro (Entretenimento)")
    print("     Login: ricardo.churrasqueiro@example.com / Senha: 123456")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(seed_prestadores())
