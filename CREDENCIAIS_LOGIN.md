# 🔐 Credenciais de Login - Service Condos

## 👔 ADMIN - Escolha uma das opções abaixo:

### ✅ Opção 1 (RECOMENDADA):
```
📧 Email: admin@condos.com
🔑 Senha: admin123
```

### ✅ Opção 2:
```
📧 Email: admin@servicecondos.com
🔑 Senha: admin123456
```

### ✅ Opção 3:
```
📧 Email: admin1764007801@servicecondos.com
🔑 Senha: admin123456
```

---

## 📊 Estatísticas do Sistema

**Total de usuários:** 9
- 👔 Admins: 3
- 🏠 Moradores: 1
- 🔧 Prestadores: 5

---

## 🎯 Como Usar:

1. **Abra o app** em `/welcome`
2. **Clique em "Entrar"**
3. **Use qualquer um dos emails de admin acima**
4. **Digite a senha correspondente**
5. **Clique em "Entrar"**

➡️ Você será redirecionado para `/admin/home`

---

## 🛠️ O que o Admin pode fazer:

### Dashboard (`/admin/dashboard`)
- Ver estatísticas gerais
- Total de condomínios
- Total de moradores e prestadores
- Prestadores aguardando aprovação

### Aprovar Prestadores (`/admin/approve-prestadores`)
- Ver lista de prestadores pendentes
- Visualizar documentos enviados
- Aprovar ou rejeitar cadastros

### Criar Condomínios
- Cadastrar novos condomínios na plataforma
- Adicionar endereço, cidade, CEP

### Criar Categorias de Serviço
- Definir categorias disponíveis para prestadores
- Ex: Encanador, Eletricista, Pintor, Churrasqueiro, etc.

---

## ⚠️ Problemas ao fazer login?

### Sintoma: "Credenciais inválidas"
**Solução:**
1. Verifique se digitou o email corretamente (sem espaços)
2. Verifique a senha (case-sensitive)
3. Tente com outra opção de admin listada acima

### Sintoma: Página em branco após login
**Solução:**
1. Limpe o cache do navegador
2. Recarregue a página (F5 ou Cmd+R)
3. Verifique os logs do console

### Sintoma: Erro de conexão
**Solução:**
1. Verifique se o backend está rodando
2. Execute: `sudo supervisorctl status backend`
3. Se necessário: `sudo supervisorctl restart backend`

---

## 🔄 Como criar um novo Admin (se necessário):

```bash
# Via API usando curl
curl -X POST http://localhost:8001/api/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "seuemail@admin.com",
    "password": "suasenha123",
    "nome": "Seu Nome",
    "telefone": "+5511999999999",
    "user_type": "admin"
  }'
```

---

**Última atualização:** 24/11/2025 - 3 admins ativos ✅
