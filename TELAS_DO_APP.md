# 📱 Todas as Telas do App Service Condos

## 🎯 Estrutura de Navegação

### 📍 Telas Públicas (Sem autenticação)
1. **`/` (index.tsx)** - Tela inicial de redirecionamento
2. **`/welcome`** - Tela de boas-vindas com logo e botões principais
3. **`/login`** - Tela de login para todos os usuários
4. **`/register-choice`** - Escolha do tipo de cadastro (Morador, Prestador, Entretenimento)
5. **`/register-info`** - Informações básicas do cadastro (nome, email, telefone, senha)
6. **`/register-details`** - Detalhes específicos por tipo de usuário

---

## 👔 Telas do ADMIN

### **Como fazer login como Admin:**
**Email:** `admin@servicecondos.com`  
**Senha:** `admin123456`

*Observação: Se este admin não existir, você pode criar um novo fazendo POST para `/api/register` com `user_type: "admin"`*

### Telas Disponíveis:
7. **`/admin/home`** - Página inicial do admin
   - Menu principal de navegação
   - Acesso rápido às funcionalidades

8. **`/admin/dashboard`** - Dashboard com estatísticas
   - Total de condomínios
   - Total de moradores
   - Total de prestadores
   - Prestadores pendentes de aprovação
   - Solicitações de serviço
   
9. **`/admin/approve-prestadores`** - Aprovar/Rejeitar prestadores
   - Lista de prestadores pendentes
   - Visualizar documentos
   - Aprovar ou rejeitar cadastros

---

## 🏠 Telas do MORADOR

### Telas Disponíveis:
10. **`/morador/home`** - Página inicial do morador
    - Ver solicitações de serviço
    - Criar nova solicitação
    - Acessar marketplace

11. **`/morador/new-request`** - Criar nova solicitação de serviço
    - Escolher categoria
    - Adicionar fotos
    - Descrever o problema
    - Marcar como urgente

12. **`/morador/request/[id]`** - Detalhes da solicitação
    - Ver status da solicitação
    - Ver orçamentos recebidos
    - Aprovar orçamento

13. **`/morador/budget/[id]`** - Detalhes do orçamento
    - Ver materiais e custos
    - Aprovar ou rejeitar
    - Opção de comprar materiais por conta própria

14. **`/morador/pins/[id]`** - PINs de acesso
    - PIN de chegada do prestador
    - PIN de saída do prestador
    - Validação de serviço

15. **`/morador/history`** - Histórico de serviços
    - Serviços concluídos
    - Avaliar prestadores
    - Ver avaliações anteriores

---

## 🔧 Telas do PRESTADOR

### Telas Disponíveis:
16. **`/prestador/home`** - Página inicial do prestador
    - Ver solicitações disponíveis
    - Enviar orçamentos
    - Ver serviços agendados
    - Status de aprovação

---

## 🏢 Telas do SÍNDICO

### Telas Disponíveis:
17. **`/sindico/home`** - Página inicial do síndico
    - Gerenciar condomínio
    - Ver serviços do condomínio
    - Aprovar acessos

---

## 🎨 Fluxo de Navegação

```
┌─────────────────────┐
│   / (Redirect)      │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│   /welcome          │
│  • Entrar           │──────┐
│  • Criar Conta      │      │
└──────────┬──────────┘      │
           │                 │
    ┌──────┴──────┐         │
    │             │         │
    ▼             ▼         │
┌─────────┐  ┌─────────┐   │
│ /login  │  │/register│   │
└────┬────┘  │ -choice │   │
     │       └────┬────┘   │
     │            │        │
     │            ▼        │
     │       ┌─────────┐  │
     │       │/register│  │
     │       │  -info  │  │
     │       └────┬────┘  │
     │            │       │
     │            ▼       │
     │       ┌─────────┐ │
     │       │/register│ │
     │       │-details │ │
     │       └────┬────┘ │
     │            │      │
     └────────────┴──────┘
                  │
      ┌───────────┼───────────┬──────────┐
      │           │           │          │
      ▼           ▼           ▼          ▼
┌──────────┐┌──────────┐┌──────────┐┌──────────┐
│  Admin   ││ Morador  ││Prestador ││ Síndico  │
│  /home   ││  /home   ││  /home   ││  /home   │
└──────────┘└──────────┘└──────────┘└──────────┘
```

---

## 🔐 Credenciais de Teste

### Admin (Gerente da Plataforma)
- **Email:** admin@servicecondos.com
- **Senha:** admin123456
- **Acesso:** Gerenciar toda plataforma, aprovar prestadores, criar condomínios

### Morador (Criado durante registro)
- **Tipo:** morador
- **Necessita:** Selecionar condomínio existente
- **Acesso:** Solicitar serviços, aprovar orçamentos

### Prestador (Criado durante registro)
- **Tipo:** prestador ou entretenimento
- **Necessita:** Selecionar múltiplas categorias de serviço
- **Status Inicial:** "pending" (aguarda aprovação do admin)
- **Acesso:** Enviar orçamentos, ver solicitações

---

## 🎯 Recursos Implementados

### ✅ Sistema de Autenticação
- Login multi-roles (Admin, Morador, Prestador, Síndico)
- JWT Token authentication
- Rotas protegidas por tipo de usuário

### ✅ Registro de Usuários
- Fluxo em 3 etapas
- Validações específicas por tipo
- Seleção múltipla de categorias para prestadores (NOVO!)

### ✅ Gestão de Condomínios
- Admin cria e gerencia condomínios
- Busca de condomínios para moradores

### ✅ Solicitações de Serviço
- Morador cria solicitações com fotos
- Sistema de orçamentos (máx 4 por solicitação)
- Aprovação de orçamentos

### ✅ Sistema de PINs
- PIN de chegada
- PIN de saída
- Validação de prestador

### ✅ Marketplace (Desapego)
- Moradores vendem itens usados
- Itens visíveis apenas no mesmo condomínio

### ✅ Aprovação de Prestadores
- Admin visualiza documentos
- Aprovar ou rejeitar com motivo

### ✅ Categorias de Serviço (NOVO!)
- Admin define categorias disponíveis
- Prestadores selecionam múltiplas categorias
- Interface com modal e checkboxes

---

## 📂 Estrutura de Arquivos

```
/app/frontend/app/
├── _layout.tsx              # Layout raiz com AuthProvider
├── index.tsx                # Redirecionamento inicial
├── welcome.tsx              # Tela de boas-vindas
├── login.tsx                # Login universal
├── register-choice.tsx      # Escolha tipo de usuário
├── register-info.tsx        # Info básica cadastro
├── register-details.tsx     # Detalhes específicos (com modal de categorias!)
│
├── admin/
│   ├── home.tsx            # Menu admin
│   ├── dashboard.tsx       # Estatísticas
│   └── approve-prestadores.tsx  # Aprovar prestadores
│
├── morador/
│   ├── home.tsx            # Menu morador
│   ├── new-request.tsx     # Nova solicitação
│   ├── history.tsx         # Histórico
│   ├── request/
│   │   └── [id].tsx        # Detalhes solicitação
│   ├── budget/
│   │   └── [id].tsx        # Detalhes orçamento
│   └── pins/
│       └── [id].tsx        # PINs de acesso
│
├── prestador/
│   └── home.tsx            # Menu prestador
│
└── sindico/
    └── home.tsx            # Menu síndico
```

---

## 🚀 Como Testar o App

1. **Acesse a tela de Welcome** - `/welcome`
2. **Faça login como Admin:**
   - Email: `admin@servicecondos.com`
   - Senha: `admin123456`
3. **Crie categorias de serviço** no dashboard do admin
4. **Crie um condomínio** no dashboard do admin
5. **Faça logout e crie uma conta de Morador**
6. **Crie uma conta de Prestador** e selecione múltiplas categorias
7. **Como Admin, aprove o Prestador**
8. **Como Morador, crie uma solicitação de serviço**
9. **Como Prestador, envie um orçamento**
10. **Como Morador, aprove o orçamento e use os PINs**

---

**Última atualização:** Seleção múltipla de categorias implementada ✅
