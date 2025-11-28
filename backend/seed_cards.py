import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from datetime import datetime
import os
from dotenv import load_dotenv

load_dotenv()

MONGO_URL = os.getenv("MONGO_URL", "mongodb://localhost:27017")

async def seed_card_groups():
    client = AsyncIOMotorClient(MONGO_URL)
    DB_NAME = os.getenv("DB_NAME", "test_database")
    db = client[DB_NAME]
    print(f"📦 Usando database: {DB_NAME}")
    
    print("🌱 Criando categorias de serviço...")
    
    # Criar categorias se não existirem
    categories_data = [
        {"nome": "Professor de Inglês", "icone": "book"},
        {"nome": "Eletricista", "icone": "flash"},
        {"nome": "Churrasqueiro", "icone": "flame"},
    ]
    
    category_ids = {}
    
    for cat_data in categories_data:
        existing = await db.service_categories.find_one({"nome": cat_data["nome"]})
        if existing:
            category_ids[cat_data["nome"]] = str(existing["_id"])
            print(f"✅ Categoria '{cat_data['nome']}' já existe")
        else:
            cat_data["created_at"] = datetime.utcnow()
            result = await db.service_categories.insert_one(cat_data)
            category_ids[cat_data["nome"]] = str(result.inserted_id)
            print(f"✅ Categoria '{cat_data['nome']}' criada")
    
    print("\n🎨 Criando card groups...")
    
    # Criar card groups
    card_groups_data = [
        {
            "nome": "Educação",
            "descricao": "Aulas e cursos (inglês, violão, reforço escolar)",
            "icone": "book",
            "cor": "#8b5cf6",  # purple
            "category_ids": [category_ids["Professor de Inglês"]],
            "ativo": True,
            "created_at": datetime.utcnow()
        },
        {
            "nome": "Serviços",
            "descricao": "Manutenção residencial (eletricista, encanador, pintor)",
            "icone": "construct",
            "cor": "#f59e0b",  # orange
            "category_ids": [category_ids["Eletricista"]],
            "ativo": True,
            "created_at": datetime.utcnow()
        },
        {
            "nome": "Entretenimento",
            "descricao": "Festas e eventos (churrasqueiro, músico, disk bebida)",
            "icone": "musical-notes",
            "cor": "#ec4899",  # pink
            "category_ids": [category_ids["Churrasqueiro"]],
            "ativo": True,
            "created_at": datetime.utcnow()
        }
    ]
    
    for card_data in card_groups_data:
        existing = await db.card_groups.find_one({"nome": card_data["nome"]})
        if existing:
            # Atualizar se já existir
            await db.card_groups.update_one(
                {"_id": existing["_id"]},
                {"$set": card_data}
            )
            print(f"✅ Card '{card_data['nome']}' atualizado")
        else:
            await db.card_groups.insert_one(card_data)
            print(f"✅ Card '{card_data['nome']}' criado")
    
    print("\n🎉 Seed concluído com sucesso!")
    print("\nCards criados:")
    print("  📚 Educação (roxo) - Professor de Inglês")
    print("  🔧 Serviços (laranja) - Eletricista")
    print("  🎵 Entretenimento (rosa) - Churrasqueiro")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(seed_card_groups())
