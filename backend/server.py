from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, ValidationError
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timedelta
import jwt
from passlib.context import CryptContext
import secrets

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
SECRET_KEY = os.environ.get('SECRET_KEY', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_HOURS = 24 * 30  # 30 days

security = HTTPBearer()

app = FastAPI()
api_router = APIRouter(prefix="/api")

# Custom exception handler for validation errors
@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    errors = exc.errors()
    logging.error(f"❌ ERRO DE VALIDAÇÃO NA REQUISIÇÃO:")
    logging.error(f"   URL: {request.url}")
    logging.error(f"   Method: {request.method}")
    logging.error(f"   Erros: {errors}")
    
    # Formatar mensagem de erro amigável
    error_messages = []
    for error in errors:
        field = " -> ".join(str(x) for x in error["loc"][1:])  # Remove 'body' do caminho
        msg = error["msg"]
        error_messages.append(f"{field}: {msg}")
    
    detailed_message = "Erro de validação: " + "; ".join(error_messages)
    logging.error(f"   Mensagem formatada: {detailed_message}")
    
    return JSONResponse(
        status_code=400,
        content={"detail": detailed_message}
    )

# ==================== MODELS ====================

class PyObjectId(ObjectId):
    @classmethod
    def __get_validators__(cls):
        yield cls.validate

    @classmethod
    def validate(cls, v):
        if not ObjectId.is_valid(v):
            raise ValueError("Invalid objectid")
        return ObjectId(v)

    @classmethod
    def __get_pydantic_json_schema__(cls, field_schema):
        field_schema.update(type="string")

class CondominioCreate(BaseModel):
    nome: str
    endereco: str
    cidade: str
    estado: str
    cep: str
    telefone: Optional[str] = None
    email: Optional[str] = None

class CondominioResponse(BaseModel):
    id: str
    nome: str
    endereco: str
    cidade: str
    estado: str
    cep: str
    telefone: Optional[str] = None
    email: Optional[str] = None
    created_at: datetime

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    nome: str
    telefone: str
    user_type: str  # morador, prestador, admin, sindico
    condominio_id: Optional[str] = None  # Required for morador and sindico
    cpf: Optional[str] = None
    cnpj: Optional[str] = None  # For prestador
    unidade: Optional[str] = None  # For morador (ex: "Apto 101")
    especialidades: Optional[List[str]] = []  # Deprecated - use category_ids
    category_ids: Optional[List[str]] = []  # For prestador - multiple categories
    subcategoria_ids: Optional[List[str]] = []  # For prestador - subcategorias
    documentos: Optional[List[str]] = []  # Documents in base64 (images or PDFs)
    whatsapp: Optional[str] = None  # WhatsApp para contato direto
    plano: Optional[str] = "basico"  # basico, plus (deprecated - usar plano_assinatura_id)
    is_morador_condominio: Optional[bool] = False  # Se o prestador mora no condomínio
    is_prestador: Optional[bool] = False  # Se o morador também é prestador (DUAL ROLE)
    condominios_atendidos: Optional[List[str]] = []  # IDs dos condomínios que o prestador atende
    plano_assinatura_id: Optional[str] = None  # ID do plano de assinatura escolhido

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    nome: str
    telefone: str
    user_type: str
    condominio_id: Optional[str] = None
    cpf: Optional[str] = None
    cnpj: Optional[str] = None
    unidade: Optional[str] = None
    especialidades: Optional[List[str]] = []  # Deprecated
    category_ids: Optional[List[str]] = []  # Multiple categories
    subcategoria_ids: Optional[List[str]] = []  # Subcategorias
    approval_status: str = "approved"  # pending, approved, rejected (for prestador)
    rejection_reason: Optional[str] = None
    documentos: Optional[List[str]] = []
    whatsapp: Optional[str] = None
    plano: Optional[str] = "basico"
    is_morador_condominio: Optional[bool] = False
    disponivel: Optional[bool] = False  # Se prestador está disponível no momento
    no_condominio: Optional[bool] = False  # Se prestador está no condomínio
    # Novos campos para perfil expandido
    nome_negocio: Optional[str] = None  # Nome do negócio
    data_nascimento: Optional[str] = None  # Data de nascimento
    rede_social: Optional[str] = None  # Instagram/Facebook
    descricao_negocio: Optional[str] = None  # Descrição do negócio
    galeria_fotos: Optional[List[dict]] = []  # [{url: str, legenda: str}]
    # Campos para sistema de pedidos (PRO)
    carrinho_ativo: Optional[bool] = False  # Se o carrinho está ativado para este prestador
    atualizador_status_ativo: Optional[bool] = False  # Se pode atualizar status dos pedidos
    # Fotos de perfil e capa
    foto_perfil: Optional[str] = None  # Base64 ou URL da foto de perfil/avatar
    foto_capa: Optional[str] = None  # Base64 ou URL da foto de capa/banner
    created_at: datetime

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

class PerfilPrestadorUpdate(BaseModel):
    nome_negocio: Optional[str] = None
    data_nascimento: Optional[str] = None
    rede_social: Optional[str] = None
    descricao_negocio: Optional[str] = None
    galeria_fotos: Optional[List[dict]] = None  # [{url: str, legenda: str}]
    foto_perfil: Optional[str] = None  # Base64 ou URL da foto de perfil/avatar
    foto_capa: Optional[str] = None  # Base64 ou URL da foto de capa/banner

class ServiceRequestCreate(BaseModel):
    categoria: str
    descricao: str
    fotos: List[str]  # base64 images
    urgente: bool = False
    data_servico: Optional[str] = None  # YYYY-MM-DD
    periodo: Optional[str] = None  # "manha" ou "tarde"
    horario: Optional[str] = None  # Ex: "08:00-11:00"
    prestador_id: Optional[str] = None  # Prestador pré-selecionado

class ServiceRequestResponse(BaseModel):
    id: str
    morador_id: str
    morador_nome: str
    condominio_id: str
    categoria: str
    descricao: str
    fotos: List[str]
    urgente: bool
    status: str  # pending, budgeted, approved, in_progress, completed, cancelled
    prestador_id: Optional[str] = None
    prestador_nome: Optional[str] = None
    data_servico: Optional[str] = None
    periodo: Optional[str] = None
    horario: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class MaterialItem(BaseModel):
    nome: str
    quantidade: float
    unidade: str
    preco_unitario: float
    preco_total: float

class BudgetCreate(BaseModel):
    service_request_id: str
    valor_mao_obra: float
    materiais: List[MaterialItem]
    observacoes: Optional[str] = None
    prazo_dias: int

class BudgetResponse(BaseModel):
    id: str
    service_request_id: str
    prestador_id: str
    prestador_nome: str
    valor_mao_obra: float
    materiais: List[MaterialItem]
    valor_total: float
    observacoes: Optional[str] = None
    prazo_dias: int
    status: str  # pending, approved, rejected
    alerta_preco_alto: bool = False
    created_at: datetime

class BudgetApproval(BaseModel):
    budget_id: str
    approved: bool
    apenas_mao_obra: bool = False  # Se true, morador compra material

class PINGenerate(BaseModel):
    service_request_id: str

class PINResponse(BaseModel):
    service_request_id: str
    pin_chegada: str
    pin_saida: str

class PINValidate(BaseModel):
    service_request_id: str
    pin: str
    tipo: str  # chegada or saida

class RatingCreate(BaseModel):
    service_request_id: str
    nota: int  # 1-5
    comentario: Optional[str] = None

class RatingResponse(BaseModel):
    id: str
    service_request_id: str
    morador_id: str
    prestador_id: str
    nota: int
    comentario: Optional[str] = None
    created_at: datetime


# ==================== CONTACT LOG MODELS ====================

class ContactLogCreate(BaseModel):
    prestador_id: str
    tipo: str = "whatsapp"  # whatsapp, phone, email

class ContactLogResponse(BaseModel):
    id: str
    morador_id: str
    prestador_id: str
    tipo: str
    created_at: datetime


# ==================== AVALIACAO (PROVIDER RATING) MODELS ====================

class AvaliacaoCreate(BaseModel):
    prestador_id: str
    nota: int  # 1-5 estrelas
    comentario: Optional[str] = None

class AvaliacaoResponse(BaseModel):
    id: str
    morador_id: str
    morador_nome: str
    prestador_id: str
    nota: int
    comentario: Optional[str] = None
    created_at: datetime

class MediaAvaliacaoResponse(BaseModel):
    prestador_id: str
    media: float
    total_avaliacoes: int


# ==================== OFERTAS DO PRESTADOR MODELS (SERVIÇOS + PRODUTOS) ====================

class OfertaCreate(BaseModel):
    titulo: str
    descricao: Optional[str] = None
    preco: Optional[float] = None
    tempo_estimado: Optional[str] = None  # Para serviços: Ex: "30min", "1h"
    tipo: str  # "servico" ou "produto"
    categoria_id: Optional[str] = None
    foto: Optional[str] = None  # Base64 ou URL
    ativo: bool = True
    disponivel_pedido: bool = False  # Apenas para produtos

class OfertaUpdate(BaseModel):
    titulo: Optional[str] = None
    descricao: Optional[str] = None
    preco: Optional[float] = None
    tempo_estimado: Optional[str] = None
    tipo: Optional[str] = None
    categoria_id: Optional[str] = None
    foto: Optional[str] = None
    ativo: Optional[bool] = None
    disponivel_pedido: Optional[bool] = None

class OfertaResponse(BaseModel):
    id: str
    prestador_id: str
    titulo: str
    descricao: Optional[str] = None
    preco: Optional[float] = None
    tempo_estimado: Optional[str] = None
    tipo: str  # "servico" ou "produto"
    categoria_id: Optional[str] = None
    foto: Optional[str] = None
    ativo: bool
    disponivel_pedido: bool
    created_at: datetime
    updated_at: Optional[datetime] = None

# Manter modelos antigos para compatibilidade
ServicoCreate = OfertaCreate
ServicoUpdate = OfertaUpdate
ServicoResponse = OfertaResponse


# ==================== AGENDA DO PRESTADOR MODELS ====================

class HorarioDisponivel(BaseModel):
    dia_semana: int  # 0=Segunda, 1=Terça, ..., 6=Domingo
    hora_inicio: str  # Ex: "08:00"
    hora_fim: str  # Ex: "18:00"
    ativo: bool = True

class AgendaConfigCreate(BaseModel):
    horarios: List[HorarioDisponivel]

class AgendaConfigResponse(BaseModel):
    id: str
    prestador_id: str
    horarios: List[HorarioDisponivel]
    created_at: datetime
    updated_at: Optional[datetime] = None


# ==================== AGENDAMENTO MODELS ====================

class AgendamentoCreate(BaseModel):
    prestador_id: str
    servico_id: str
    data: str  # Ex: "2025-01-15"
    horario: str  # Ex: "14:00"
    endereco: str
    observacoes: Optional[str] = None

class AgendamentoUpdate(BaseModel):
    status: Optional[str] = None  # "pendente", "confirmado", "concluido", "cancelado"
    observacoes: Optional[str] = None

class AgendamentoResponse(BaseModel):
    id: str
    prestador_id: str
    prestador_nome: str
    morador_id: str
    morador_nome: str
    servico_id: str
    servico_titulo: str
    data: str
    horario: str
    endereco: str
    status: str
    observacoes: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None


# ==================== POSTS (NOVIDADES) MODELS ====================

class PostCreate(BaseModel):
    imagem: str  # Base64 ou URL
    descricao: str

class PostUpdate(BaseModel):
    imagem: Optional[str] = None
    descricao: Optional[str] = None

class PostResponse(BaseModel):
    id: str
    prestador_id: str
    imagem: str
    descricao: str
    created_at: datetime
    updated_at: Optional[datetime] = None


# ==================== GALERIA MODELS ====================

class GaleriaFotoCreate(BaseModel):
    imagem: str  # Base64 ou URL
    legenda: Optional[str] = None

class GaleriaFotoResponse(BaseModel):
    id: str
    prestador_id: str
    imagem: str
    legenda: Optional[str] = None
    created_at: datetime


# ==================== CARRINHO MODELS ====================

class CarrinhoItemAdd(BaseModel):
    produto_id: str
    quantidade: int = 1

class CarrinhoItemUpdate(BaseModel):
    quantidade: int

class CarrinhoItemResponse(BaseModel):
    id: str
    morador_id: str
    prestador_id: str
    produto_id: str
    produto_nome: str
    produto_preco: float
    produto_foto: Optional[str] = None
    quantidade: int
    subtotal: float
    created_at: datetime

class CarrinhoResponse(BaseModel):
    items: List[CarrinhoItemResponse]
    total: float
    total_items: int


# ==================== PEDIDO MODELS ====================

class ItemPedido(BaseModel):
    produto_id: str
    produto_nome: str
    produto_preco: float
    quantidade: int
    subtotal: float

class PedidoCreate(BaseModel):
    items: List[ItemPedido]
    total: float
    observacoes: Optional[str] = None

class PedidoResponse(BaseModel):
    id: str
    morador_id: str
    morador_nome: str
    prestador_id: str
    items: List[dict]
    total: float
    status: str  # pendente, aceito, em_preparacao, enviado, entregue, cancelado
    observacoes: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None


# ==================== DISPONIBILIDADE MODELS ====================

class DisponibilidadeCreate(BaseModel):
    data: str  # YYYY-MM-DD
    horarios: List[str]  # ["07:00", "08:00", "09:00", ...]

class DisponibilidadeResponse(BaseModel):
    id: str
    prestador_id: str
    data: str  # YYYY-MM-DD
    horarios: List[str]
    created_at: datetime


# ==================== NOTIFICACAO MODELS ====================

class NotificacaoCreate(BaseModel):
    user_id: str
    tipo: str  # novo_pedido, pedido_atualizado, novo_agendamento, agendamento_atualizado
    titulo: str
    mensagem: str
    link: Optional[str] = None  # Link para a tela relevante

class NotificacaoResponse(BaseModel):
    id: str
    user_id: str
    tipo: str
    titulo: str
    mensagem: str
    link: Optional[str] = None
    lida: bool
    created_at: datetime


# ==================== PLANO ASSINATURA MODELS (por Condomínios) ====================

class PlanoAssinaturaCreate(BaseModel):
    nome: str  # Prata, Ouro, Platinum
    min_condominios: int  # Mínimo de condomínios
    max_condominios: Optional[int] = None  # Máximo (None = ilimitado)
    valor_mensal: float  # Valor em reais
    descricao: Optional[str] = None
    ativo: bool = True

class PlanoAssinaturaUpdate(BaseModel):
    nome: Optional[str] = None
    min_condominios: Optional[int] = None
    max_condominios: Optional[int] = None
    valor_mensal: Optional[float] = None
    descricao: Optional[str] = None
    ativo: Optional[bool] = None

class PlanoAssinaturaResponse(BaseModel):
    id: str
    nome: str
    min_condominios: int
    max_condominios: Optional[int] = None
    valor_mensal: float
    descricao: Optional[str] = None
    ativo: bool
    created_at: datetime


# ==================== SUBSCRIPTION MODELS (deprecated - mantido para compatibilidade) ====================

class SubscriptionCreate(BaseModel):
    plano: str  # basico, plus
    periodo: str = "mensal"  # mensal, anual
    payment_method: Optional[str] = None  # Stripe, PagSeguro, etc

class SubscriptionUpdate(BaseModel):
    status: Optional[str] = None  # active, cancelled, expired
    plano: Optional[str] = None

class SubscriptionResponse(BaseModel):
    id: str
    prestador_id: str
    plano: str
    periodo: str
    status: str  # active, cancelled, expired, pending
    valor: float
    inicio: datetime
    vencimento: datetime
    payment_method: Optional[str] = None
    created_at: datetime


# ==================== LOJA MODELS ====================

class LojaCreate(BaseModel):
    nome: str
    descricao: str
    logo: Optional[str] = None  # base64 image
    banner: Optional[str] = None  # base64 image
    telefone: Optional[str] = None
    horario_funcionamento: Optional[str] = None
    categoria_loja: Optional[str] = None  # Ex: Restaurante, Loja de Roupas, etc

class LojaUpdate(BaseModel):
    nome: Optional[str] = None
    descricao: Optional[str] = None
    logo: Optional[str] = None
    banner: Optional[str] = None
    telefone: Optional[str] = None
    horario_funcionamento: Optional[str] = None
    categoria_loja: Optional[str] = None
    ativa: Optional[bool] = None

class LojaResponse(BaseModel):
    id: str
    prestador_id: str
    prestador_nome: str
    is_morador_condominio: bool  # Se o prestador é morador
    nome: str
    descricao: str
    logo: Optional[str] = None
    banner: Optional[str] = None
    telefone: Optional[str] = None
    horario_funcionamento: Optional[str] = None
    categoria_loja: Optional[str] = None
    ativa: bool
    created_at: datetime


# ==================== PRODUTO MODELS ====================

class ProdutoCreate(BaseModel):
    nome: str
    descricao: str
    preco: float
    categoria: str  # Ex: Comida, Bebida, Roupa, etc
    fotos: List[str] = []  # base64 images
    disponivel: bool = True
    tempo_preparo: Optional[str] = None  # Ex: "30-40 min"

class ProdutoUpdate(BaseModel):
    nome: Optional[str] = None
    descricao: Optional[str] = None
    preco: Optional[float] = None
    categoria: Optional[str] = None
    fotos: Optional[List[str]] = None
    disponivel: Optional[bool] = None
    tempo_preparo: Optional[str] = None

class ProdutoResponse(BaseModel):
    id: str
    loja_id: str
    loja_nome: Optional[str] = None
    nome: str
    descricao: str
    preco: float
    categoria: str
    fotos: List[str]
    disponivel: bool
    tempo_preparo: Optional[str] = None
    created_at: datetime

# ==================== PEDIDO MODELS ====================

class PedidoItemCreate(BaseModel):
    produto_id: str
    quantidade: int
    observacao: Optional[str] = None

class PedidoCreate(BaseModel):
    loja_id: str
    itens: List[PedidoItemCreate]
    endereco_entrega: Optional[str] = None
    forma_pagamento: str = "dinheiro"  # dinheiro, cartao, pix

class PedidoItemResponse(BaseModel):
    produto_id: str
    produto_nome: str
    quantidade: int
    preco_unitario: float
    preco_total: float
    observacao: Optional[str] = None

class PedidoResponse(BaseModel):
    id: str
    loja_id: str
    loja_nome: str
    morador_id: str
    morador_nome: str
    itens: List[PedidoItemResponse]
    subtotal: float
    taxa_entrega: float
    total: float
    endereco_entrega: Optional[str] = None
    forma_pagamento: str
    status: str  # pendente, preparando, saiu_entrega, entregue, cancelado
    created_at: datetime
    updated_at: datetime



# ==================== CATEGORIA (NICHO) MODELS ====================

class CategoriaCreate(BaseModel):
    nome: str
    descricao: Optional[str] = None
    icone: Optional[str] = None  # Nome do ícone do Ionicons

class CategoriaUpdate(BaseModel):
    nome: Optional[str] = None
    descricao: Optional[str] = None
    icone: Optional[str] = None
    ativo: Optional[bool] = None

class CategoriaResponse(BaseModel):
    id: str
    nome: str
    descricao: Optional[str] = None
    icone: Optional[str] = None
    ativo: bool
    created_at: datetime

# ==================== SUBCATEGORIA MODELS ====================

class SubcategoriaCreate(BaseModel):
    nome: str
    categoria_id: str
    descricao: Optional[str] = None

class SubcategoriaUpdate(BaseModel):
    nome: Optional[str] = None
    descricao: Optional[str] = None
    ativo: Optional[bool] = None

class SubcategoriaResponse(BaseModel):
    id: str
    nome: str
    categoria_id: str
    categoria_nome: Optional[str] = None
    descricao: Optional[str] = None
    ativo: bool
    created_at: datetime

# Legacy - manter compatibilidade
class ServiceCategoryCreate(BaseModel):
    nome: str
    descricao: Optional[str] = None
    icone: Optional[str] = None

class ServiceCategoryResponse(BaseModel):
    id: str
    nome: str
    descricao: Optional[str] = None
    icone: Optional[str] = None
    ativo: bool
    created_at: datetime


# ==================== CARD GROUP MODELS ====================

class CardGroupCreate(BaseModel):
    nome: str
    descricao: str
    icone: str  # Nome do ícone do Ionicons (ex: "book", "musical-notes", "construct")
    cor: str  # Cor em hexadecimal (ex: "#3b82f6")
    category_ids: List[str] = []  # IDs das categorias associadas

class CardGroupUpdate(BaseModel):
    nome: Optional[str] = None
    descricao: Optional[str] = None
    icone: Optional[str] = None
    cor: Optional[str] = None
    category_ids: Optional[List[str]] = None
    ativo: Optional[bool] = None

class CardGroupResponse(BaseModel):
    id: str
    nome: str
    descricao: str
    icone: str
    cor: str
    category_ids: List[str]
    ativo: bool
    created_at: datetime

class MarketplaceCreate(BaseModel):
    titulo: str
    descricao: str
    preco: float
    categoria: str
    fotos: List[str]  # base64 images
    condicao: str  # novo, semi-novo, usado

class MarketplaceResponse(BaseModel):
    id: str
    titulo: str
    descricao: str
    preco: float
    categoria: str
    fotos: List[str]
    condicao: str
    vendedor_id: str
    vendedor_nome: str
    vendedor_unidade: str
    condominio_id: str
    status: str  # disponivel, vendido, reservado
    created_at: datetime

class ChatMessageCreate(BaseModel):
    marketplace_item_id: str
    mensagem: str

class ChatMessageResponse(BaseModel):
    id: str
    marketplace_item_id: str
    sender_id: str
    sender_nome: str
    mensagem: str
    created_at: datetime

class PropostaCreate(BaseModel):
    marketplace_item_id: str
    valor_proposto: float
    mensagem: Optional[str] = None

# ==================== AUTH FUNCTIONS ====================

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(hours=ACCESS_TOKEN_EXPIRE_HOURS)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Authentication error: {str(e)}")
    
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    if user is None:
        raise HTTPException(status_code=401, detail="User not found")
    return user

def serialize_doc(doc):
    if doc and "_id" in doc:
        doc["id"] = str(doc["_id"])
        del doc["_id"]
    return doc

# ==================== ROUTES ====================

@api_router.get("/")
async def root():
    return {"message": "Service Condos API v1.0"}

# ==================== SERVICE CATEGORIES ROUTES ====================

@api_router.post("/service-categories", response_model=ServiceCategoryResponse)
async def create_service_category(category_data: ServiceCategoryCreate, current_user: dict = Depends(get_current_user)):
    # Only admin can create categories
    if current_user.get("user_type") != "admin":
        raise HTTPException(status_code=403, detail="Only admins can create service categories")
    
    category_dict = category_data.dict()
    category_dict["ativo"] = True
    category_dict["created_at"] = datetime.utcnow()
    
    result = await db.service_categories.insert_one(category_dict)
    category_dict["id"] = str(result.inserted_id)
    
    return ServiceCategoryResponse(**category_dict)

@api_router.get("/service-categories", response_model=List[ServiceCategoryResponse])
async def get_service_categories():
    # Public route - anyone can see categories
    categories = await db.service_categories.find({"ativo": True}).to_list(1000)
    return [ServiceCategoryResponse(**serialize_doc(c)) for c in categories]

@api_router.delete("/service-categories/{category_id}")
async def delete_service_category(category_id: str, current_user: dict = Depends(get_current_user)):
    # Only admin can delete categories
    if current_user.get("user_type") != "admin":
        raise HTTPException(status_code=403, detail="Only admins can delete service categories")
    
    await db.service_categories.update_one(
        {"_id": ObjectId(category_id)},
        {"$set": {"ativo": False}}
    )
    
    return {"message": "Category deleted successfully"}


# ==================== CATEGORIAS (NICHOS) ROUTES ====================

@api_router.post("/categorias", response_model=CategoriaResponse)
async def create_categoria(categoria: CategoriaCreate, current_user: dict = Depends(get_current_user)):
    if current_user.get("user_type") != "admin":
        raise HTTPException(status_code=403, detail="Only admins can create categorias")
    
    categoria_dict = categoria.dict()
    categoria_dict["ativo"] = True
    categoria_dict["created_at"] = datetime.utcnow()
    
    result = await db.categorias.insert_one(categoria_dict)
    categoria_dict["id"] = str(result.inserted_id)
    
    return CategoriaResponse(**categoria_dict)

@api_router.get("/categorias", response_model=List[CategoriaResponse])
async def get_categorias():
    categorias = await db.categorias.find({"ativo": True}).to_list(1000)
    return [CategoriaResponse(**serialize_doc(c)) for c in categorias]

@api_router.get("/categorias/{categoria_id}", response_model=CategoriaResponse)
async def get_categoria(categoria_id: str):
    categoria = await db.categorias.find_one({"_id": ObjectId(categoria_id), "ativo": True})
    if not categoria:
        raise HTTPException(status_code=404, detail="Categoria not found")
    return CategoriaResponse(**serialize_doc(categoria))

@api_router.put("/categorias/{categoria_id}", response_model=CategoriaResponse)
async def update_categoria(categoria_id: str, categoria_update: CategoriaUpdate, current_user: dict = Depends(get_current_user)):
    if current_user.get("user_type") != "admin":
        raise HTTPException(status_code=403, detail="Only admins can update categorias")
    
    update_data = {k: v for k, v in categoria_update.dict(exclude_unset=True).items()}
    if update_data:
        await db.categorias.update_one(
            {"_id": ObjectId(categoria_id)},
            {"$set": update_data}
        )
    
    updated = await db.categorias.find_one({"_id": ObjectId(categoria_id)})
    return CategoriaResponse(**serialize_doc(updated))

@api_router.delete("/categorias/{categoria_id}")
async def delete_categoria(categoria_id: str, current_user: dict = Depends(get_current_user)):
    if current_user.get("user_type") != "admin":
        raise HTTPException(status_code=403, detail="Only admins can delete categorias")
    
    await db.categorias.update_one(
        {"_id": ObjectId(categoria_id)},
        {"$set": {"ativo": False}}
    )
    
    return {"message": "Categoria deleted successfully"}

# ==================== SUBCATEGORIAS ROUTES ====================

@api_router.post("/subcategorias", response_model=SubcategoriaResponse)
async def create_subcategoria(subcategoria: SubcategoriaCreate, current_user: dict = Depends(get_current_user)):
    if current_user.get("user_type") != "admin":
        raise HTTPException(status_code=403, detail="Only admins can create subcategorias")
    
    # Verificar se categoria existe
    categoria = await db.categorias.find_one({"_id": ObjectId(subcategoria.categoria_id)})
    if not categoria:
        raise HTTPException(status_code=404, detail="Categoria not found")
    
    subcategoria_dict = subcategoria.dict()
    subcategoria_dict["ativo"] = True
    subcategoria_dict["created_at"] = datetime.utcnow()
    
    result = await db.subcategorias.insert_one(subcategoria_dict)
    subcategoria_dict["id"] = str(result.inserted_id)
    subcategoria_dict["categoria_nome"] = categoria.get("nome")
    
    return SubcategoriaResponse(**subcategoria_dict)

@api_router.get("/subcategorias", response_model=List[SubcategoriaResponse])
async def get_subcategorias(categoria_id: Optional[str] = None):
    query = {"ativo": True}
    if categoria_id:
        query["categoria_id"] = categoria_id
    
    subcategorias = await db.subcategorias.find(query).to_list(1000)
    
    # Enriquecer com nome da categoria
    result = []
    for sub in subcategorias:
        sub_dict = serialize_doc(sub)
        categoria = await db.categorias.find_one({"_id": ObjectId(sub["categoria_id"])})
        sub_dict["categoria_nome"] = categoria.get("nome") if categoria else None
        result.append(SubcategoriaResponse(**sub_dict))
    
    return result

@api_router.get("/subcategorias/{subcategoria_id}", response_model=SubcategoriaResponse)
async def get_subcategoria(subcategoria_id: str):
    subcategoria = await db.subcategorias.find_one({"_id": ObjectId(subcategoria_id), "ativo": True})
    if not subcategoria:
        raise HTTPException(status_code=404, detail="Subcategoria not found")
    
    sub_dict = serialize_doc(subcategoria)
    categoria = await db.categorias.find_one({"_id": ObjectId(subcategoria["categoria_id"])})
    sub_dict["categoria_nome"] = categoria.get("nome") if categoria else None
    
    return SubcategoriaResponse(**sub_dict)

@api_router.put("/subcategorias/{subcategoria_id}", response_model=SubcategoriaResponse)
async def update_subcategoria(subcategoria_id: str, subcategoria_update: SubcategoriaUpdate, current_user: dict = Depends(get_current_user)):
    if current_user.get("user_type") != "admin":
        raise HTTPException(status_code=403, detail="Only admins can update subcategorias")
    
    update_data = {k: v for k, v in subcategoria_update.dict(exclude_unset=True).items()}
    if update_data:
        await db.subcategorias.update_one(
            {"_id": ObjectId(subcategoria_id)},
            {"$set": update_data}
        )
    
    updated = await db.subcategorias.find_one({"_id": ObjectId(subcategoria_id)})
    updated_dict = serialize_doc(updated)
    categoria = await db.categorias.find_one({"_id": ObjectId(updated["categoria_id"])})
    updated_dict["categoria_nome"] = categoria.get("nome") if categoria else None
    
    return SubcategoriaResponse(**updated_dict)

@api_router.delete("/subcategorias/{subcategoria_id}")
async def delete_subcategoria(subcategoria_id: str, current_user: dict = Depends(get_current_user)):
    if current_user.get("user_type") != "admin":
        raise HTTPException(status_code=403, detail="Only admins can delete subcategorias")
    
    await db.subcategorias.update_one(
        {"_id": ObjectId(subcategoria_id)},
        {"$set": {"ativo": False}}
    )
    
    return {"message": "Subcategoria deleted successfully"}


# ==================== CARD GROUP ROUTES ====================

@api_router.post("/card-groups", response_model=CardGroupResponse)
async def create_card_group(card_group: CardGroupCreate, current_user: dict = Depends(get_current_user)):
    # Only admin can create card groups
    if current_user.get("user_type") != "admin":
        raise HTTPException(status_code=403, detail="Only admins can create card groups")
    
    card_group_dict = card_group.dict()
    card_group_dict["ativo"] = True
    card_group_dict["created_at"] = datetime.utcnow()
    
    result = await db.card_groups.insert_one(card_group_dict)
    card_group_dict["id"] = str(result.inserted_id)
    
    return CardGroupResponse(**card_group_dict)

@api_router.get("/card-groups", response_model=List[CardGroupResponse])
async def get_card_groups():
    # Public route - anyone can see active card groups
    card_groups = await db.card_groups.find({"ativo": True}).to_list(1000)
    print(f"🔍 Found {len(card_groups)} card groups")
    
    result = []
    for cg in card_groups:
        serialized = serialize_doc(cg.copy())
        print(f"  - Serializing: {serialized.get('nome', 'UNKNOWN')}")
        try:
            result.append(CardGroupResponse(**serialized))
        except Exception as e:
            print(f"    ❌ Error: {e}")
            print(f"    Data: {serialized}")
    
    print(f"✅ Returning {len(result)} cards")
    return result

@api_router.get("/card-groups/{card_group_id}", response_model=CardGroupResponse)
async def get_card_group(card_group_id: str):
    # Public route
    card_group = await db.card_groups.find_one({"_id": ObjectId(card_group_id), "ativo": True})
    if not card_group:
        raise HTTPException(status_code=404, detail="Card group not found")
    return CardGroupResponse(**serialize_doc(card_group))

@api_router.put("/card-groups/{card_group_id}", response_model=CardGroupResponse)
async def update_card_group(card_group_id: str, card_group_update: CardGroupUpdate, current_user: dict = Depends(get_current_user)):
    # Only admin can update card groups
    if current_user.get("user_type") != "admin":
        raise HTTPException(status_code=403, detail="Only admins can update card groups")
    
    card_group = await db.card_groups.find_one({"_id": ObjectId(card_group_id)})
    if not card_group:
        raise HTTPException(status_code=404, detail="Card group not found")
    
    update_data = {k: v for k, v in card_group_update.dict(exclude_unset=True).items()}
    
    if update_data:
        await db.card_groups.update_one(
            {"_id": ObjectId(card_group_id)},
            {"$set": update_data}
        )
    
    updated_card_group = await db.card_groups.find_one({"_id": ObjectId(card_group_id)})
    return CardGroupResponse(**serialize_doc(updated_card_group))

@api_router.delete("/card-groups/{card_group_id}")
async def delete_card_group(card_group_id: str, current_user: dict = Depends(get_current_user)):
    # Only admin can delete card groups
    if current_user.get("user_type") != "admin":
        raise HTTPException(status_code=403, detail="Only admins can delete card groups")
    
    await db.card_groups.update_one(
        {"_id": ObjectId(card_group_id)},
        {"$set": {"ativo": False}}
    )
    
    return {"message": "Card group deleted successfully"}

@api_router.get("/card-groups/{card_group_id}/prestadores")
async def get_prestadores_by_card_group(card_group_id: str):
    """Get approved prestadores that have categories associated with this card group"""
    # Get the card group
    card_group = await db.card_groups.find_one({"_id": ObjectId(card_group_id), "ativo": True})
    if not card_group:
        raise HTTPException(status_code=404, detail="Card group not found")
    
    category_ids = card_group.get("category_ids", [])
    
    if not category_ids:
        return []
    
    # Find prestadores that have at least one of these categories and are approved
    query = {
        "user_type": {"$in": ["prestador", "entretenimento"]},
        "approval_status": "approved",
        "category_ids": {"$in": category_ids}
    }
    
    prestadores = await db.users.find(query).to_list(1000)
    
    result = []
    for p in prestadores:
        p_dict = serialize_doc(p)
        p_dict.pop("password", None)
        result.append({
            "id": p_dict["id"],
            "nome": p_dict["nome"],
            "email": p_dict["email"],
            "telefone": p_dict.get("telefone", ""),
            "category_ids": p_dict.get("category_ids", []),
            "cnpj": p_dict.get("cnpj", ""),
            "whatsapp": p_dict.get("whatsapp", p_dict.get("telefone", "")),
            "is_morador_condominio": p_dict.get("is_morador_condominio", False),
            "disponivel": p_dict.get("disponivel", False),
            "plano": p_dict.get("plano", "basico"),
        })
    
    # DESTAQUE: Ordenar prestadores PLUS primeiro
    # Prioridade: 1. Plus + Disponível, 2. Plus, 3. Disponível, 4. Resto
    def sort_key(prestador):
        plano_score = 1000 if prestador["plano"] == "plus" else 0
        disponivel_score = 100 if prestador["disponivel"] else 0
        morador_score = 10 if prestador["is_morador_condominio"] else 0
        return -(plano_score + disponivel_score + morador_score)  # Negativo para ordem decrescente
    
    result.sort(key=sort_key)
    
    plus_count = len([p for p in result if p["plano"] == "plus"])
    print(f"🔍 Card Group {card_group_id}: found {len(result)} prestadores ({plus_count} PLUS destacados)")
    return result


@api_router.get("/subcategorias/{subcategoria_id}/prestadores")
async def get_prestadores_by_subcategoria(subcategoria_id: str):
    """Get approved prestadores that have this subcategoria"""
    # Verify subcategoria exists
    subcategoria = await db.subcategorias.find_one({"_id": ObjectId(subcategoria_id), "ativo": True})
    if not subcategoria:
        raise HTTPException(status_code=404, detail="Subcategoria not found")
    
    # Find prestadores that have this subcategoria and are approved
    query = {
        "user_type": {"$in": ["prestador", "entretenimento"]},
        "approval_status": "approved",
        "subcategoria_ids": subcategoria_id
    }
    
    prestadores = await db.users.find(query).to_list(1000)
    
    result = []
    for p in prestadores:
        p_dict = serialize_doc(p)
        p_dict.pop("password", None)
        result.append({
            "id": p_dict["id"],
            "nome": p_dict["nome"],
            "email": p_dict["email"],
            "telefone": p_dict.get("telefone", ""),
            "category_ids": p_dict.get("category_ids", []),
            "subcategoria_ids": p_dict.get("subcategoria_ids", []),
            "cnpj": p_dict.get("cnpj", ""),
            "whatsapp": p_dict.get("whatsapp", p_dict.get("telefone", "")),
            "is_morador_condominio": p_dict.get("is_morador_condominio", False),
            "disponivel": p_dict.get("disponivel", False),
            "plano": p_dict.get("plano", "basico"),
        })
    
    # DESTAQUE: Ordenar prestadores PLUS primeiro
    def sort_key(prestador):
        plano_score = 1000 if prestador["plano"] == "plus" else 0
        disponivel_score = 100 if prestador["disponivel"] else 0
        morador_score = 10 if prestador["is_morador_condominio"] else 0
        return -(plano_score + disponivel_score + morador_score)
    
    result.sort(key=sort_key)
    
    plus_count = len([p for p in result if p["plano"] == "plus"])
    print(f"🔍 Subcategoria {subcategoria_id}: found {len(result)} prestadores ({plus_count} PLUS destacados)")
    return result


# ==================== CONDOMINIO ROUTES ====================

@api_router.post("/condominios", response_model=CondominioResponse)
async def create_condominio(condominio: CondominioCreate, current_user: dict = Depends(get_current_user)):
    # Only admin can create condominios
    if current_user.get("user_type") != "admin":
        raise HTTPException(status_code=403, detail="Only admins can create condominios")
    
    condominio_dict = condominio.dict()
    condominio_dict["created_at"] = datetime.utcnow()
    
    result = await db.condominios.insert_one(condominio_dict)
    condominio_dict["id"] = str(result.inserted_id)
    
    return CondominioResponse(**condominio_dict)

@api_router.get("/condominios", response_model=List[CondominioResponse])
async def get_condominios(current_user: dict = Depends(get_current_user)):
    condominios = await db.condominios.find().to_list(1000)
    return [CondominioResponse(**serialize_doc(c)) for c in condominios]

@api_router.get("/condominios/{condominio_id}", response_model=CondominioResponse)
async def get_condominio(condominio_id: str, current_user: dict = Depends(get_current_user)):
    condominio = await db.condominios.find_one({"_id": ObjectId(condominio_id)})
    if not condominio:
        raise HTTPException(status_code=404, detail="Condominio not found")
    return CondominioResponse(**serialize_doc(condominio))

@api_router.put("/condominios/{condominio_id}", response_model=CondominioResponse)
async def update_condominio(condominio_id: str, condominio: CondominioCreate, current_user: dict = Depends(get_current_user)):
    # Only admin can update condominios
    if current_user.get("user_type") != "admin":
        raise HTTPException(status_code=403, detail="Only admins can update condominios")
    
    # Check if condominio exists
    existing = await db.condominios.find_one({"_id": ObjectId(condominio_id)})
    if not existing:
        raise HTTPException(status_code=404, detail="Condominio not found")
    
    # Update condominio
    update_data = condominio.dict()
    await db.condominios.update_one(
        {"_id": ObjectId(condominio_id)},
        {"$set": update_data}
    )
    
    # Return updated condominio
    updated = await db.condominios.find_one({"_id": ObjectId(condominio_id)})
    return CondominioResponse(**serialize_doc(updated))

@api_router.delete("/condominios/{condominio_id}")
async def delete_condominio(condominio_id: str, current_user: dict = Depends(get_current_user)):
    # Only admin can delete condominios
    if current_user.get("user_type") != "admin":
        raise HTTPException(status_code=403, detail="Only admins can delete condominios")
    
    # Check if condominio exists
    condominio = await db.condominios.find_one({"_id": ObjectId(condominio_id)})
    if not condominio:
        raise HTTPException(status_code=404, detail="Condominio not found")
    
    # Check if there are users linked to this condominio
    users_count = await db.users.count_documents({"condominio_id": condominio_id})
    if users_count > 0:
        raise HTTPException(
            status_code=400, 
            detail=f"Cannot delete condominio. There are {users_count} users linked to it."
        )
    
    # Delete condominio
    await db.condominios.delete_one({"_id": ObjectId(condominio_id)})
    
    return {"message": "Condominio deleted successfully"}

# ==================== AUTH ROUTES ====================

@api_router.post("/register", response_model=TokenResponse)
async def register(user_data: UserRegister):
    try:
        logging.info(f"🔍 INICIANDO CADASTRO - Email: {user_data.email}, Tipo: {user_data.user_type}")
        
        # Check if user exists with same email AND user_type (permitir mesmo email para tipos diferentes)
        existing_user = await db.users.find_one({
            "email": user_data.email,
            "user_type": user_data.user_type
        })
        if existing_user:
            logging.warning(f"❌ Email duplicado: {user_data.email} para tipo {user_data.user_type}")
            raise HTTPException(status_code=400, detail=f"Já existe um {user_data.user_type} cadastrado com este email")
        
        # Validate condominio for morador and sindico
        if user_data.user_type in ["morador", "sindico"]:
            logging.info(f"🏢 Validando condomínio para morador/síndico: {user_data.condominio_id}")
            if not user_data.condominio_id:
                logging.error("❌ ERRO: Condominio ID não fornecido")
                raise HTTPException(status_code=400, detail="Condominio ID obrigatório para morador/síndico")
            condominio = await db.condominios.find_one({"_id": ObjectId(user_data.condominio_id)})
            if not condominio:
                logging.error(f"❌ ERRO: Condomínio não encontrado - ID: {user_data.condominio_id}")
                raise HTTPException(status_code=404, detail="Condomínio não encontrado")
            logging.info(f"✅ Condomínio válido: {condominio['nome']}")
        
        # Validate prestador/entretenimento requirements
        if user_data.user_type in ["prestador", "entretenimento"]:
            logging.info(f"👷 Validando prestador/entretenimento")
            if not user_data.cnpj:
                logging.error("❌ ERRO: CNPJ não fornecido")
                raise HTTPException(status_code=400, detail="CNPJ/CPF obrigatório para prestador")
            if not user_data.category_ids or len(user_data.category_ids) == 0:
                logging.error("❌ ERRO: Nenhuma categoria selecionada")
                raise HTTPException(status_code=400, detail="Selecione pelo menos uma categoria de serviço")
        
        # Create user
        logging.info(f"✅ Validações passaram. Criando usuário...")
        user_dict = user_data.dict()
        user_dict["password"] = get_password_hash(user_data.password)
        user_dict["created_at"] = datetime.utcnow()
        
        # Set approval status - Prestadores são aprovados automaticamente
        if user_data.user_type in ["prestador", "entretenimento"]:
            user_dict["approval_status"] = "approved"  # Auto-aprovado
            user_dict["rejection_reason"] = None
        else:
            user_dict["approval_status"] = "approved"  # Auto-approve morador, admin, sindico
            user_dict["rejection_reason"] = None
        
        logging.info(f"📝 Inserindo usuário no banco de dados...")
        result = await db.users.insert_one(user_dict)
        user_id = str(result.inserted_id)
        logging.info(f"✅ Usuário criado com ID: {user_id}")
        
        # Create token
        access_token = create_access_token(data={"sub": user_id})
        
        # Return user without password
        user_dict.pop("password")
        user_dict["id"] = user_id
        
        logging.info(f"🎉 CADASTRO CONCLUÍDO COM SUCESSO - Email: {user_data.email}, ID: {user_id}")
        
        return TokenResponse(
            access_token=access_token,
            token_type="bearer",
            user=UserResponse(**user_dict)
        )
    except HTTPException as he:
        logging.error(f"❌ HTTPException no cadastro: Status={he.status_code}, Detail={he.detail}")
        raise
    except Exception as e:
        logging.error(f"❌ Exception inesperada no cadastro: {str(e)}")
        logging.error(f"❌ Traceback: {e.__class__.__name__}")
        raise HTTPException(status_code=500, detail=f"Erro ao processar cadastro: {str(e)}")

@api_router.post("/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    user_id = str(user["_id"])
    access_token = create_access_token(data={"sub": user_id})
    
    user.pop("password")
    user["id"] = user_id
    del user["_id"]
    
    # Garantir campos opcionais com valores padrão e tipos corretos
    if "documentos" not in user or not isinstance(user.get("documentos"), list):
        user["documentos"] = []
    if "category_ids" not in user or not isinstance(user.get("category_ids"), list):
        user["category_ids"] = []
    if "especialidades" not in user or not isinstance(user.get("especialidades"), list):
        user["especialidades"] = []
    if "approval_status" not in user:
        user["approval_status"] = "approved"
    
    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=UserResponse(**user)
    )

@api_router.get("/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    current_user["id"] = str(current_user["_id"])
    del current_user["_id"]
    current_user.pop("password", None)
    return UserResponse(**current_user)

# ==================== SERVICE REQUEST ROUTES ====================

@api_router.delete("/service-requests/{request_id}")
async def delete_service_request(request_id: str, current_user: dict = Depends(get_current_user)):
    # Only morador can delete their own requests
    if current_user.get("user_type") != "morador":
        raise HTTPException(status_code=403, detail="Only moradores can delete service requests")
    
    request = await db.service_requests.find_one({"_id": ObjectId(request_id)})
    if not request:
        raise HTTPException(status_code=404, detail="Service request not found")
    
    # Only owner can delete
    if str(request["morador_id"]) != str(current_user["_id"]):
        raise HTTPException(status_code=403, detail="Only the owner can delete this request")
    
    # Check if there are budgets
    budgets_count = await db.budgets.count_documents({"service_request_id": request_id})
    if budgets_count > 0:
        raise HTTPException(status_code=400, detail="Cannot delete request with existing budgets")
    
    # Delete the request
    await db.service_requests.delete_one({"_id": ObjectId(request_id)})
    
    return {"message": "Service request deleted successfully"}

@api_router.post("/service-requests", response_model=ServiceRequestResponse)
async def create_service_request(request_data: ServiceRequestCreate, current_user: dict = Depends(get_current_user)):
    if current_user.get("user_type") != "morador":
        raise HTTPException(status_code=403, detail="Only moradores can create service requests")
    
    request_dict = request_data.dict()
    request_dict["morador_id"] = str(current_user["_id"])
    request_dict["morador_nome"] = current_user["nome"]
    request_dict["condominio_id"] = current_user["condominio_id"]
    request_dict["status"] = "pending"
    request_dict["created_at"] = datetime.utcnow()
    request_dict["updated_at"] = datetime.utcnow()
    
    result = await db.service_requests.insert_one(request_dict)
    request_dict["id"] = str(result.inserted_id)
    
    return ServiceRequestResponse(**request_dict)

@api_router.get("/service-requests", response_model=List[ServiceRequestResponse])
async def get_service_requests(current_user: dict = Depends(get_current_user)):
    query = {}
    
    if current_user.get("user_type") == "morador":
        query["morador_id"] = str(current_user["_id"])
    elif current_user.get("user_type") == "prestador":
        # Prestador sees requests from their condominios
        condominios_ids = current_user.get("condominios_ids", [])
        query["condominio_id"] = {"$in": condominios_ids}
    elif current_user.get("user_type") == "sindico":
        query["condominio_id"] = current_user.get("condominio_id")
    # Admin sees all
    
    requests = await db.service_requests.find(query).sort("created_at", -1).to_list(1000)
    return [ServiceRequestResponse(**serialize_doc(r)) for r in requests]

@api_router.get("/service-requests/{request_id}", response_model=ServiceRequestResponse)
async def get_service_request(request_id: str, current_user: dict = Depends(get_current_user)):
    service_request = await db.service_requests.find_one({"_id": ObjectId(request_id)})
    if not service_request:
        raise HTTPException(status_code=404, detail="Service request not found")
    return ServiceRequestResponse(**serialize_doc(service_request))

# ==================== BUDGET ROUTES ====================

@api_router.post("/budgets", response_model=BudgetResponse)
async def create_budget(budget_data: BudgetCreate, current_user: dict = Depends(get_current_user)):
    if current_user.get("user_type") not in ["prestador", "entretenimento"]:
        raise HTTPException(status_code=403, detail="Only prestadores can create budgets")
    
    # Check if service request exists
    service_request = await db.service_requests.find_one({"_id": ObjectId(budget_data.service_request_id)})
    if not service_request:
        raise HTTPException(status_code=404, detail="Service request not found")
    
    # Check if already has 4 budgets - limit reached
    existing_budgets_count = await db.budgets.count_documents({"service_request_id": budget_data.service_request_id})
    if existing_budgets_count >= 4:
        raise HTTPException(status_code=400, detail="Maximum of 4 budgets per request reached")
    
    # Check if this prestador already sent a budget
    existing_budget = await db.budgets.find_one({
        "service_request_id": budget_data.service_request_id,
        "prestador_id": str(current_user["_id"])
    })
    if existing_budget:
        raise HTTPException(status_code=400, detail="You already sent a budget for this request")
    
    # Calculate total
    valor_materiais = sum(item.preco_total for item in budget_data.materiais)
    valor_total = budget_data.valor_mao_obra + valor_materiais
    
    budget_dict = budget_data.dict()
    budget_dict["prestador_id"] = str(current_user["_id"])
    budget_dict["prestador_nome"] = current_user["nome"]
    budget_dict["valor_total"] = valor_total
    budget_dict["status"] = "pending"
    budget_dict["alerta_preco_alto"] = False  # TODO: Implement price checking logic
    budget_dict["created_at"] = datetime.utcnow()
    
    result = await db.budgets.insert_one(budget_dict)
    budget_dict["id"] = str(result.inserted_id)
    
    # Update service request status
    await db.service_requests.update_one(
        {"_id": ObjectId(budget_data.service_request_id)},
        {"$set": {"status": "budgeted", "prestador_id": str(current_user["_id"]), "prestador_nome": current_user["nome"]}}
    )
    
    return BudgetResponse(**budget_dict)

@api_router.get("/budgets/service-request/{request_id}", response_model=List[BudgetResponse])
async def get_budgets_by_request(request_id: str, current_user: dict = Depends(get_current_user)):
    budgets = await db.budgets.find({"service_request_id": request_id}).to_list(1000)
    return [BudgetResponse(**serialize_doc(b)) for b in budgets]

@api_router.get("/budgets/{budget_id}", response_model=BudgetResponse)
async def get_budget_by_id(budget_id: str, current_user: dict = Depends(get_current_user)):
    budget = await db.budgets.find_one({"_id": ObjectId(budget_id)})
    if not budget:
        raise HTTPException(status_code=404, detail="Budget not found")
    return BudgetResponse(**serialize_doc(budget))

@api_router.post("/budgets/approve")
async def approve_budget(approval: BudgetApproval, current_user: dict = Depends(get_current_user)):
    if current_user.get("user_type") != "morador":
        raise HTTPException(status_code=403, detail="Only moradores can approve budgets")
    
    budget = await db.budgets.find_one({"_id": ObjectId(approval.budget_id)})
    if not budget:
        raise HTTPException(status_code=404, detail="Budget not found")
    
    if approval.approved:
        # Update budget status
        await db.budgets.update_one(
            {"_id": ObjectId(approval.budget_id)},
            {"$set": {"status": "approved"}}
        )
        
        # Update service request
        await db.service_requests.update_one(
            {"_id": ObjectId(budget["service_request_id"])},
            {"$set": {"status": "approved"}}
        )
        
        # Generate PINs
        pin_chegada = str(secrets.randbelow(10000)).zfill(4)
        pin_saida = str(secrets.randbelow(10000)).zfill(4)
        
        pin_data = {
            "service_request_id": budget["service_request_id"],
            "pin_chegada": pin_chegada,
            "pin_saida": pin_saida,
            "pin_chegada_usado": False,
            "pin_saida_usado": False,
            "created_at": datetime.utcnow()
        }
        await db.pins.insert_one(pin_data)
        
        # Create payment in escrow
        valor_final = budget["valor_mao_obra"] if approval.apenas_mao_obra else budget["valor_total"]
        payment_data = {
            "service_request_id": budget["service_request_id"],
            "budget_id": str(budget["_id"]),
            "morador_id": str(current_user["_id"]),
            "prestador_id": budget["prestador_id"],
            "valor": valor_final,
            "status": "in_escrow",  # in_escrow, released, refunded
            "created_at": datetime.utcnow()
        }
        await db.payments.insert_one(payment_data)
        
        return {"message": "Budget approved", "pins": {"pin_chegada": pin_chegada, "pin_saida": pin_saida}}
    else:
        await db.budgets.update_one(
            {"_id": ObjectId(approval.budget_id)},
            {"$set": {"status": "rejected"}}
        )
        return {"message": "Budget rejected"}

# ==================== PIN ROUTES ====================

@api_router.post("/pins/validate")
async def validate_pin(validation: PINValidate, current_user: dict = Depends(get_current_user)):
    pin_data = await db.pins.find_one({"service_request_id": validation.service_request_id})
    if not pin_data:
        raise HTTPException(status_code=404, detail="PIN not found")
    
    if validation.tipo == "chegada":
        if pin_data["pin_chegada"] != validation.pin:
            raise HTTPException(status_code=400, detail="Invalid PIN")
        if pin_data.get("pin_chegada_usado"):
            raise HTTPException(status_code=400, detail="PIN already used")
        
        await db.pins.update_one(
            {"_id": pin_data["_id"]},
            {"$set": {"pin_chegada_usado": True, "hora_chegada": datetime.utcnow()}}
        )
        
        await db.service_requests.update_one(
            {"_id": ObjectId(validation.service_request_id)},
            {"$set": {"status": "in_progress"}}
        )
        
        return {"message": "PIN de chegada validado", "status": "success"}
    
    elif validation.tipo == "saida":
        if pin_data["pin_saida"] != validation.pin:
            raise HTTPException(status_code=400, detail="Invalid PIN")
        if pin_data.get("pin_saida_usado"):
            raise HTTPException(status_code=400, detail="PIN already used")
        
        await db.pins.update_one(
            {"_id": pin_data["_id"]},
            {"$set": {"pin_saida_usado": True, "hora_saida": datetime.utcnow()}}
        )
        
        await db.service_requests.update_one(
            {"_id": ObjectId(validation.service_request_id)},
            {"$set": {"status": "completed"}}
        )
        
        # Release payment from escrow
        payment = await db.payments.find_one({"service_request_id": validation.service_request_id})
        if payment:
            await db.payments.update_one(
                {"_id": payment["_id"]},
                {"$set": {"status": "released", "released_at": datetime.utcnow()}}
            )
        
        return {"message": "PIN de saída validado. Pagamento liberado!", "status": "success"}

@api_router.get("/pins/{service_request_id}")
async def get_pins(service_request_id: str, current_user: dict = Depends(get_current_user)):
    pins = await db.pins.find_one({"service_request_id": service_request_id})
    if not pins:
        raise HTTPException(status_code=404, detail="PINs not found")
    
    return {
        "pin_chegada": pins["pin_chegada"],
        "pin_saida": pins["pin_saida"],
        "pin_chegada_usado": pins.get("pin_chegada_usado", False),
        "pin_saida_usado": pins.get("pin_saida_usado", False)
    }

# ==================== RATING ROUTES ====================

@api_router.post("/ratings", response_model=RatingResponse)
async def create_rating(rating_data: RatingCreate, current_user: dict = Depends(get_current_user)):
    if current_user.get("user_type") != "morador":
        raise HTTPException(status_code=403, detail="Only moradores can rate services")
    
    service_request = await db.service_requests.find_one({"_id": ObjectId(rating_data.service_request_id)})
    if not service_request:
        raise HTTPException(status_code=404, detail="Service request not found")
    
    rating_dict = rating_data.dict()
    rating_dict["morador_id"] = str(current_user["_id"])
    rating_dict["prestador_id"] = service_request["prestador_id"]
    rating_dict["created_at"] = datetime.utcnow()
    
    result = await db.ratings.insert_one(rating_dict)
    rating_dict["id"] = str(result.inserted_id)
    
    return RatingResponse(**rating_dict)

@api_router.get("/ratings/prestador/{prestador_id}")
async def get_prestador_ratings(prestador_id: str):
    ratings = await db.ratings.find({"prestador_id": prestador_id}).to_list(1000)
    if not ratings:
        return {"average_rating": 0, "total_ratings": 0, "ratings": []}
    
    total = sum(r["nota"] for r in ratings)
    average = total / len(ratings)
    
    return {
        "average_rating": round(average, 2),
        "total_ratings": len(ratings),
        "ratings": [RatingResponse(**serialize_doc(r)) for r in ratings]
    }

@api_router.post("/service-requests/{service_request_id}/rate", response_model=RatingResponse)
async def rate_service(service_request_id: str, rating_data: RatingCreate, current_user: dict = Depends(get_current_user)):
    if current_user.get("user_type") != "morador":
        raise HTTPException(status_code=403, detail="Only moradores can rate services")
    
    service_request = await db.service_requests.find_one({"_id": ObjectId(service_request_id)})
    if not service_request:
        raise HTTPException(status_code=404, detail="Service request not found")
    
    if service_request.get("morador_id") != str(current_user["_id"]):
        raise HTTPException(status_code=403, detail="You can only rate your own service requests")
    
    rating_dict = rating_data.dict()
    rating_dict["morador_id"] = str(current_user["_id"])
    rating_dict["prestador_id"] = service_request["prestador_id"]
    rating_dict["service_request_id"] = service_request_id
    rating_dict["created_at"] = datetime.utcnow()
    
    result = await db.ratings.insert_one(rating_dict)
    rating_dict["id"] = str(result.inserted_id)
    
    return RatingResponse(**rating_dict)




# ==================== CONTACT LOG ROUTES ====================

@api_router.post("/contact-log", response_model=ContactLogResponse)
async def log_contact(contact_log: ContactLogCreate, current_user: dict = Depends(get_current_user)):
    """Log quando um morador clica para contatar um prestador via WhatsApp"""
    if current_user.get("user_type") != "morador":
        raise HTTPException(status_code=403, detail="Only moradores can log contacts")
    
    log_dict = contact_log.dict()
    log_dict["morador_id"] = str(current_user["_id"])
    log_dict["created_at"] = datetime.utcnow()
    
    result = await db.contact_logs.insert_one(log_dict)
    log_dict["id"] = str(result.inserted_id)
    
    print(f"📞 Contact logged: Morador {current_user.get('nome')} → Prestador {contact_log.prestador_id} via {contact_log.tipo}")
    
    return ContactLogResponse(**log_dict)

@api_router.get("/contact-log/prestador/{prestador_id}")
async def get_prestador_contact_stats(prestador_id: str, current_user: dict = Depends(get_current_user)):
    """Get contact statistics for a prestador (admin only)"""
    if current_user.get("user_type") != "admin":
        raise HTTPException(status_code=403, detail="Only admins can view contact stats")
    
    logs = await db.contact_logs.find({"prestador_id": prestador_id}).to_list(1000)
    
    return {
        "prestador_id": prestador_id,
        "total_contacts": len(logs),
        "whatsapp_contacts": len([l for l in logs if l.get("tipo") == "whatsapp"]),
        "recent_contacts": [serialize_doc(l) for l in logs[-10:]]  # Last 10
    }


# ==================== AVALIACAO (PROVIDER RATING) ROUTES ====================

@api_router.post("/avaliacoes", response_model=AvaliacaoResponse)
async def criar_avaliacao(avaliacao: AvaliacaoCreate, current_user: dict = Depends(get_current_user)):
    """Morador cria avaliação para um prestador (só após 2 dias do contato)"""
    if current_user.get("user_type") != "morador":
        raise HTTPException(status_code=403, detail="Only moradores can create ratings")
    
    # Validar nota (1-5)
    if avaliacao.nota < 1 or avaliacao.nota > 5:
        raise HTTPException(status_code=400, detail="Rating must be between 1 and 5")
    
    # Verificar se já passou 2 dias desde o último contato
    dois_dias_atras = datetime.utcnow() - timedelta(days=2)
    ultimo_contato = await db.contact_logs.find_one({
        "morador_id": str(current_user["_id"]),
        "prestador_id": avaliacao.prestador_id,
        "created_at": {"$lte": dois_dias_atras}
    })
    
    if not ultimo_contato:
        raise HTTPException(
            status_code=403, 
            detail="You can only rate a provider 2 days after contacting them"
        )
    
    # Verificar se prestador existe
    prestador = await db.users.find_one({"_id": ObjectId(avaliacao.prestador_id)})
    if not prestador:
        raise HTTPException(status_code=404, detail="Provider not found")
    
    # Criar avaliação
    avaliacao_dict = avaliacao.dict()
    avaliacao_dict["morador_id"] = str(current_user["_id"])
    avaliacao_dict["morador_nome"] = current_user.get("nome")
    avaliacao_dict["created_at"] = datetime.utcnow()
    
    result = await db.avaliacoes.insert_one(avaliacao_dict)
    avaliacao_dict["id"] = str(result.inserted_id)
    
    print(f"⭐ Rating created: {current_user.get('nome')} gave {avaliacao.nota} stars to provider {avaliacao.prestador_id}")
    
    return AvaliacaoResponse(**avaliacao_dict)


@api_router.get("/avaliacoes/prestador/{prestador_id}", response_model=List[AvaliacaoResponse])
async def listar_avaliacoes_prestador(prestador_id: str):
    """Lista todas as avaliações de um prestador (público)"""
    avaliacoes = await db.avaliacoes.find({"prestador_id": prestador_id}).sort("created_at", -1).to_list(1000)
    return [AvaliacaoResponse(**serialize_doc(a)) for a in avaliacoes]


@api_router.get("/avaliacoes/prestador/{prestador_id}/media", response_model=MediaAvaliacaoResponse)
async def get_media_avaliacoes(prestador_id: str):
    """Retorna a média de avaliações e total de avaliações de um prestador (público)"""
    avaliacoes = await db.avaliacoes.find({"prestador_id": prestador_id}).to_list(1000)
    
    if not avaliacoes:
        return MediaAvaliacaoResponse(
            prestador_id=prestador_id,
            media=0.0,
            total_avaliacoes=0
        )
    
    total = len(avaliacoes)
    soma = sum(a.get("nota", 0) for a in avaliacoes)
    media = round(soma / total, 1) if total > 0 else 0.0
    
    return MediaAvaliacaoResponse(
        prestador_id=prestador_id,
        media=media,
        total_avaliacoes=total
    )


@api_router.get("/avaliacoes/pode-avaliar/{prestador_id}")
async def pode_avaliar_prestador(prestador_id: str, current_user: dict = Depends(get_current_user)):
    """Verifica se o morador pode avaliar este prestador (já passou 2 dias do contato)"""
    if current_user.get("user_type") != "morador":
        raise HTTPException(status_code=403, detail="Only moradores can check rating eligibility")
    
    # Verificar se já passou 2 dias desde o último contato
    dois_dias_atras = datetime.utcnow() - timedelta(days=2)
    ultimo_contato = await db.contact_logs.find_one({
        "morador_id": str(current_user["_id"]),
        "prestador_id": prestador_id,
        "created_at": {"$lte": dois_dias_atras}
    })
    
    return {
        "pode_avaliar": ultimo_contato is not None,
        "prestador_id": prestador_id
    }


# ==================== PLANOS DE ASSINATURA ROUTES (por Condomínios) ====================

@api_router.post("/planos-assinatura", response_model=PlanoAssinaturaResponse)
async def create_plano_assinatura(plano: PlanoAssinaturaCreate, current_user: dict = Depends(get_current_user)):
    """Admin cria novo plano de assinatura"""
    if current_user.get("user_type") != "admin":
        raise HTTPException(status_code=403, detail="Only admins can create plans")
    
    plano_dict = plano.dict()
    plano_dict["created_at"] = datetime.utcnow()
    
    result = await db.planos_assinatura.insert_one(plano_dict)
    plano_dict["id"] = str(result.inserted_id)
    
    print(f"📋 Plano criado: {plano.nome} - R$ {plano.valor_mensal}/mês")
    return PlanoAssinaturaResponse(**plano_dict)


@api_router.get("/planos-assinatura", response_model=List[PlanoAssinaturaResponse])
async def get_planos_assinatura():
    """Lista todos os planos ativos (público)"""
    planos = await db.planos_assinatura.find({"ativo": True}).sort("min_condominios", 1).to_list(1000)
    return [PlanoAssinaturaResponse(**serialize_doc(p)) for p in planos]


@api_router.get("/planos-assinatura/calcular")
async def calcular_plano(num_condominios: int):
    """Calcula qual plano é necessário baseado na quantidade de condomínios"""
    if num_condominios == 0:
        return {
            "plano": None,
            "valor_mensal": 0,
            "mensagem": "Sem condomínios selecionados. O cadastro ficará inativo."
        }
    
    # Buscar plano adequado
    planos = await db.planos_assinatura.find({"ativo": True}).sort("min_condominios", 1).to_list(1000)
    
    plano_adequado = None
    for plano in planos:
        if num_condominios >= plano["min_condominios"]:
            if plano.get("max_condominios") is None or num_condominios <= plano["max_condominios"]:
                plano_adequado = plano
                break
    
    if not plano_adequado:
        raise HTTPException(status_code=404, detail="Nenhum plano disponível para esta quantidade de condomínios")
    
    return {
        "plano_id": str(plano_adequado["_id"]),
        "plano_nome": plano_adequado["nome"],
        "valor_mensal": plano_adequado["valor_mensal"],
        "min_condominios": plano_adequado["min_condominios"],
        "max_condominios": plano_adequado.get("max_condominios"),
        "descricao": plano_adequado.get("descricao")
    }


@api_router.put("/planos-assinatura/{plano_id}", response_model=PlanoAssinaturaResponse)
async def update_plano_assinatura(plano_id: str, plano: PlanoAssinaturaUpdate, current_user: dict = Depends(get_current_user)):
    """Admin edita plano de assinatura"""
    if current_user.get("user_type") != "admin":
        raise HTTPException(status_code=403, detail="Only admins can edit plans")
    
    existing = await db.planos_assinatura.find_one({"_id": ObjectId(plano_id)})
    if not existing:
        raise HTTPException(status_code=404, detail="Plano not found")
    
    update_data = {k: v for k, v in plano.dict().items() if v is not None}
    
    if update_data:
        await db.planos_assinatura.update_one(
            {"_id": ObjectId(plano_id)},
            {"$set": update_data}
        )
    
    updated = await db.planos_assinatura.find_one({"_id": ObjectId(plano_id)})
    return PlanoAssinaturaResponse(**serialize_doc(updated))


@api_router.delete("/planos-assinatura/{plano_id}")
async def delete_plano_assinatura(plano_id: str, current_user: dict = Depends(get_current_user)):
    """Admin deleta plano de assinatura"""
    if current_user.get("user_type") != "admin":
        raise HTTPException(status_code=403, detail="Only admins can delete plans")
    
    plano = await db.planos_assinatura.find_one({"_id": ObjectId(plano_id)})
    if not plano:
        raise HTTPException(status_code=404, detail="Plano not found")
    
    # Soft delete
    await db.planos_assinatura.update_one(
        {"_id": ObjectId(plano_id)},
        {"$set": {"ativo": False}}
    )
    
    return {"message": "Plano desativado com sucesso"}


# ==================== SUBSCRIPTION ROUTES (deprecated) ====================

@api_router.post("/subscriptions", response_model=SubscriptionResponse)
async def create_subscription(subscription: SubscriptionCreate, current_user: dict = Depends(get_current_user)):
    """Create or upgrade subscription for prestador"""
    if current_user.get("user_type") not in ["prestador", "entretenimento"]:
        raise HTTPException(status_code=403, detail="Only prestadores can subscribe")
    
    # Check if already has active subscription
    existing = await db.subscriptions.find_one({
        "prestador_id": str(current_user["_id"]),
        "status": "active"
    })
    
    if existing:
        raise HTTPException(status_code=400, detail="You already have an active subscription")
    
    # Calculate values based on plan
    valores = {
        "basico": {"mensal": 29.90, "anual": 299.00},
        "plus": {"mensal": 49.90, "anual": 499.00}
    }
    
    valor = valores.get(subscription.plano, {}).get(subscription.periodo, 29.90)
    
    # Calculate expiration (30 days for mensal, 365 for anual)
    dias = 30 if subscription.periodo == "mensal" else 365
    from datetime import timedelta
    vencimento = datetime.utcnow() + timedelta(days=dias)
    
    subscription_dict = subscription.dict()
    subscription_dict["prestador_id"] = str(current_user["_id"])
    subscription_dict["status"] = "pending"  # Muda para active após pagamento
    subscription_dict["valor"] = valor
    subscription_dict["inicio"] = datetime.utcnow()
    subscription_dict["vencimento"] = vencimento
    subscription_dict["created_at"] = datetime.utcnow()
    
    result = await db.subscriptions.insert_one(subscription_dict)
    subscription_dict["id"] = str(result.inserted_id)
    
    # Update user plano
    await db.users.update_one(
        {"_id": ObjectId(current_user["_id"])},
        {"$set": {"plano": subscription.plano}}
    )
    
    print(f"📦 Subscription created: {subscription.plano} - R$ {valor}")
    
    return SubscriptionResponse(**subscription_dict)

@api_router.get("/subscriptions/my-subscription", response_model=SubscriptionResponse)
async def get_my_subscription(current_user: dict = Depends(get_current_user)):
    """Get current user's active subscription"""
    subscription = await db.subscriptions.find_one({
        "prestador_id": str(current_user["_id"]),
        "status": {"$in": ["active", "pending"]}
    }, sort=[("created_at", -1)])
    
    if not subscription:
        raise HTTPException(status_code=404, detail="No active subscription found")
    
    return SubscriptionResponse(**serialize_doc(subscription))

@api_router.patch("/subscriptions/{subscription_id}/activate")
async def activate_subscription(subscription_id: str, current_user: dict = Depends(get_current_user)):
    """Activate subscription after payment confirmation (admin only for now)"""
    if current_user.get("user_type") != "admin":
        raise HTTPException(status_code=403, detail="Only admins can activate subscriptions")
    
    subscription = await db.subscriptions.find_one({"_id": ObjectId(subscription_id)})
    if not subscription:
        raise HTTPException(status_code=404, detail="Subscription not found")
    
    await db.subscriptions.update_one(
        {"_id": ObjectId(subscription_id)},
        {"$set": {"status": "active"}}
    )
    
    return {"message": "Subscription activated", "subscription_id": subscription_id}

@api_router.patch("/subscriptions/cancel")
async def cancel_subscription(current_user: dict = Depends(get_current_user)):
    """Cancel current subscription"""
    if current_user.get("user_type") not in ["prestador", "entretenimento"]:
        raise HTTPException(status_code=403, detail="Only prestadores can cancel subscriptions")
    
    subscription = await db.subscriptions.find_one({
        "prestador_id": str(current_user["_id"]),
        "status": "active"
    })
    
    if not subscription:
        raise HTTPException(status_code=404, detail="No active subscription found")
    
    await db.subscriptions.update_one(
        {"_id": subscription["_id"]},
        {"$set": {"status": "cancelled"}}
    )
    
    # Downgrade to basico
    await db.users.update_one(
        {"_id": ObjectId(current_user["_id"])},
        {"$set": {"plano": "basico"}}
    )
    
    return {"message": "Subscription cancelled"}

@api_router.get("/subscriptions", response_model=List[SubscriptionResponse])
async def get_all_subscriptions(current_user: dict = Depends(get_current_user)):
    """Get all subscriptions (admin only)"""
    if current_user.get("user_type") != "admin":
        raise HTTPException(status_code=403, detail="Only admins can view all subscriptions")
    
    subscriptions = await db.subscriptions.find({}).sort("created_at", -1).to_list(1000)
    return [SubscriptionResponse(**serialize_doc(s)) for s in subscriptions]



# ==================== LOJAS (ESTABELECIMENTOS) ROUTES ====================

# ==================== LOJA ROUTES ====================

@api_router.post("/lojas", response_model=LojaResponse)
async def create_loja(loja: LojaCreate, current_user: dict = Depends(get_current_user)):
    """Prestador cria sua loja"""
    if current_user.get("user_type") not in ["prestador", "entretenimento"]:
        raise HTTPException(status_code=403, detail="Only prestadores can create lojas")
    
    # Verific if prestador already has a loja
    existing = await db.lojas.find_one({"prestador_id": str(current_user["_id"])})
    if existing:
        raise HTTPException(status_code=400, detail="You already have a loja. Use PUT to update it.")
    
    loja_dict = loja.dict()
    loja_dict["prestador_id"] = str(current_user["_id"])
    loja_dict["ativa"] = True
    loja_dict["created_at"] = datetime.utcnow()
    
    result = await db.lojas.insert_one(loja_dict)
    loja_dict["id"] = str(result.inserted_id)
    loja_dict["prestador_nome"] = current_user.get("nome")
    loja_dict["is_morador_condominio"] = current_user.get("is_morador_condominio", False)
    
    print(f"🏪 Loja created: {loja.nome} by {current_user.get('nome')}")
    return LojaResponse(**loja_dict)


@api_router.get("/lojas", response_model=List[LojaResponse])
async def get_lojas():
    """Get all active lojas"""
    lojas = await db.lojas.find({"ativa": True}).to_list(1000)
    
    result = []
    for loja in lojas:
        loja_dict = serialize_doc(loja)
        
        # Get prestador info
        prestador = await db.users.find_one({"_id": ObjectId(loja["prestador_id"])})
        if prestador:
            loja_dict["prestador_nome"] = prestador.get("nome")
            loja_dict["is_morador_condominio"] = prestador.get("is_morador_condominio", False)
        else:
            loja_dict["prestador_nome"] = "Desconhecido"
            loja_dict["is_morador_condominio"] = False
        
        result.append(LojaResponse(**loja_dict))
    
    print(f"🏪 Found {len(result)} lojas")
    return result


@api_router.get("/lojas/{loja_id}", response_model=LojaResponse)
async def get_loja(loja_id: str):
    """Get loja details"""
    loja = await db.lojas.find_one({"_id": ObjectId(loja_id), "ativa": True})
    if not loja:
        raise HTTPException(status_code=404, detail="Loja not found")
    
    loja_dict = serialize_doc(loja)
    
    # Get prestador info
    prestador = await db.users.find_one({"_id": ObjectId(loja["prestador_id"])})
    if prestador:
        loja_dict["prestador_nome"] = prestador.get("nome")
        loja_dict["is_morador_condominio"] = prestador.get("is_morador_condominio", False)
    else:
        loja_dict["prestador_nome"] = "Desconhecido"
        loja_dict["is_morador_condominio"] = False
    
    return LojaResponse(**loja_dict)


@api_router.get("/minha-loja", response_model=LojaResponse)
async def get_minha_loja(current_user: dict = Depends(get_current_user)):
    """Prestador vê sua própria loja"""
    if current_user.get("user_type") not in ["prestador", "entretenimento"]:
        raise HTTPException(status_code=403, detail="Only prestadores can access this")
    
    loja = await db.lojas.find_one({"prestador_id": str(current_user["_id"])})
    if not loja:
        raise HTTPException(status_code=404, detail="You don't have a loja yet. Create one first.")
    
    loja_dict = serialize_doc(loja)
    loja_dict["prestador_nome"] = current_user.get("nome")
    loja_dict["is_morador_condominio"] = current_user.get("is_morador_condominio", False)
    
    return LojaResponse(**loja_dict)


@api_router.put("/minha-loja", response_model=LojaResponse)
async def update_minha_loja(loja_update: LojaUpdate, current_user: dict = Depends(get_current_user)):
    """Prestador atualiza sua loja"""
    if current_user.get("user_type") not in ["prestador", "entretenimento"]:
        raise HTTPException(status_code=403, detail="Only prestadores can update lojas")
    
    loja = await db.lojas.find_one({"prestador_id": str(current_user["_id"])})
    if not loja:
        raise HTTPException(status_code=404, detail="You don't have a loja yet. Create one first.")
    
    update_data = {k: v for k, v in loja_update.dict().items() if v is not None}
    
    if update_data:
        await db.lojas.update_one(
            {"_id": loja["_id"]},
            {"$set": update_data}
        )
    
    # Return updated loja
    updated = await db.lojas.find_one({"_id": loja["_id"]})
    updated_dict = serialize_doc(updated)
    updated_dict["prestador_nome"] = current_user.get("nome")
    updated_dict["is_morador_condominio"] = current_user.get("is_morador_condominio", False)
    
    return LojaResponse(**updated_dict)


# ==================== PRODUTO ROUTES ====================

@api_router.post("/produtos", response_model=ProdutoResponse)
async def create_produto(produto: ProdutoCreate, current_user: dict = Depends(get_current_user)):
    """Prestador com loja cria novo produto"""
    if current_user.get("user_type") not in ["prestador", "entretenimento"]:
        raise HTTPException(status_code=403, detail="Only prestadores can create produtos")
    
    # Verificar se prestador tem loja
    loja = await db.lojas.find_one({"prestador_id": str(current_user["_id"])})
    if not loja:
        raise HTTPException(status_code=404, detail="You need to create a loja first")
    
    produto_dict = produto.dict()
    produto_dict["loja_id"] = str(loja["_id"])
    produto_dict["created_at"] = datetime.utcnow()
    
    result = await db.produtos.insert_one(produto_dict)
    produto_dict["id"] = str(result.inserted_id)
    produto_dict["loja_nome"] = current_user.get("nome")
    
    return ProdutoResponse(**produto_dict)

@api_router.get("/meus-produtos", response_model=List[ProdutoResponse])
async def get_meus_produtos(current_user: dict = Depends(get_current_user)):
    """Prestador vê seus próprios produtos"""
    if current_user.get("user_type") not in ["prestador", "entretenimento"]:
        raise HTTPException(status_code=403, detail="Only prestadores can access this")
    
    # Buscar loja do prestador
    loja = await db.lojas.find_one({"prestador_id": str(current_user["_id"])})
    if not loja:
        return []  # Sem loja = sem produtos
    
    produtos = await db.produtos.find({"loja_id": str(loja["_id"])}).to_list(1000)
    
    result = []
    for p in produtos:
        p_dict = serialize_doc(p)
        p_dict["loja_nome"] = loja.get("nome", "Minha Loja")
        result.append(ProdutoResponse(**p_dict))
    
    return result


@api_router.get("/lojas/{loja_id}/produtos", response_model=List[ProdutoResponse])
async def get_produtos_loja(loja_id: str):
    """Get produtos de uma loja específica (público)"""
    loja = await db.lojas.find_one({"_id": ObjectId(loja_id)})
    if not loja:
        raise HTTPException(status_code=404, detail="Loja not found")
    
    produtos = await db.produtos.find({
        "loja_id": loja_id,
        "disponivel": True
    }).to_list(1000)
    
    result = []
    for p in produtos:
        p_dict = serialize_doc(p)
        p_dict["loja_nome"] = loja.get("nome", "Loja")
        result.append(ProdutoResponse(**p_dict))
    
    return result

@api_router.get("/produtos/{produto_id}", response_model=ProdutoResponse)
async def get_produto(produto_id: str):
    produto = await db.produtos.find_one({"_id": ObjectId(produto_id)})
    if not produto:
        raise HTTPException(status_code=404, detail="Produto not found")
    
    p_dict = serialize_doc(produto)
    loja = await db.users.find_one({"_id": ObjectId(produto["loja_id"])})
    p_dict["loja_nome"] = loja.get("nome") if loja else "Loja"
    
    return ProdutoResponse(**p_dict)

@api_router.put("/produtos/{produto_id}", response_model=ProdutoResponse)
async def update_produto(produto_id: str, produto_update: ProdutoUpdate, current_user: dict = Depends(get_current_user)):
    """Update produto (only owner)"""
    produto = await db.produtos.find_one({"_id": ObjectId(produto_id)})
    if not produto:
        raise HTTPException(status_code=404, detail="Produto not found")
    
    if produto["loja_id"] != str(current_user["_id"]):
        raise HTTPException(status_code=403, detail="Not your produto")
    
    update_data = {k: v for k, v in produto_update.dict(exclude_unset=True).items()}
    if update_data:
        await db.produtos.update_one(
            {"_id": ObjectId(produto_id)},
            {"$set": update_data}
        )
    
    updated = await db.produtos.find_one({"_id": ObjectId(produto_id)})
    updated_dict = serialize_doc(updated)
    updated_dict["loja_nome"] = current_user.get("nome")
    
    return ProdutoResponse(**updated_dict)

@api_router.delete("/produtos/{produto_id}")
async def delete_produto(produto_id: str, current_user: dict = Depends(get_current_user)):
    """Delete produto (only owner)"""
    produto = await db.produtos.find_one({"_id": ObjectId(produto_id)})
    if not produto:
        raise HTTPException(status_code=404, detail="Produto not found")
    
    if produto["loja_id"] != str(current_user["_id"]):
        raise HTTPException(status_code=403, detail="Not your produto")
    
    await db.produtos.delete_one({"_id": ObjectId(produto_id)})
    
    return {"message": "Produto deleted"}


# ==================== CARRINHO ROUTES ====================

@api_router.post("/carrinho", response_model=CarrinhoItemResponse)
async def add_to_carrinho(item: CarrinhoItemAdd, current_user: dict = Depends(get_current_user)):
    """Adicionar produto ao carrinho"""
    if current_user.get("user_type") != "morador":
        raise HTTPException(status_code=403, detail="Apenas moradores podem adicionar ao carrinho")
    
    # Buscar informações do produto
    produto = await db.servicos.find_one({"_id": ObjectId(item.produto_id), "tipo": "produto", "ativo": True})
    if not produto:
        raise HTTPException(status_code=404, detail="Produto não encontrado ou inativo")
    
    morador_id = str(current_user["_id"])
    prestador_id = produto["prestador_id"]
    
    # Verificar se já existe no carrinho
    existing_item = await db.carrinho.find_one({
        "morador_id": morador_id,
        "produto_id": item.produto_id
    })
    
    if existing_item:
        # Atualizar quantidade
        nova_quantidade = existing_item["quantidade"] + item.quantidade
        subtotal = nova_quantidade * produto["preco"]
        
        await db.carrinho.update_one(
            {"_id": existing_item["_id"]},
            {"$set": {
                "quantidade": nova_quantidade,
                "subtotal": subtotal,
                "updated_at": datetime.utcnow()
            }}
        )
        
        updated_item = await db.carrinho.find_one({"_id": existing_item["_id"]})
        return CarrinhoItemResponse(**serialize_doc(updated_item))
    
    # Criar novo item no carrinho
    carrinho_item = {
        "morador_id": morador_id,
        "prestador_id": prestador_id,
        "produto_id": item.produto_id,
        "produto_nome": produto["titulo"],
        "produto_preco": produto["preco"],
        "produto_foto": produto.get("foto"),
        "quantidade": item.quantidade,
        "subtotal": item.quantidade * produto["preco"],
        "created_at": datetime.utcnow()
    }
    
    result = await db.carrinho.insert_one(carrinho_item)
    carrinho_item["_id"] = result.inserted_id
    
    return CarrinhoItemResponse(**serialize_doc(carrinho_item))


@api_router.get("/carrinho", response_model=CarrinhoResponse)
async def get_carrinho(current_user: dict = Depends(get_current_user)):
    """Listar itens do carrinho do morador"""
    if current_user.get("user_type") != "morador":
        raise HTTPException(status_code=403, detail="Apenas moradores podem acessar carrinho")
    
    morador_id = str(current_user["_id"])
    items = await db.carrinho.find({"morador_id": morador_id}).to_list(100)
    
    items_response = [CarrinhoItemResponse(**serialize_doc(item)) for item in items]
    total = sum(item.subtotal for item in items_response)
    total_items = sum(item.quantidade for item in items_response)
    
    return CarrinhoResponse(items=items_response, total=total, total_items=total_items)


@api_router.patch("/carrinho/{item_id}", response_model=CarrinhoItemResponse)
async def update_carrinho_item(item_id: str, update: CarrinhoItemUpdate, current_user: dict = Depends(get_current_user)):
    """Atualizar quantidade de item no carrinho"""
    if current_user.get("user_type") != "morador":
        raise HTTPException(status_code=403, detail="Apenas moradores podem atualizar carrinho")
    
    morador_id = str(current_user["_id"])
    item = await db.carrinho.find_one({"_id": ObjectId(item_id), "morador_id": morador_id})
    
    if not item:
        raise HTTPException(status_code=404, detail="Item não encontrado no carrinho")
    
    if update.quantidade <= 0:
        raise HTTPException(status_code=400, detail="Quantidade deve ser maior que zero")
    
    nova_subtotal = update.quantidade * item["produto_preco"]
    
    await db.carrinho.update_one(
        {"_id": ObjectId(item_id)},
        {"$set": {
            "quantidade": update.quantidade,
            "subtotal": nova_subtotal,
            "updated_at": datetime.utcnow()
        }}
    )
    
    updated_item = await db.carrinho.find_one({"_id": ObjectId(item_id)})
    return CarrinhoItemResponse(**serialize_doc(updated_item))


@api_router.delete("/carrinho/{item_id}")
async def remove_from_carrinho(item_id: str, current_user: dict = Depends(get_current_user)):
    """Remover item do carrinho"""
    if current_user.get("user_type") != "morador":
        raise HTTPException(status_code=403, detail="Apenas moradores podem remover do carrinho")
    
    morador_id = str(current_user["_id"])
    result = await db.carrinho.delete_one({"_id": ObjectId(item_id), "morador_id": morador_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Item não encontrado no carrinho")
    
    return {"message": "Item removido do carrinho"}


@api_router.delete("/carrinho")
async def clear_carrinho(current_user: dict = Depends(get_current_user)):
    """Limpar todo o carrinho"""
    if current_user.get("user_type") != "morador":
        raise HTTPException(status_code=403, detail="Apenas moradores podem limpar carrinho")
    
    morador_id = str(current_user["_id"])
    await db.carrinho.delete_many({"morador_id": morador_id})
    
    return {"message": "Carrinho limpo"}


@api_router.post("/carrinho/finalizar", response_model=PedidoResponse)
async def finalizar_carrinho(observacoes: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    """Finalizar compra - criar pedido a partir do carrinho"""
    if current_user.get("user_type") != "morador":
        raise HTTPException(status_code=403, detail="Apenas moradores podem finalizar compra")
    
    morador_id = str(current_user["_id"])
    items = await db.carrinho.find({"morador_id": morador_id}).to_list(100)
    
    if not items:
        raise HTTPException(status_code=400, detail="Carrinho vazio")
    
    # Agrupar por prestador
    items_por_prestador = {}
    for item in items:
        prestador_id = item["prestador_id"]
        if prestador_id not in items_por_prestador:
            items_por_prestador[prestador_id] = []
        items_por_prestador[prestador_id].append(item)
    
    # Criar um pedido para cada prestador
    pedidos_criados = []
    
    for prestador_id, prestador_items in items_por_prestador.items():
        # Buscar prestador
        prestador = await db.users.find_one({"_id": ObjectId(prestador_id)})
        if not prestador:
            continue
        
        # Calcular total
        total = sum(item["subtotal"] for item in prestador_items)
        
        # Montar items do pedido
        items_pedido = [
            {
                "produto_id": item["produto_id"],
                "produto_nome": item["produto_nome"],
                "produto_preco": item["produto_preco"],
                "quantidade": item["quantidade"],
                "subtotal": item["subtotal"]
            }
            for item in prestador_items
        ]
        
        # Criar pedido
        pedido = {
            "morador_id": morador_id,
            "morador_nome": current_user.get("nome", ""),
            "prestador_id": prestador_id,
            "items": items_pedido,
            "total": total,
            "status": "pendente",
            "observacoes": observacoes,
            "created_at": datetime.utcnow()
        }
        
        result = await db.pedidos.insert_one(pedido)
        pedido["_id"] = result.inserted_id
        pedidos_criados.append(PedidoResponse(**serialize_doc(pedido)))
    
    # Limpar carrinho após criar pedidos
    await db.carrinho.delete_many({"morador_id": morador_id})
    
    # Retornar primeiro pedido criado (ou poderia retornar lista)
    if pedidos_criados:
        return pedidos_criados[0]
    else:
        raise HTTPException(status_code=500, detail="Erro ao criar pedidos")


# ==================== PEDIDO ROUTES ====================

@api_router.post("/pedidos", response_model=PedidoResponse)
async def create_pedido(pedido: PedidoCreate, current_user: dict = Depends(get_current_user)):
    """Morador cria pedido"""
    if current_user.get("user_type") != "morador":
        raise HTTPException(status_code=403, detail="Only moradores can create pedidos")
    
    # Validate loja exists
    loja = await db.users.find_one({"_id": ObjectId(pedido.loja_id)})
    if not loja or loja.get("user_type") != "loja":
        raise HTTPException(status_code=404, detail="Loja not found")
    
    # Calculate totals
    itens_response = []
    subtotal = 0.0
    
    for item in pedido.itens:
        produto = await db.produtos.find_one({"_id": ObjectId(item.produto_id)})
        if not produto:
            raise HTTPException(status_code=404, detail=f"Produto {item.produto_id} not found")
        
        preco_total = produto["preco"] * item.quantidade
        subtotal += preco_total
        
        itens_response.append({
            "produto_id": item.produto_id,
            "produto_nome": produto["nome"],
            "quantidade": item.quantidade,
            "preco_unitario": produto["preco"],
            "preco_total": preco_total,
            "observacao": item.observacao,
        })
    
    taxa_entrega = 5.00  # Fixed for now
    total = subtotal + taxa_entrega
    
    pedido_dict = {
        "loja_id": pedido.loja_id,
        "loja_nome": loja.get("nome"),
        "morador_id": str(current_user["_id"]),
        "morador_nome": current_user.get("nome"),
        "itens": itens_response,
        "subtotal": subtotal,
        "taxa_entrega": taxa_entrega,
        "total": total,
        "endereco_entrega": pedido.endereco_entrega or current_user.get("unidade", "Não informado"),
        "forma_pagamento": pedido.forma_pagamento,
        "status": "pendente",
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
    }
    
    result = await db.pedidos.insert_one(pedido_dict)
    pedido_dict["id"] = str(result.inserted_id)
    
    print(f"🛒 Pedido criado: {current_user.get('nome')} → {loja.get('nome')} - R$ {total:.2f}")
    
    return PedidoResponse(**pedido_dict)

@api_router.get("/pedidos", response_model=List[PedidoResponse])
async def get_pedidos(current_user: dict = Depends(get_current_user)):
    """Get pedidos (morador vê seus pedidos, prestador vê pedidos de sua loja)"""
    if current_user.get("user_type") == "morador":
        query = {"morador_id": str(current_user["_id"])}
    elif current_user.get("user_type") in ["prestador", "entretenimento"]:
        # Prestador vê pedidos da sua loja
        loja = await db.lojas.find_one({"prestador_id": str(current_user["_id"])})
        if not loja:
            return []  # Prestador sem loja = sem pedidos
        query = {"loja_id": str(loja["_id"])}
    else:
        raise HTTPException(status_code=403, detail="Unauthorized")
    
    pedidos = await db.pedidos.find(query).sort("created_at", -1).to_list(1000)
    return [PedidoResponse(**serialize_doc(p)) for p in pedidos]

@api_router.get("/pedidos/{pedido_id}", response_model=PedidoResponse)
async def get_pedido(pedido_id: str, current_user: dict = Depends(get_current_user)):
    """Get single pedido"""
    pedido = await db.pedidos.find_one({"_id": ObjectId(pedido_id)})
    if not pedido:
        raise HTTPException(status_code=404, detail="Pedido not found")
    
    # Check ownership
    if current_user.get("user_type") == "morador" and pedido["morador_id"] != str(current_user["_id"]):
        raise HTTPException(status_code=403, detail="Not your pedido")
    elif current_user.get("user_type") == "loja" and pedido["loja_id"] != str(current_user["_id"]):
        raise HTTPException(status_code=403, detail="Not your pedido")
    
    return PedidoResponse(**serialize_doc(pedido))

@api_router.patch("/pedidos/{pedido_id}/status")
async def update_pedido_status(pedido_id: str, status: str, current_user: dict = Depends(get_current_user)):
    """Update pedido status (prestador/loja)"""
    if current_user.get("user_type") not in ["prestador", "entretenimento"]:
        raise HTTPException(status_code=403, detail="Only prestadores can update status")
    
    pedido = await db.pedidos.find_one({"_id": ObjectId(pedido_id)})
    if not pedido:
        raise HTTPException(status_code=404, detail="Pedido not found")
    
    # Verificar se é a loja do prestador
    loja = await db.lojas.find_one({"prestador_id": str(current_user["_id"])})
    if not loja or pedido["loja_id"] != str(loja["_id"]):
        raise HTTPException(status_code=403, detail="Not your pedido")
    
    valid_statuses = ["pendente", "preparando", "saiu_entrega", "entregue", "cancelado"]
    if status not in valid_statuses:
        raise HTTPException(status_code=400, detail="Invalid status")
    
    await db.pedidos.update_one(
        {"_id": ObjectId(pedido_id)},
        {"$set": {"status": status, "updated_at": datetime.utcnow()}}
    )
    
    print(f"📦 Pedido {pedido_id} status: {status}")
    
    return {"message": f"Status updated to {status}"}


# ==================== PRESTADORES ROUTES ====================

@api_router.get("/prestadores", response_model=List[UserResponse])
async def get_prestadores(condominio_id: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    query = {"user_type": "prestador", "approval_status": "approved"}
    if condominio_id:
        query["condominios_ids"] = condominio_id
    
    prestadores = await db.users.find(query).to_list(1000)
    result = []
    for p in prestadores:
        p["id"] = str(p["_id"])
        del p["_id"]
        p.pop("password", None)
        result.append(UserResponse(**p))
    return result

@api_router.get("/prestadores/marketplace")
async def get_prestadores_marketplace(
    tipo: Optional[str] = None,  # "produto" ou "servico"
    categoria_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """
    Endpoint para marketplace do morador - retorna prestadores com ofertas ativas
    Filtros: tipo (produto/servico) e categoria
    """
    # Buscar prestadores aprovados com disponibilidade ativa
    query = {
        "user_type": {"$in": ["prestador", "entretenimento"]}, 
        "approval_status": "approved",
        "disponivel": True  # Apenas prestadores com toggle disponível ativo
    }
    
    prestadores = await db.users.find(query).to_list(1000)
    result = []
    
    for prestador in prestadores:
        prestador_id = str(prestador["_id"])
        
        # Buscar ofertas ativas deste prestador
        ofertas_query = {"prestador_id": prestador_id, "ativo": True}
        if tipo:
            ofertas_query["tipo"] = tipo
        if categoria_id:
            ofertas_query["categoria_id"] = categoria_id
            
        ofertas = await db.servicos.find(ofertas_query).to_list(100)
        
        # Só incluir prestador se tiver ofertas que atendem os filtros
        if not ofertas:
            continue
            
        # Buscar avaliações do prestador
        avaliacoes = await db.avaliacoes.find({"prestador_id": prestador_id}).to_list(1000)
        media_avaliacoes = 0
        total_avaliacoes = len(avaliacoes)
        if total_avaliacoes > 0:
            media_avaliacoes = sum([a["nota"] for a in avaliacoes]) / total_avaliacoes
        
        # Verificar se é morador (tem condominio_id)
        is_morador = bool(prestador.get("condominio_id"))
        
        # Montar resposta
        prestador_data = {
            "id": prestador_id,
            "nome": prestador.get("nome", ""),
            "nome_negocio": prestador.get("nome_negocio", prestador.get("nome", "")),
            "foto_capa": prestador.get("foto_capa"),
            "foto_perfil": prestador.get("foto_perfil"),
            "descricao_negocio": prestador.get("descricao_negocio"),
            "category_ids": prestador.get("category_ids", []),
            "no_condominio": prestador.get("no_condominio", False),
            "is_morador": is_morador,
            "media_avaliacoes": round(media_avaliacoes, 1),
            "total_avaliacoes": total_avaliacoes,
            "ofertas": []
        }
        
        # Adicionar ofertas
        for oferta in ofertas:
            prestador_data["ofertas"].append({
                "id": str(oferta["_id"]),
                "titulo": oferta["titulo"],
                "tipo": oferta["tipo"],
                "categoria_id": oferta.get("categoria_id"),
                "preco": oferta.get("preco"),
                "foto": oferta.get("foto")
            })
        
        result.append(prestador_data)
    
    return result

@api_router.get("/prestadores/pending", response_model=List[UserResponse])
async def get_pending_prestadores(current_user: dict = Depends(get_current_user)):
    # Only admin can see pending prestadores
    if current_user.get("user_type") != "admin":
        raise HTTPException(status_code=403, detail="Only admins can view pending prestadores")
    
    query = {"user_type": {"$in": ["prestador", "entretenimento"]}, "approval_status": "pending"}
    prestadores = await db.users.find(query).to_list(1000)
    result = []
    for p in prestadores:
        p["id"] = str(p["_id"])
        del p["_id"]
        p.pop("password", None)
        
        # Garantir campos opcionais com valores padrão e tipos corretos
        if "documentos" not in p or not isinstance(p.get("documentos"), list):
            p["documentos"] = []
        if "category_ids" not in p or not isinstance(p.get("category_ids"), list):
            p["category_ids"] = []
        if "especialidades" not in p or not isinstance(p.get("especialidades"), list):
            p["especialidades"] = []
        if "approval_status" not in p:
            p["approval_status"] = "pending"
        result.append(UserResponse(**p))
    return result

@api_router.get("/prestadores/{prestador_id}/perfil-publico")
async def get_perfil_publico_prestador(prestador_id: str, current_user: dict = Depends(get_current_user)):
    """Retorna perfil público completo de um prestador para visualização"""
    try:
        # Buscar prestador
        prestador = await db.users.find_one({"_id": ObjectId(prestador_id)})
        if not prestador:
            raise HTTPException(status_code=404, detail="Prestador não encontrado")
        
        # Buscar ofertas ativas
        ofertas = await db.servicos.find({"prestador_id": prestador_id, "ativo": True}).to_list(100)
        
        # Buscar posts
        posts = await db.posts.find({"prestador_id": prestador_id}).to_list(100)
        
        # Buscar galeria
        galeria = await db.galeria.find({"prestador_id": prestador_id}).to_list(100)
        
        # Buscar avaliações
        avaliacoes = await db.avaliacoes.find({"prestador_id": prestador_id}).to_list(1000)
        media_avaliacoes = 0
        if avaliacoes:
            media_avaliacoes = sum([a["nota"] for a in avaliacoes]) / len(avaliacoes)
        
        # Montar resposta
        result = {
            "id": prestador_id,
            "nome": prestador.get("nome", ""),
            "nome_negocio": prestador.get("nome_negocio", prestador.get("nome", "")),
            "descricao_negocio": prestador.get("descricao_negocio"),
            "telefone": prestador.get("telefone"),
            "email": prestador.get("email"),
            "rede_social": prestador.get("rede_social"),
            "foto_perfil": prestador.get("foto_perfil"),
            "foto_capa": prestador.get("foto_capa"),
            "category_ids": prestador.get("category_ids", []),
            "no_condominio": prestador.get("no_condominio", False),
            "is_morador": bool(prestador.get("condominio_id")),
            "media_avaliacoes": round(media_avaliacoes, 1),
            "total_avaliacoes": len(avaliacoes),
            "ofertas": [
                {
                    "id": str(o["_id"]),
                    "titulo": o["titulo"],
                    "descricao": o.get("descricao"),
                    "preco": o.get("preco"),
                    "tempo_estimado": o.get("tempo_estimado"),
                    "tipo": o["tipo"],
                    "foto": o.get("foto"),
                    "categoria_id": o.get("categoria_id")
                }
                for o in ofertas
            ],
            "posts": [
                {
                    "id": str(p["_id"]),
                    "texto": p.get("texto"),
                    "imagem": p.get("imagem"),
                    "created_at": p.get("created_at")
                }
                for p in posts
            ],
            "galeria": [
                {
                    "id": str(g["_id"]),
                    "imagem": g.get("imagem"),
                    "legenda": g.get("legenda")
                }
                for g in galeria
            ],
            "avaliacoes": [
                {
                    "id": str(a["_id"]),
                    "morador_nome": a.get("morador_nome", "Anônimo"),
                    "nota": a["nota"],
                    "comentario": a.get("comentario"),
                    "created_at": a.get("created_at")
                }
                for a in avaliacoes
            ]
        }
        
        return result
    except Exception as e:
        logging.error(f"Erro ao buscar perfil público: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Erro ao buscar perfil: {str(e)}")

@api_router.patch("/prestadores/toggle-disponibilidade")
async def toggle_disponibilidade(current_user: dict = Depends(get_current_user)):
    # Only prestador can toggle their availability
    if current_user.get("user_type") not in ["prestador", "entretenimento"]:
        raise HTTPException(status_code=403, detail="Only prestadores can toggle availability")
    
    current_status = current_user.get("disponivel", False)
    new_status = not current_status
    
    await db.users.update_one(
        {"_id": ObjectId(current_user["_id"])},
        {"$set": {"disponivel": new_status}}
    )
    
    return {"disponivel": new_status, "message": f"Disponibilidade {'ativada' if new_status else 'desativada'}"}


@api_router.patch("/prestadores/toggle-no-condominio")
async def toggle_no_condominio(current_user: dict = Depends(get_current_user)):
    """Toggle status 'no condomínio' do prestador"""
    if current_user.get("user_type") not in ["prestador", "entretenimento"]:
        raise HTTPException(status_code=403, detail="Apenas prestadores podem usar este recurso")
    
    current_status = current_user.get("no_condominio", False)
    new_status = not current_status
    
    await db.users.update_one(
        {"_id": ObjectId(current_user["_id"])},
        {"$set": {"no_condominio": new_status}}
    )
    
    return {"no_condominio": new_status, "message": f"Status {'no condomínio' if new_status else 'fora do condomínio'}"}


@api_router.patch("/prestadores/perfil")
async def update_perfil_prestador(perfil: PerfilPrestadorUpdate, current_user: dict = Depends(get_current_user)):
    """Atualizar perfil expandido do prestador"""
    if current_user.get("user_type") not in ["prestador", "entretenimento"]:
        raise HTTPException(status_code=403, detail="Apenas prestadores podem atualizar perfil")
    
    # Atualizar apenas os campos fornecidos
    update_data = {k: v for k, v in perfil.dict(exclude_unset=True).items()}
    
    if update_data:
        await db.users.update_one(
            {"_id": ObjectId(current_user["_id"])},
            {"$set": update_data}
        )
    
    # Retornar usuário atualizado
    updated_user = await db.users.find_one({"_id": ObjectId(current_user["_id"])})
    
    # Corrigir campo documentos se for objeto vazio
    if "documentos" in updated_user and not isinstance(updated_user.get("documentos"), list):
        updated_user["documentos"] = []
    
    return UserResponse(**serialize_doc(updated_user))


@api_router.get("/prestadores/progresso-cadastro")
async def get_progresso_cadastro(current_user: dict = Depends(get_current_user)):
    """Calcular progresso do cadastro do prestador"""
    if current_user.get("user_type") not in ["prestador", "entretenimento"]:
        raise HTTPException(status_code=403, detail="Apenas prestadores podem acessar")
    
    campos_status = {}
    faltando = []
    
    # Campos obrigatórios básicos
    if current_user.get("nome"):
        campos_status["nome"] = True
    else:
        campos_status["nome"] = False
        faltando.append("Nome completo")
        
    if current_user.get("email"):
        campos_status["email"] = True
    else:
        campos_status["email"] = False
        faltando.append("Email")
        
    if current_user.get("telefone"):
        campos_status["telefone"] = True
    else:
        campos_status["telefone"] = False
        faltando.append("Telefone")
        
    if current_user.get("cnpj") or current_user.get("cpf"):
        campos_status["documento"] = True
    else:
        campos_status["documento"] = False
        faltando.append("CPF ou CNPJ")
    
    # Campos do perfil expandido
    if current_user.get("nome_negocio"):
        campos_status["nome_negocio"] = True
    else:
        campos_status["nome_negocio"] = False
        faltando.append("Nome do negócio")
        
    if current_user.get("category_ids") and len(current_user.get("category_ids", [])) > 0:
        campos_status["categorias"] = True
    else:
        campos_status["categorias"] = False
        faltando.append("Categoria de serviço")
        
    if current_user.get("data_nascimento"):
        campos_status["data_nascimento"] = True
    else:
        campos_status["data_nascimento"] = False
        faltando.append("Data de nascimento")
        
    if current_user.get("rede_social"):
        campos_status["rede_social"] = True
    else:
        campos_status["rede_social"] = False
        faltando.append("Rede social (Instagram/Facebook)")
        
    if current_user.get("descricao_negocio"):
        campos_status["descricao_negocio"] = True
    else:
        campos_status["descricao_negocio"] = False
        faltando.append("Descrição do negócio")
    
    # Verificar galeria (conta apenas da collection galeria agora)
    galeria_count = await db.galeria.count_documents({"prestador_id": str(current_user["_id"])})
    if galeria_count > 0:
        campos_status["galeria"] = True
    else:
        campos_status["galeria"] = False
        faltando.append("Pelo menos 1 foto na galeria")
    
    # Verificar se tem pelo menos 1 oferta
    ofertas_count = await db.servicos.count_documents({"prestador_id": str(current_user["_id"])})
    if ofertas_count > 0:
        campos_status["ofertas"] = True
    else:
        campos_status["ofertas"] = False
        faltando.append("Pelo menos 1 oferta/serviço")
    
    # Verificar se tem pelo menos 1 post
    posts_count = await db.posts.count_documents({"prestador_id": str(current_user["_id"])})
    if posts_count > 0:
        campos_status["posts"] = True
    else:
        campos_status["posts"] = False
        faltando.append("Pelo menos 1 post")
    
    total_campos = len(campos_status)
    preenchidos = sum(1 for v in campos_status.values() if v)
    porcentagem = int((preenchidos / total_campos) * 100)
    
    return {
        "total": total_campos,
        "preenchidos": preenchidos,
        "porcentagem": porcentagem,
        "completo": porcentagem >= 100,
        "campos": campos_status,
        "faltando": faltando
    }

@api_router.put("/prestadores/availability", response_model=dict)
async def update_prestador_availability(disponivel: bool, current_user: dict = Depends(get_current_user)):
    """Prestador atualiza disponibilidade"""
    if current_user.get("user_type") not in ["prestador", "entretenimento"]:
        raise HTTPException(status_code=403, detail="Only prestadores can update availability")
    
    await db.users.update_one(
        {"_id": current_user["_id"]},
        {"$set": {"disponivel": disponivel}}
    )
    
    print(f"✅ Prestador {current_user.get('nome')} availability: {disponivel}")
    return {"success": True, "disponivel": disponivel}


@api_router.put("/morador/activate-prestador")
async def activate_prestador_mode(
    activate: bool,
    category_ids: List[str],
    subcategoria_ids: List[str],
    cnpj: Optional[str] = None,
    whatsapp: Optional[str] = None,
    documentos: Optional[List[str]] = [],
    current_user: dict = Depends(get_current_user)
):
    """Morador ativa modo prestador (dual role)"""
    if current_user.get("user_type") != "morador":
        raise HTTPException(status_code=403, detail="Only moradores can activate prestador mode")
    
    update_data = {"is_prestador": activate}
    
    if activate:
        # Ativando modo prestador - precisa de informações
        if not category_ids or len(category_ids) == 0:
            raise HTTPException(status_code=400, detail="Selecione pelo menos uma categoria")
        
        update_data.update({
            "category_ids": category_ids,
            "subcategoria_ids": subcategoria_ids,
            "cnpj": cnpj,
            "whatsapp": whatsapp or current_user.get("telefone"),
            "documentos": documentos,
            "disponivel": True,
            "plano": "basico",
            "approval_status": "pending",  # Precisa aprovação do admin
        })
    
    await db.users.update_one(
        {"_id": current_user["_id"]},
        {"$set": update_data}
    )
    
    print(f"✅ Morador {current_user.get('nome')} {'ativou' if activate else 'desativou'} modo prestador")
    return {"success": True, "is_prestador": activate}


@api_router.post("/prestadores/{prestador_id}/approve")
async def approve_prestador(prestador_id: str, current_user: dict = Depends(get_current_user)):
    # Only admin can approve prestadores
    if current_user.get("user_type") != "admin":
        raise HTTPException(status_code=403, detail="Only admins can approve prestadores")
    
    prestador = await db.users.find_one({
        "_id": ObjectId(prestador_id), 
        "user_type": {"$in": ["prestador", "entretenimento"]}
    })
    if not prestador:
        raise HTTPException(status_code=404, detail="Prestador not found")
    
    await db.users.update_one(
        {"_id": ObjectId(prestador_id)},
        {"$set": {"approval_status": "approved", "rejection_reason": None}}
    )
    
    return {"message": "Prestador approved successfully"}

class RejectReason(BaseModel):
    reason: str

@api_router.post("/prestadores/{prestador_id}/reject")
async def reject_prestador(prestador_id: str, reject_data: RejectReason, current_user: dict = Depends(get_current_user)):
    # Only admin can reject prestadores
    if current_user.get("user_type") != "admin":
        raise HTTPException(status_code=403, detail="Only admins can reject prestadores")
    
    prestador = await db.users.find_one({
        "_id": ObjectId(prestador_id), 
        "user_type": {"$in": ["prestador", "entretenimento"]}
    })
    if not prestador:
        raise HTTPException(status_code=404, detail="Prestador not found")
    
    await db.users.update_one(
        {"_id": ObjectId(prestador_id)},
        {"$set": {"approval_status": "rejected", "rejection_reason": reject_data.reason}}
    )
    
    return {"message": "Prestador rejected"}

# ==================== ADMIN DASHBOARD ROUTES ====================

@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    # Only admin can see dashboard
    if current_user.get("user_type") != "admin":
        raise HTTPException(status_code=403, detail="Only admins can view dashboard")
    
    total_condominios = await db.condominios.count_documents({})
    total_moradores = await db.users.count_documents({"user_type": "morador"})
    total_prestadores = await db.users.count_documents({"user_type": "prestador", "approval_status": "approved"})
    pending_prestadores = await db.users.count_documents({"user_type": "prestador", "approval_status": "pending"})
    total_service_requests = await db.service_requests.count_documents({})
    pending_requests = await db.service_requests.count_documents({"status": "pending"})
    completed_requests = await db.service_requests.count_documents({"status": "completed"})
    
    return {
        "total_condominios": total_condominios,
        "total_moradores": total_moradores,
        "total_prestadores": total_prestadores,
        "pending_prestadores": pending_prestadores,
        "total_service_requests": total_service_requests,
        "pending_requests": pending_requests,
        "completed_requests": completed_requests,
    }

@api_router.get("/users/all", response_model=List[UserResponse])
async def get_all_users(current_user: dict = Depends(get_current_user)):
    # Only admin can see all users
    if current_user.get("user_type") != "admin":
        raise HTTPException(status_code=403, detail="Only admins can view all users")
    
    users = await db.users.find({}).to_list(1000)
    result = []
    for u in users:
        u["id"] = str(u["_id"])
        del u["_id"]
        u.pop("password", None)
        result.append(UserResponse(**u))
    return result

# ==================== CONDOMINIO SEARCH ROUTE ====================

@api_router.get("/condominios/search/{query}")
async def search_condominios(query: str):
    # Public route - no auth required for search
    condominios = await db.condominios.find({
        "$or": [
            {"nome": {"$regex": query, "$options": "i"}},
            {"cidade": {"$regex": query, "$options": "i"}},
            {"cep": {"$regex": query, "$options": "i"}}
        ]
    }).limit(10).to_list(10)
    
    return [CondominioResponse(**serialize_doc(c)) for c in condominios]

# ==================== CHAT ROUTES ====================

@api_router.post("/marketplace/chat", response_model=ChatMessageResponse)
async def send_chat_message(message_data: ChatMessageCreate, current_user: dict = Depends(get_current_user)):
    # Only moradores can chat
    if current_user.get("user_type") != "morador":
        raise HTTPException(status_code=403, detail="Only moradores can send messages")
    
    # Check if item exists
    item = await db.marketplace.find_one({"_id": ObjectId(message_data.marketplace_item_id)})
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    message_dict = message_data.dict()
    message_dict["sender_id"] = str(current_user["_id"])
    message_dict["sender_nome"] = current_user["nome"]
    message_dict["created_at"] = datetime.utcnow()
    
    result = await db.chat_messages.insert_one(message_dict)
    message_dict["id"] = str(result.inserted_id)
    
    return ChatMessageResponse(**message_dict)

@api_router.get("/marketplace/{item_id}/chat", response_model=List[ChatMessageResponse])
async def get_chat_messages(item_id: str, current_user: dict = Depends(get_current_user)):
    # Only morador can see chat
    if current_user.get("user_type") != "morador":
        raise HTTPException(status_code=403, detail="Only moradores can view chat")
    
    # Check if user is buyer or seller
    item = await db.marketplace.find_one({"_id": ObjectId(item_id)})
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    # Get messages
    messages = await db.chat_messages.find({"marketplace_item_id": item_id}).sort("created_at", 1).to_list(1000)
    return [ChatMessageResponse(**serialize_doc(msg)) for msg in messages]

@api_router.post("/marketplace/{item_id}/proposta")
async def send_proposta(item_id: str, proposta_data: PropostaCreate, current_user: dict = Depends(get_current_user)):
    # Only morador can send proposta
    if current_user.get("user_type") != "morador":
        raise HTTPException(status_code=403, detail="Only moradores can send propostas")
    
    item = await db.marketplace.find_one({"_id": ObjectId(item_id)})
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    # Create automatic chat message with proposta
    mensagem = f"💰 Proposta de R$ {proposta_data.valor_proposto:.2f}"
    if proposta_data.mensagem:
        mensagem += f"\n\n{proposta_data.mensagem}"
    
    message_dict = {
        "marketplace_item_id": item_id,
        "sender_id": str(current_user["_id"]),
        "sender_nome": current_user["nome"],
        "mensagem": mensagem,
        "tipo": "proposta",
        "valor_proposto": proposta_data.valor_proposto,
        "created_at": datetime.utcnow()
    }
    
    await db.chat_messages.insert_one(message_dict)
    
    return {"message": "Proposta enviada com sucesso"}

@api_router.post("/marketplace/{item_id}/aceitar")
async def aceitar_compra(item_id: str, current_user: dict = Depends(get_current_user)):
    # Only morador can accept
    if current_user.get("user_type") != "morador":
        raise HTTPException(status_code=403, detail="Only moradores can accept")
    
    item = await db.marketplace.find_one({"_id": ObjectId(item_id)})
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    # Mark as reservado and add comprador info
    await db.marketplace.update_one(
        {"_id": ObjectId(item_id)},
        {"$set": {
            "status": "reservado",
            "comprador_id": str(current_user["_id"]),
            "comprador_nome": current_user["nome"],
            "reservado_at": datetime.utcnow()
        }}
    )
    
    # Send automatic message
    message_dict = {
        "marketplace_item_id": item_id,
        "sender_id": str(current_user["_id"]),
        "sender_nome": current_user["nome"],
        "mensagem": "✅ Aceito! Vamos combinar os detalhes da entrega e pagamento.",
        "tipo": "aceite",
        "created_at": datetime.utcnow()
    }
    
    await db.chat_messages.insert_one(message_dict)
    
    return {"message": "Item reservado com sucesso"}

@api_router.delete("/marketplace/{item_id}")
async def delete_marketplace_item(item_id: str, current_user: dict = Depends(get_current_user)):
    # Only morador can delete
    if current_user.get("user_type") != "morador":
        raise HTTPException(status_code=403, detail="Only moradores can delete")
    
    item = await db.marketplace.find_one({"_id": ObjectId(item_id)})
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    # Only owner can delete
    if str(item["vendedor_id"]) != str(current_user["_id"]):
        raise HTTPException(status_code=403, detail="Only the owner can delete this item")
    
    # Delete the item
    await db.marketplace.delete_one({"_id": ObjectId(item_id)})
    
    # Delete all chat messages related to this item
    await db.chat_messages.delete_many({"marketplace_item_id": item_id})
    
    return {"message": "Item deletado com sucesso"}

# ==================== MARKETPLACE ROUTES ====================

@api_router.post("/marketplace", response_model=MarketplaceResponse)
async def create_marketplace_item(item_data: MarketplaceCreate, current_user: dict = Depends(get_current_user)):
    # Only moradores can create marketplace items
    if current_user.get("user_type") != "morador":
        raise HTTPException(status_code=403, detail="Only moradores can create marketplace items")
    
    item_dict = item_data.dict()
    item_dict["vendedor_id"] = str(current_user["_id"])
    item_dict["vendedor_nome"] = current_user["nome"]
    item_dict["vendedor_unidade"] = current_user.get("unidade", "")
    item_dict["condominio_id"] = current_user["condominio_id"]
    item_dict["status"] = "disponivel"
    item_dict["created_at"] = datetime.utcnow()
    
    result = await db.marketplace.insert_one(item_dict)
    item_dict["id"] = str(result.inserted_id)
    
    return MarketplaceResponse(**item_dict)

@api_router.get("/marketplace", response_model=List[MarketplaceResponse])
async def get_marketplace_items(current_user: dict = Depends(get_current_user)):
    # Morador sees only items from their condominio
    if current_user.get("user_type") == "morador":
        condominio_id = current_user.get("condominio_id")
        query = {"condominio_id": condominio_id, "status": "disponivel"}
    else:
        # Admin sees all
        query = {"status": "disponivel"}
    
    items = await db.marketplace.find(query).sort("created_at", -1).to_list(1000)
    return [MarketplaceResponse(**serialize_doc(item)) for item in items]

@api_router.get("/marketplace/{item_id}", response_model=MarketplaceResponse)
async def get_marketplace_item(item_id: str, current_user: dict = Depends(get_current_user)):
    item = await db.marketplace.find_one({"_id": ObjectId(item_id)})
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return MarketplaceResponse(**serialize_doc(item))

@api_router.patch("/marketplace/{item_id}/status")
async def update_marketplace_status(item_id: str, status: str, current_user: dict = Depends(get_current_user)):
    item = await db.marketplace.find_one({"_id": ObjectId(item_id)})
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    # Only owner can update status
    if item["vendedor_id"] != str(current_user["_id"]):
        raise HTTPException(status_code=403, detail="Only owner can update item status")
    
    await db.marketplace.update_one(
        {"_id": ObjectId(item_id)},
        {"$set": {"status": status}}
    )
    
    return {"message": "Status updated successfully"}

@api_router.get("/marketplace/my-items/list", response_model=List[MarketplaceResponse])
async def get_my_marketplace_items(current_user: dict = Depends(get_current_user)):
    # Get all items from current user
    items = await db.marketplace.find({"vendedor_id": str(current_user["_id"])}).sort("created_at", -1).to_list(1000)
    return [MarketplaceResponse(**serialize_doc(item)) for item in items]


# ==================== SERVIÇOS DO PRESTADOR ====================

@api_router.post("/servicos", response_model=OfertaResponse)
async def create_servico(servico: OfertaCreate, current_user: dict = Depends(get_current_user)):
    """Criar uma nova oferta - serviço ou produto (apenas prestadores)"""
    if current_user.get("user_type") not in ["prestador", "entretenimento"]:
        raise HTTPException(status_code=403, detail="Apenas prestadores podem criar ofertas")
    
    # Validações
    if servico.tipo not in ["servico", "produto"]:
        raise HTTPException(status_code=400, detail="Tipo deve ser 'servico' ou 'produto'")
    
    if servico.tipo == "produto" and not servico.preco:
        raise HTTPException(status_code=400, detail="Produto deve ter preço")
    
    oferta_data = servico.dict()
    oferta_data["prestador_id"] = str(current_user["_id"])
    oferta_data["created_at"] = datetime.now()
    oferta_data["updated_at"] = None
    
    # Se for serviço, disponivel_pedido sempre False
    if oferta_data["tipo"] == "servico":
        oferta_data["disponivel_pedido"] = False
    
    result = await db.servicos.insert_one(oferta_data)
    oferta_data["_id"] = result.inserted_id
    
    return OfertaResponse(**serialize_doc(oferta_data))


@api_router.get("/servicos", response_model=List[OfertaResponse])
async def get_servicos(current_user: dict = Depends(get_current_user)):
    """Listar todas as ofertas do prestador logado (serviços + produtos)"""
    if current_user.get("user_type") not in ["prestador", "entretenimento"]:
        raise HTTPException(status_code=403, detail="Apenas prestadores podem acessar ofertas")
    
    ofertas = await db.servicos.find({"prestador_id": str(current_user["_id"])}).sort("created_at", -1).to_list(1000)
    
    # Garantir campos padrão para ofertas antigas
    for oferta in ofertas:
        if "tipo" not in oferta:
            oferta["tipo"] = "servico"  # Default para ofertas antigas
        if "disponivel_pedido" not in oferta:
            oferta["disponivel_pedido"] = False
    
    return [OfertaResponse(**serialize_doc(oferta)) for oferta in ofertas]


@api_router.get("/servicos/{servico_id}", response_model=ServicoResponse)
async def get_servico(servico_id: str, current_user: dict = Depends(get_current_user)):
    """Obter um serviço específico"""
    servico = await db.servicos.find_one({"_id": ObjectId(servico_id)})
    if not servico:
        raise HTTPException(status_code=404, detail="Serviço não encontrado")
    
    # Verificar se o serviço pertence ao prestador
    if servico.get("prestador_id") != str(current_user["_id"]):
        raise HTTPException(status_code=403, detail="Você não tem permissão para acessar este serviço")
    
    return ServicoResponse(**serialize_doc(servico))


@api_router.patch("/servicos/{servico_id}", response_model=ServicoResponse)
async def update_servico(servico_id: str, servico_update: ServicoUpdate, current_user: dict = Depends(get_current_user)):
    """Atualizar um serviço"""
    servico = await db.servicos.find_one({"_id": ObjectId(servico_id)})
    if not servico:
        raise HTTPException(status_code=404, detail="Serviço não encontrado")
    
    # Verificar se o serviço pertence ao prestador
    if servico.get("prestador_id") != str(current_user["_id"]):
        raise HTTPException(status_code=403, detail="Você não tem permissão para editar este serviço")
    
    # Atualizar apenas os campos fornecidos
    update_data = {k: v for k, v in servico_update.dict(exclude_unset=True).items()}
    if update_data:
        update_data["updated_at"] = datetime.now()
        await db.servicos.update_one({"_id": ObjectId(servico_id)}, {"$set": update_data})
    
    updated_servico = await db.servicos.find_one({"_id": ObjectId(servico_id)})
    return ServicoResponse(**serialize_doc(updated_servico))


@api_router.delete("/servicos/{servico_id}")
async def delete_servico(servico_id: str, current_user: dict = Depends(get_current_user)):
    """Deletar um serviço"""
    servico = await db.servicos.find_one({"_id": ObjectId(servico_id)})
    if not servico:
        raise HTTPException(status_code=404, detail="Serviço não encontrado")
    
    # Verificar se o serviço pertence ao prestador
    if servico.get("prestador_id") != str(current_user["_id"]):
        raise HTTPException(status_code=403, detail="Você não tem permissão para deletar este serviço")
    
    await db.servicos.delete_one({"_id": ObjectId(servico_id)})
    return {"message": "Serviço deletado com sucesso"}


@api_router.patch("/servicos/{servico_id}/toggle-ativo", response_model=ServicoResponse)
async def toggle_servico_ativo(servico_id: str, current_user: dict = Depends(get_current_user)):
    """Ativar/desativar um serviço"""
    servico = await db.servicos.find_one({"_id": ObjectId(servico_id)})
    if not servico:
        raise HTTPException(status_code=404, detail="Serviço não encontrado")
    
    # Verificar se o serviço pertence ao prestador
    if servico.get("prestador_id") != str(current_user["_id"]):
        raise HTTPException(status_code=403, detail="Você não tem permissão para modificar este serviço")
    
    new_status = not servico.get("ativo", True)
    await db.servicos.update_one(
        {"_id": ObjectId(servico_id)},
        {"$set": {"ativo": new_status, "updated_at": datetime.now()}}
    )
    
    updated_servico = await db.servicos.find_one({"_id": ObjectId(servico_id)})
    return ServicoResponse(**serialize_doc(updated_servico))


# ==================== AGENDA DO PRESTADOR ====================

@api_router.post("/agenda/config", response_model=AgendaConfigResponse)
async def create_or_update_agenda(config: AgendaConfigCreate, current_user: dict = Depends(get_current_user)):
    """Criar ou atualizar configuração de agenda do prestador"""
    if current_user.get("user_type") not in ["prestador", "entretenimento"]:
        raise HTTPException(status_code=403, detail="Apenas prestadores podem configurar agenda")
    
    # Verificar se já existe configuração
    existing = await db.agenda_config.find_one({"prestador_id": str(current_user["_id"])})
    
    if existing:
        # Atualizar
        await db.agenda_config.update_one(
            {"_id": existing["_id"]},
            {"$set": {
                "horarios": [h.dict() for h in config.horarios],
                "updated_at": datetime.now()
            }}
        )
        updated = await db.agenda_config.find_one({"_id": existing["_id"]})
        return AgendaConfigResponse(**serialize_doc(updated))
    else:
        # Criar
        agenda_data = {
            "prestador_id": str(current_user["_id"]),
            "horarios": [h.dict() for h in config.horarios],
            "created_at": datetime.now(),
            "updated_at": None
        }
        result = await db.agenda_config.insert_one(agenda_data)
        agenda_data["_id"] = result.inserted_id
        return AgendaConfigResponse(**serialize_doc(agenda_data))


@api_router.get("/agenda/config", response_model=AgendaConfigResponse)
async def get_agenda_config(current_user: dict = Depends(get_current_user)):
    """Obter configuração de agenda do prestador"""
    if current_user.get("user_type") not in ["prestador", "entretenimento"]:
        raise HTTPException(status_code=403, detail="Apenas prestadores podem acessar agenda")
    
    config = await db.agenda_config.find_one({"prestador_id": str(current_user["_id"])})
    if not config:
        raise HTTPException(status_code=404, detail="Configuração de agenda não encontrada")
    
    return AgendaConfigResponse(**serialize_doc(config))


# ==================== AGENDAMENTOS ====================

@api_router.post("/agendamentos", response_model=AgendamentoResponse)
async def create_agendamento(agendamento: AgendamentoCreate, current_user: dict = Depends(get_current_user)):
    """Criar um novo agendamento (morador agenda com prestador)"""
    if current_user.get("user_type") != "morador":
        raise HTTPException(status_code=403, detail="Apenas moradores podem criar agendamentos")
    
    # Buscar prestador
    prestador = await db.users.find_one({"_id": ObjectId(agendamento.prestador_id)})
    if not prestador:
        raise HTTPException(status_code=404, detail="Prestador não encontrado")
    
    # Buscar serviço
    servico = await db.servicos.find_one({"_id": ObjectId(agendamento.servico_id)})
    if not servico:
        raise HTTPException(status_code=404, detail="Serviço não encontrado")
    
    agendamento_data = agendamento.dict()
    agendamento_data["morador_id"] = str(current_user["_id"])
    agendamento_data["morador_nome"] = current_user.get("nome", "Morador")
    agendamento_data["prestador_nome"] = prestador.get("nome", "Prestador")
    agendamento_data["servico_titulo"] = servico.get("titulo", "Serviço")
    agendamento_data["status"] = "pendente"
    agendamento_data["created_at"] = datetime.now()
    agendamento_data["updated_at"] = None
    
    result = await db.agendamentos.insert_one(agendamento_data)
    agendamento_data["_id"] = result.inserted_id
    
    return AgendamentoResponse(**serialize_doc(agendamento_data))


@api_router.get("/agendamentos/prestador", response_model=List[AgendamentoResponse])
async def get_agendamentos_prestador(
    status: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Listar agendamentos do prestador"""
    if current_user.get("user_type") not in ["prestador", "entretenimento"]:
        raise HTTPException(status_code=403, detail="Apenas prestadores podem acessar agendamentos")
    
    query = {"prestador_id": str(current_user["_id"])}
    if status:
        query["status"] = status
    
    agendamentos = await db.agendamentos.find(query).sort("data", 1).to_list(1000)
    return [AgendamentoResponse(**serialize_doc(a)) for a in agendamentos]


@api_router.get("/agendamentos/morador", response_model=List[AgendamentoResponse])
async def get_agendamentos_morador(current_user: dict = Depends(get_current_user)):
    """Listar agendamentos do morador"""
    if current_user.get("user_type") != "morador":
        raise HTTPException(status_code=403, detail="Apenas moradores podem acessar seus agendamentos")
    
    agendamentos = await db.agendamentos.find({"morador_id": str(current_user["_id"])}).sort("data", 1).to_list(1000)
    return [AgendamentoResponse(**serialize_doc(a)) for a in agendamentos]


@api_router.patch("/agendamentos/{agendamento_id}", response_model=AgendamentoResponse)
async def update_agendamento(
    agendamento_id: str,
    update: AgendamentoUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Atualizar status ou observações de um agendamento"""
    agendamento = await db.agendamentos.find_one({"_id": ObjectId(agendamento_id)})
    if not agendamento:
        raise HTTPException(status_code=404, detail="Agendamento não encontrado")
    
    # Verificar permissão
    is_prestador = agendamento.get("prestador_id") == str(current_user["_id"])
    is_morador = agendamento.get("morador_id") == str(current_user["_id"])
    
    if not (is_prestador or is_morador):
        raise HTTPException(status_code=403, detail="Você não tem permissão para modificar este agendamento")
    
    update_data = {k: v for k, v in update.dict(exclude_unset=True).items()}
    if update_data:
        update_data["updated_at"] = datetime.now()
        await db.agendamentos.update_one({"_id": ObjectId(agendamento_id)}, {"$set": update_data})
    
    updated = await db.agendamentos.find_one({"_id": ObjectId(agendamento_id)})
    return AgendamentoResponse(**serialize_doc(updated))


# ==================== POSTS (NOVIDADES) ====================

@api_router.post("/posts", response_model=PostResponse)
async def create_post(post: PostCreate, current_user: dict = Depends(get_current_user)):
    """Criar um novo post/novidade (apenas prestadores)"""
    if current_user.get("user_type") not in ["prestador", "entretenimento"]:
        raise HTTPException(status_code=403, detail="Apenas prestadores podem criar posts")
    
    post_data = post.dict()
    post_data["prestador_id"] = str(current_user["_id"])
    post_data["created_at"] = datetime.now()
    post_data["updated_at"] = None
    
    result = await db.posts.insert_one(post_data)
    post_data["_id"] = result.inserted_id
    
    return PostResponse(**serialize_doc(post_data))


@api_router.get("/posts", response_model=List[PostResponse])
async def get_posts(current_user: dict = Depends(get_current_user)):
    """Listar todos os posts do prestador logado"""
    if current_user.get("user_type") not in ["prestador", "entretenimento"]:
        raise HTTPException(status_code=403, detail="Apenas prestadores podem acessar posts")
    
    posts = await db.posts.find({"prestador_id": str(current_user["_id"])}).sort("created_at", -1).to_list(1000)
    return [PostResponse(**serialize_doc(post)) for post in posts]


@api_router.get("/posts/{post_id}", response_model=PostResponse)
async def get_post(post_id: str, current_user: dict = Depends(get_current_user)):
    """Obter um post específico"""
    post = await db.posts.find_one({"_id": ObjectId(post_id)})
    if not post:
        raise HTTPException(status_code=404, detail="Post não encontrado")
    
    # Verificar se o post pertence ao prestador
    if post.get("prestador_id") != str(current_user["_id"]):
        raise HTTPException(status_code=403, detail="Você não tem permissão para acessar este post")
    
    return PostResponse(**serialize_doc(post))


@api_router.patch("/posts/{post_id}", response_model=PostResponse)
async def update_post(post_id: str, post_update: PostUpdate, current_user: dict = Depends(get_current_user)):
    """Atualizar um post"""
    post = await db.posts.find_one({"_id": ObjectId(post_id)})
    if not post:
        raise HTTPException(status_code=404, detail="Post não encontrado")
    
    # Verificar se o post pertence ao prestador
    if post.get("prestador_id") != str(current_user["_id"]):
        raise HTTPException(status_code=403, detail="Você não tem permissão para editar este post")
    
    update_data = {k: v for k, v in post_update.dict(exclude_unset=True).items()}
    if update_data:
        update_data["updated_at"] = datetime.now()
        await db.posts.update_one({"_id": ObjectId(post_id)}, {"$set": update_data})
    
    updated_post = await db.posts.find_one({"_id": ObjectId(post_id)})
    return PostResponse(**serialize_doc(updated_post))


@api_router.delete("/posts/{post_id}")
async def delete_post(post_id: str, current_user: dict = Depends(get_current_user)):
    """Deletar um post"""
    post = await db.posts.find_one({"_id": ObjectId(post_id)})
    if not post:
        raise HTTPException(status_code=404, detail="Post não encontrado")
    
    # Verificar se o post pertence ao prestador
    if post.get("prestador_id") != str(current_user["_id"]):
        raise HTTPException(status_code=403, detail="Você não tem permissão para deletar este post")
    
    await db.posts.delete_one({"_id": ObjectId(post_id)})
    return {"message": "Post deletado com sucesso"}


# ==================== GALERIA ====================

@api_router.post("/galeria", response_model=GaleriaFotoResponse)
async def create_galeria_foto(foto: GaleriaFotoCreate, current_user: dict = Depends(get_current_user)):
    """Adicionar uma nova foto à galeria (apenas prestadores)"""
    if current_user.get("user_type") not in ["prestador", "entretenimento"]:
        raise HTTPException(status_code=403, detail="Apenas prestadores podem adicionar fotos à galeria")
    
    foto_data = foto.dict()
    foto_data["prestador_id"] = str(current_user["_id"])
    foto_data["created_at"] = datetime.now()
    
    result = await db.galeria.insert_one(foto_data)
    foto_data["_id"] = result.inserted_id
    
    return GaleriaFotoResponse(**serialize_doc(foto_data))


@api_router.get("/galeria", response_model=List[GaleriaFotoResponse])
async def get_galeria(current_user: dict = Depends(get_current_user)):
    """Listar todas as fotos da galeria do prestador logado"""
    if current_user.get("user_type") not in ["prestador", "entretenimento"]:
        raise HTTPException(status_code=403, detail="Apenas prestadores podem acessar a galeria")
    
    fotos = await db.galeria.find({"prestador_id": str(current_user["_id"])}).sort("created_at", -1).to_list(1000)
    return [GaleriaFotoResponse(**serialize_doc(foto)) for foto in fotos]


@api_router.get("/galeria/{foto_id}", response_model=GaleriaFotoResponse)
async def get_galeria_foto(foto_id: str, current_user: dict = Depends(get_current_user)):
    """Obter uma foto específica da galeria"""
    foto = await db.galeria.find_one({"_id": ObjectId(foto_id)})
    if not foto:
        raise HTTPException(status_code=404, detail="Foto não encontrada")
    
    # Verificar se a foto pertence ao prestador
    if foto.get("prestador_id") != str(current_user["_id"]):
        raise HTTPException(status_code=403, detail="Você não tem permissão para acessar esta foto")
    
    return GaleriaFotoResponse(**serialize_doc(foto))


@api_router.delete("/galeria/{foto_id}")
async def delete_galeria_foto(foto_id: str, current_user: dict = Depends(get_current_user)):
    """Deletar uma foto da galeria"""
    foto = await db.galeria.find_one({"_id": ObjectId(foto_id)})
    if not foto:
        raise HTTPException(status_code=404, detail="Foto não encontrada")
    
    # Verificar se a foto pertence ao prestador
    if foto.get("prestador_id") != str(current_user["_id"]):
        raise HTTPException(status_code=403, detail="Você não tem permissão para deletar esta foto")
    
    await db.galeria.delete_one({"_id": ObjectId(foto_id)})
    return {"message": "Foto deletada com sucesso"}


# ==================== DISPONIBILIDADES ====================

@api_router.post("/disponibilidades", response_model=DisponibilidadeResponse)
async def create_disponibilidade(disp: DisponibilidadeCreate, current_user: dict = Depends(get_current_user)):
    """Criar nova disponibilidade de horários (apenas prestadores)"""
    if current_user.get("user_type") not in ["prestador", "entretenimento"]:
        raise HTTPException(status_code=403, detail="Apenas prestadores podem criar disponibilidades")
    
    # Verificar se já existe disponibilidade para essa data
    existing = await db.disponibilidades.find_one({
        "prestador_id": str(current_user["_id"]),
        "data": disp.data
    })
    
    if existing:
        # Atualizar horários existentes (merge)
        horarios_atualizados = list(set(existing.get("horarios", []) + disp.horarios))
        await db.disponibilidades.update_one(
            {"_id": existing["_id"]},
            {"$set": {"horarios": sorted(horarios_atualizados)}}
        )
        existing["horarios"] = sorted(horarios_atualizados)
        return DisponibilidadeResponse(**serialize_doc(existing))
    
    # Criar nova disponibilidade
    disp_data = disp.dict()
    disp_data["prestador_id"] = str(current_user["_id"])
    disp_data["created_at"] = datetime.now()
    disp_data["horarios"] = sorted(disp.horarios)
    
    result = await db.disponibilidades.insert_one(disp_data)
    disp_data["_id"] = result.inserted_id
    
    return DisponibilidadeResponse(**serialize_doc(disp_data))


@api_router.get("/disponibilidades/minhas", response_model=List[DisponibilidadeResponse])
async def get_minhas_disponibilidades(current_user: dict = Depends(get_current_user)):
    """Listar disponibilidades do prestador logado"""
    if current_user.get("user_type") not in ["prestador", "entretenimento"]:
        raise HTTPException(status_code=403, detail="Apenas prestadores podem acessar")
    
    disponibilidades = await db.disponibilidades.find({
        "prestador_id": str(current_user["_id"])
    }).sort("data", 1).to_list(1000)
    
    return [DisponibilidadeResponse(**serialize_doc(d)) for d in disponibilidades]


@api_router.get("/disponibilidades/prestador/{prestador_id}", response_model=List[DisponibilidadeResponse])
async def get_disponibilidades_prestador(prestador_id: str):
    """Listar disponibilidades de um prestador específico (público para moradores)"""
    # Buscar apenas datas futuras ou hoje
    hoje = datetime.now().strftime("%Y-%m-%d")
    
    disponibilidades = await db.disponibilidades.find({
        "prestador_id": prestador_id,
        "data": {"$gte": hoje}
    }).sort("data", 1).to_list(1000)
    
    return [DisponibilidadeResponse(**serialize_doc(d)) for d in disponibilidades]


@api_router.delete("/disponibilidades/{disp_id}")
async def delete_disponibilidade(disp_id: str, current_user: dict = Depends(get_current_user)):
    """Deletar uma disponibilidade"""
    disp = await db.disponibilidades.find_one({"_id": ObjectId(disp_id)})
    if not disp:
        raise HTTPException(status_code=404, detail="Disponibilidade não encontrada")
    
    # Verificar se pertence ao prestador
    if disp.get("prestador_id") != str(current_user["_id"]):
        raise HTTPException(status_code=403, detail="Você não tem permissão")
    
    await db.disponibilidades.delete_one({"_id": ObjectId(disp_id)})
    return {"message": "Disponibilidade deletada"}


@api_router.delete("/disponibilidades/data/{data}")
async def delete_disponibilidade_by_date(data: str, current_user: dict = Depends(get_current_user)):
    """Deletar disponibilidade de uma data específica"""
    result = await db.disponibilidades.delete_one({
        "prestador_id": str(current_user["_id"]),
        "data": data
    })
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Disponibilidade não encontrada")
    
    return {"message": "Disponibilidade deletada"}


# ==================== PEDIDOS / CARRINHO ====================

@api_router.patch("/prestadores/toggle-carrinho")
async def toggle_carrinho(current_user: dict = Depends(get_current_user)):
    """Toggle do carrinho de pedidos (apenas prestadores PRO)"""
    if current_user.get("user_type") not in ["prestador", "entretenimento"]:
        raise HTTPException(status_code=403, detail="Apenas prestadores")
    
    carrinho_atual = current_user.get("carrinho_ativo", False)
    novo_valor = not carrinho_atual
    
    await db.users.update_one(
        {"_id": ObjectId(current_user["_id"])},
        {"$set": {"carrinho_ativo": novo_valor}}
    )
    
    return {"carrinho_ativo": novo_valor}


@api_router.patch("/prestadores/toggle-atualizador-status")
async def toggle_atualizador_status(current_user: dict = Depends(get_current_user)):
    """Toggle do atualizador de status (apenas prestadores PRO)"""
    if current_user.get("user_type") not in ["prestador", "entretenimento"]:
        raise HTTPException(status_code=403, detail="Apenas prestadores")
    
    status_atual = current_user.get("atualizador_status_ativo", False)
    novo_valor = not status_atual
    
    await db.users.update_one(
        {"_id": ObjectId(current_user["_id"])},
        {"$set": {"atualizador_status_ativo": novo_valor}}
    )
    
    return {"atualizador_status_ativo": novo_valor}


@api_router.get("/pedidos/prestador", response_model=List[PedidoResponse])
async def get_pedidos_prestador(current_user: dict = Depends(get_current_user)):
    """Listar pedidos recebidos pelo prestador"""
    if current_user.get("user_type") not in ["prestador", "entretenimento"]:
        raise HTTPException(status_code=403, detail="Apenas prestadores")
    
    pedidos = await db.pedidos.find({
        "prestador_id": str(current_user["_id"])
    }).sort("created_at", -1).to_list(1000)
    
    return [PedidoResponse(**serialize_doc(p)) for p in pedidos]


@api_router.patch("/pedidos/{pedido_id}/status")
async def update_pedido_status(
    pedido_id: str, 
    status: str,
    current_user: dict = Depends(get_current_user)
):
    """Atualizar status do pedido (se atualizador_status_ativo estiver habilitado)"""
    if current_user.get("user_type") not in ["prestador", "entretenimento"]:
        raise HTTPException(status_code=403, detail="Apenas prestadores")
    
    # Verificar se o atualizador de status está ativo
    if not current_user.get("atualizador_status_ativo", False):
        raise HTTPException(status_code=403, detail="Atualizador de status não está ativo. Ative nas configurações.")
    
    # Validar status
    status_validos = ["pendente", "aceito", "em_preparacao", "enviado", "entregue", "cancelado"]
    if status not in status_validos:
        raise HTTPException(status_code=400, detail=f"Status inválido. Use: {', '.join(status_validos)}")
    
    pedido = await db.pedidos.find_one({"_id": ObjectId(pedido_id)})
    if not pedido:
        raise HTTPException(status_code=404, detail="Pedido não encontrado")
    
    # Verificar se o pedido pertence ao prestador
    if pedido.get("prestador_id") != str(current_user["_id"]):
        raise HTTPException(status_code=403, detail="Este pedido não pertence a você")
    
    await db.pedidos.update_one(
        {"_id": ObjectId(pedido_id)},
        {"$set": {"status": status, "updated_at": datetime.now()}}
    )
    
    return {"message": "Status atualizado", "status": status}


# Include the router in the main app


# ==================== NOT IFICACAO ROUTES ====================

@api_router.post("/notificacoes")
async def criar_notificacao(notif: NotificacaoCreate):
    """Criar notificação (uso interno)"""
    notificacao = {
        "user_id": notif.user_id,
        "tipo": notif.tipo,
        "titulo": notif.titulo,
        "mensagem": notif.mensagem,
        "link": notif.link,
        "lida": False,
        "created_at": datetime.utcnow()
    }
    
    result = await db.notificacoes.insert_one(notificacao)
    notificacao["_id"] = result.inserted_id
    
    return NotificacaoResponse(**serialize_doc(notificacao))


@api_router.get("/notificacoes", response_model=List[NotificacaoResponse])
async def get_notificacoes(current_user: dict = Depends(get_current_user)):
    """Listar notificações do usuário logado"""
    user_id = str(current_user["_id"])
    
    notificacoes = await db.notificacoes.find({
        "user_id": user_id
    }).sort("created_at", -1).to_list(100)
    
    return [NotificacaoResponse(**serialize_doc(n)) for n in notificacoes]


@api_router.get("/notificacoes/nao-lidas/count")
async def get_notificacoes_count(current_user: dict = Depends(get_current_user)):
    """Contar notificações não lidas"""
    user_id = str(current_user["_id"])
    
    count = await db.notificacoes.count_documents({
        "user_id": user_id,
        "lida": False
    })
    
    return {"count": count}


@api_router.patch("/notificacoes/{notif_id}/marcar-lida")
async def marcar_notificacao_lida(notif_id: str, current_user: dict = Depends(get_current_user)):
    """Marcar notificação como lida"""
    user_id = str(current_user["_id"])
    
    result = await db.notificacoes.update_one(
        {"_id": ObjectId(notif_id), "user_id": user_id},
        {"$set": {"lida": True}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Notificação não encontrada")
    
    return {"message": "Notificação marcada como lida"}


@api_router.patch("/notificacoes/marcar-todas-lidas")
async def marcar_todas_lidas(current_user: dict = Depends(get_current_user)):
    """Marcar todas as notificações como lidas"""
    user_id = str(current_user["_id"])
    
    result = await db.notificacoes.update_many(
        {"user_id": user_id, "lida": False},
        {"$set": {"lida": True}}
    )
    
    return {"message": f"{result.modified_count} notificações marcadas como lidas"}


@api_router.delete("/notificacoes/{notif_id}")
async def deletar_notificacao(notif_id: str, current_user: dict = Depends(get_current_user)):
    """Deletar notificação"""
    user_id = str(current_user["_id"])
    
    result = await db.notificacoes.delete_one(
        {"_id": ObjectId(notif_id), "user_id": user_id}
    )
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Notificação não encontrada")
    
    return {"message": "Notificação deletada"}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
