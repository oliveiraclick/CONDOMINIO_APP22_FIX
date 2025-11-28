#!/usr/bin/env python3
"""
CRITICAL TESTING for Service Condos Platform
Focused on specific user-reported issues:
1. Login não funciona para usuários cadastrados
2. Cadastro não completa 
3. Lixeira do marketplace não funciona
4. Múltiplos erros 500 e 400 observados
"""

import requests
import json
import uuid
from datetime import datetime
import base64

# API Configuration
BASE_URL = "https://condoserve.preview.emergentagent.com/api"
HEADERS = {"Content-Type": "application/json"}

class CriticalTester:
    def __init__(self):
        self.base_url = BASE_URL
        self.headers = HEADERS.copy()
        self.results = []
        self.critical_issues = []
        
    def log_result(self, test_name, success, message, details=None, is_critical=False):
        """Log test results"""
        status = "✅ PASS" if success else "❌ FAIL"
        result = {
            "test": test_name,
            "status": status,
            "message": message,
            "details": details,
            "critical": is_critical,
            "timestamp": datetime.now().isoformat()
        }
        self.results.append(result)
        
        if is_critical and not success:
            self.critical_issues.append(result)
        
        print(f"{status}: {test_name} - {message}")
        if details and not success:
            print(f"   Details: {details}")
    
    def make_request(self, method, endpoint, data=None, token=None):
        """Make HTTP request with proper error handling"""
        url = f"{self.base_url}{endpoint}"
        headers = self.headers.copy()
        
        if token:
            headers["Authorization"] = f"Bearer {token}"
        
        try:
            if method.upper() == "GET":
                response = requests.get(url, headers=headers, timeout=30)
            elif method.upper() == "POST":
                response = requests.post(url, headers=headers, json=data, timeout=30)
            elif method.upper() == "DELETE":
                response = requests.delete(url, headers=headers, timeout=30)
            else:
                raise ValueError(f"Unsupported method: {method}")
            
            return response
        except requests.exceptions.RequestException as e:
            return None, str(e)
    
    def test_api_health(self):
        """Test if API is accessible"""
        print("\n=== TESTING API HEALTH ===")
        response = self.make_request("GET", "/")
        
        if response is None:
            self.log_result("API Health Check", False, "API não está acessível", "Connection failed", True)
            return False
        
        if response.status_code == 200:
            self.log_result("API Health Check", True, "API está funcionando")
            return True
        else:
            self.log_result("API Health Check", False, f"API retornou status {response.status_code}", response.text, True)
            return False
    
    def test_admin_creation_and_login(self):
        """Test admin creation and login - needed for condominio creation"""
        print("\n=== TESTING ADMIN CREATION AND LOGIN ===")
        
        # Try to create a new admin with unique email
        admin_email = f"admin_{uuid.uuid4().hex[:8]}@servicecondos.com"
        admin_data = {
            "email": admin_email,
            "password": "AdminPass123!",
            "nome": "Admin Teste",
            "telefone": "+5511999999999",
            "user_type": "admin"
        }
        
        response = self.make_request("POST", "/register", admin_data)
        
        if response is None:
            self.log_result("Admin Creation", False, "CRÍTICO: Falha na conexão durante criação do admin", "Connection error", True)
            return False, None
        
        if response.status_code == 200:
            data = response.json()
            admin_token = data["access_token"]
            self.log_result("Admin Creation", True, "Admin criado com sucesso")
            
            # Test admin login
            login_data = {
                "email": admin_email,
                "password": "AdminPass123!"
            }
            
            response = self.make_request("POST", "/login", login_data)
            
            if response is None:
                self.log_result("Admin Login", False, "CRÍTICO: Falha na conexão durante login do admin", "Connection error", True)
                return False, None
            
            if response.status_code == 200:
                data = response.json()
                self.log_result("Admin Login", True, "Login do admin funcionando")
                return True, data["access_token"]
            else:
                self.log_result("Admin Login", False, f"CRÍTICO: Login do admin falhou - Status {response.status_code}", response.text, True)
                return False, None
        else:
            self.log_result("Admin Creation", False, f"Criação do admin falhou - Status {response.status_code}", response.text)
            return False, None
    
    def test_condominio_creation(self, admin_token):
        """Create a condominio for testing"""
        print("\n=== TESTING CONDOMINIO CREATION ===")
        
        if not admin_token:
            self.log_result("Condominio Creation", False, "Token do admin não disponível", "Need admin token", True)
            return None
        
        condominio_data = {
            "nome": f"Condomínio Teste {uuid.uuid4().hex[:8]}",
            "endereco": "Rua Teste, 123",
            "cidade": "São Paulo",
            "estado": "SP",
            "cep": "01234-567",
            "telefone": "+5511888888888",
            "email": "contato@condominioteste.com"
        }
        
        response = self.make_request("POST", "/condominios", condominio_data, admin_token)
        
        if response is None:
            self.log_result("Condominio Creation", False, "Falha na conexão", "Connection error")
            return None
        
        if response.status_code == 200:
            data = response.json()
            self.log_result("Condominio Creation", True, f"Condomínio criado: {data['nome']}")
            return data["id"]
        else:
            self.log_result("Condominio Creation", False, f"Status {response.status_code}", response.text)
            return None
    
    def test_morador_registration_and_login(self, condominio_id):
        """CRITICAL TEST: Test morador registration and login"""
        print("\n=== TESTING MORADOR REGISTRATION AND LOGIN (CRÍTICO) ===")
        
        if not condominio_id:
            self.log_result("Morador Registration", False, "CRÍTICO: Condomínio ID não disponível", "Need condominio", True)
            return False, None, None
        
        # Create unique morador
        morador_email = f"morador_{uuid.uuid4().hex[:8]}@test.com"
        morador_data = {
            "email": morador_email,
            "password": "MoradorPass123!",
            "nome": "João Silva Teste",
            "telefone": "+5511888888888",
            "user_type": "morador",
            "condominio_id": condominio_id,
            "cpf": "12345678901",
            "unidade": "Apto 101"
        }
        
        response = self.make_request("POST", "/register", morador_data)
        
        if response is None:
            self.log_result("Morador Registration", False, "CRÍTICO: Falha na conexão durante cadastro", "Connection error", True)
            return False, None, None
        
        if response.status_code != 200:
            self.log_result("Morador Registration", False, f"CRÍTICO: CADASTRO NÃO COMPLETA - Status {response.status_code}", response.text, True)
            return False, None, None
        
        # Registration successful
        data = response.json()
        morador_token = data["access_token"]
        morador_user = data["user"]
        self.log_result("Morador Registration", True, "Cadastro do morador completado com sucesso")
        
        # CRITICAL TEST: Login with registered user
        login_data = {
            "email": morador_email,
            "password": "MoradorPass123!"
        }
        
        response = self.make_request("POST", "/login", login_data)
        
        if response is None:
            self.log_result("Morador Login", False, "CRÍTICO: Falha na conexão durante login", "Connection error", True)
            return False, None, None
        
        if response.status_code != 200:
            self.log_result("Morador Login", False, f"CRÍTICO: LOGIN NÃO FUNCIONA PARA USUÁRIO CADASTRADO - Status {response.status_code}", response.text, True)
            return False, None, None
        
        # Login successful - verify data structure
        data = response.json()
        user_data = data["user"]
        
        # Check for documentos field issue (reported as causing 500 errors)
        if "documentos" in user_data and not isinstance(user_data["documentos"], list):
            self.log_result("Morador Login", False, "CRÍTICO: Campo 'documentos' não é uma lista - causa erro 500", f"documentos type: {type(user_data['documentos'])}", True)
            return False, None, None
        
        self.log_result("Morador Login", True, "Login do morador funcionando corretamente")
        return True, data["access_token"], user_data
    
    def test_prestador_registration_and_login(self):
        """CRITICAL TEST: Test prestador registration with documents"""
        print("\n=== TESTING PRESTADOR REGISTRATION AND LOGIN (CRÍTICO) ===")
        
        # Create fake base64 document
        fake_doc = base64.b64encode(b"fake document content").decode()
        
        prestador_email = f"prestador_{uuid.uuid4().hex[:8]}@test.com"
        prestador_data = {
            "email": prestador_email,
            "password": "PrestadorPass123!",
            "nome": "Carlos Prestador Teste",
            "telefone": "+5511777777777",
            "user_type": "prestador",
            "cnpj": "12345678000199",
            "category_ids": [],
            "documentos": [fake_doc]  # This should be a list
        }
        
        response = self.make_request("POST", "/register", prestador_data)
        
        if response is None:
            self.log_result("Prestador Registration", False, "CRÍTICO: Falha na conexão durante cadastro", "Connection error", True)
            return False, None
        
        if response.status_code != 200:
            self.log_result("Prestador Registration", False, f"CRÍTICO: CADASTRO NÃO COMPLETA - Status {response.status_code}", response.text, True)
            return False, None
        
        # Registration successful
        data = response.json()
        prestador_token = data["access_token"]
        self.log_result("Prestador Registration", True, "Cadastro do prestador completado com sucesso")
        
        # Test prestador login
        login_data = {
            "email": prestador_email,
            "password": "PrestadorPass123!"
        }
        
        response = self.make_request("POST", "/login", login_data)
        
        if response is None:
            self.log_result("Prestador Login", False, "CRÍTICO: Falha na conexão durante login", "Connection error", True)
            return False, None
        
        if response.status_code != 200:
            self.log_result("Prestador Login", False, f"CRÍTICO: LOGIN NÃO FUNCIONA PARA USUÁRIO CADASTRADO - Status {response.status_code}", response.text, True)
            return False, None
        
        # Verify documentos field is list
        data = response.json()
        user_data = data["user"]
        if "documentos" in user_data and not isinstance(user_data["documentos"], list):
            self.log_result("Prestador Login", False, "CRÍTICO: Campo 'documentos' não é uma lista - causa erro 500", f"documentos type: {type(user_data['documentos'])}", True)
            return False, None
        
        self.log_result("Prestador Login", True, "Login do prestador funcionando corretamente")
        return True, data["access_token"]
    
    def test_marketplace_functionality(self, morador_token, morador_user):
        """CRITICAL TEST: Test marketplace CRUD operations, especially delete (lixeira)"""
        print("\n=== TESTING MARKETPLACE FUNCTIONALITY (CRÍTICO - LIXEIRA) ===")
        
        if not morador_token or not morador_user:
            self.log_result("Marketplace Tests", False, "CRÍTICO: Token ou dados do morador não disponíveis", "Need morador auth", True)
            return False
        
        # Create marketplace item
        item_data = {
            "titulo": "Sofá usado em ótimo estado",
            "descricao": "Sofá de 3 lugares, cor bege, muito conservado",
            "preco": 500.0,
            "categoria": "Móveis",
            "fotos": [base64.b64encode(b"fake image").decode()],
            "condicao": "usado"
        }
        
        response = self.make_request("POST", "/marketplace", item_data, morador_token)
        
        if response is None:
            self.log_result("Marketplace Create", False, "CRÍTICO: Falha na conexão ao criar item", "Connection error", True)
            return False
        
        if response.status_code != 200:
            self.log_result("Marketplace Create", False, f"CRÍTICO: Falha ao criar item - Status {response.status_code}", response.text, True)
            return False
        
        created_item = response.json()
        item_id = created_item["id"]
        
        # Verify vendedor_id matches user._id
        if created_item["vendedor_id"] != morador_user["id"]:
            self.log_result("Marketplace Create", False, "CRÍTICO: vendedor_id não bate com user._id", f"Expected: {morador_user['id']}, Got: {created_item['vendedor_id']}", True)
            return False
        
        self.log_result("Marketplace Create", True, "Item do marketplace criado com sucesso")
        
        # List marketplace items
        response = self.make_request("GET", "/marketplace", token=morador_token)
        
        if response is None:
            self.log_result("Marketplace List", False, "CRÍTICO: Falha na conexão ao listar itens", "Connection error", True)
            return False
        
        if response.status_code == 200:
            items = response.json()
            if not isinstance(items, list):
                self.log_result("Marketplace List", False, "CRÍTICO: Resposta não é uma lista", f"Got: {type(items)}", True)
                return False
            self.log_result("Marketplace List", True, f"Listagem funcionando - {len(items)} itens encontrados")
        else:
            self.log_result("Marketplace List", False, f"CRÍTICO: Falha ao listar - Status {response.status_code}", response.text, True)
            return False
        
        # Get specific item
        response = self.make_request("GET", f"/marketplace/{item_id}", token=morador_token)
        
        if response is None:
            self.log_result("Marketplace Get Item", False, "CRÍTICO: Falha na conexão ao buscar item", "Connection error", True)
            return False
        
        if response.status_code == 200:
            self.log_result("Marketplace Get Item", True, "Detalhes do item retornados corretamente")
        else:
            self.log_result("Marketplace Get Item", False, f"CRÍTICO: Falha ao buscar item - Status {response.status_code}", response.text, True)
            return False
        
        # CRITICAL TEST: Delete marketplace item (LIXEIRA NÃO FUNCIONA)
        print("\n   🗑️  TESTANDO LIXEIRA DO MARKETPLACE (PROBLEMA REPORTADO)")
        response = self.make_request("DELETE", f"/marketplace/{item_id}", token=morador_token)
        
        if response is None:
            self.log_result("Marketplace Delete (Lixeira)", False, "CRÍTICO: LIXEIRA NÃO FUNCIONA - Falha na conexão", "Connection error", True)
            return False
        
        if response.status_code == 200:
            self.log_result("Marketplace Delete (Lixeira)", True, "🎉 LIXEIRA FUNCIONANDO: Item deletado com sucesso")
            
            # Verify item was actually deleted
            response = self.make_request("GET", f"/marketplace/{item_id}", token=morador_token)
            if response and response.status_code == 404:
                self.log_result("Marketplace Delete Verification", True, "Item foi realmente deletado")
                return True
            else:
                self.log_result("Marketplace Delete Verification", False, "CRÍTICO: Item não foi deletado corretamente", "Item still exists", True)
                return False
        else:
            self.log_result("Marketplace Delete (Lixeira)", False, f"CRÍTICO: LIXEIRA NÃO FUNCIONA - Status {response.status_code}", response.text, True)
            return False
    
    def test_service_requests(self, morador_token, morador_user):
        """Test service requests functionality"""
        print("\n=== TESTING SERVICE REQUESTS ===")
        
        if not morador_token or not morador_user:
            self.log_result("Service Requests Tests", False, "Token ou dados do morador não disponíveis", "Need morador auth")
            return False
        
        # Create service request
        request_data = {
            "categoria": "Encanamento",
            "descricao": "Vazamento na pia da cozinha",
            "fotos": [base64.b64encode(b"fake photo").decode()],
            "urgente": True
        }
        
        response = self.make_request("POST", "/service-requests", request_data, morador_token)
        
        if response is None:
            self.log_result("Service Request Create", False, "Falha na conexão ao criar solicitação", "Connection error")
            return False
        
        if response.status_code != 200:
            self.log_result("Service Request Create", False, f"Falha ao criar solicitação - Status {response.status_code}", response.text)
            return False
        
        created_request = response.json()
        request_id = created_request["id"]
        
        # Verify morador_id matches user._id
        if created_request["morador_id"] != morador_user["id"]:
            self.log_result("Service Request Create", False, "morador_id não bate com user._id", f"Expected: {morador_user['id']}, Got: {created_request['morador_id']}")
            return False
        
        self.log_result("Service Request Create", True, "Solicitação de serviço criada com sucesso")
        
        # List service requests
        response = self.make_request("GET", "/service-requests", token=morador_token)
        
        if response is None:
            self.log_result("Service Request List", False, "Falha na conexão ao listar solicitações", "Connection error")
            return False
        
        if response.status_code == 200:
            requests_list = response.json()
            self.log_result("Service Request List", True, f"Listagem funcionando - {len(requests_list)} solicitações")
        else:
            self.log_result("Service Request List", False, f"Falha ao listar - Status {response.status_code}", response.text)
            return False
        
        # Delete service request (without budgets)
        response = self.make_request("DELETE", f"/service-requests/{request_id}", token=morador_token)
        
        if response is None:
            self.log_result("Service Request Delete", False, "Falha na conexão ao deletar solicitação", "Connection error")
            return False
        
        if response.status_code == 200:
            self.log_result("Service Request Delete", True, "Solicitação deletada com sucesso")
            return True
        else:
            self.log_result("Service Request Delete", False, f"Falha ao deletar - Status {response.status_code}", response.text)
            return False
    
    def run_critical_tests(self):
        """Run all critical tests focusing on user-reported issues"""
        print("🔥 INICIANDO TESTES CRÍTICOS DA PLATAFORMA SERVICE CONDOS")
        print("Focando nos problemas reportados pelo usuário:")
        print("1. Login não funciona para usuários cadastrados")
        print("2. Cadastro não completa")
        print("3. Lixeira do marketplace não funciona")
        print("4. Múltiplos erros 500 e 400 observados")
        print("=" * 60)
        
        # Test API health first
        if not self.test_api_health():
            print("\n❌ API não está funcionando. Abortando testes.")
            return
        
        # Create admin and condominio for testing
        admin_success, admin_token = self.test_admin_creation_and_login()
        condominio_id = None
        if admin_success:
            condominio_id = self.test_condominio_creation(admin_token)
        
        # CRITICAL TESTS
        print("\n" + "=" * 60)
        print("🔥 EXECUTANDO TESTES CRÍTICOS REPORTADOS PELO USUÁRIO")
        print("=" * 60)
        
        # Test morador registration and login (CRITICAL)
        morador_success, morador_token, morador_user = self.test_morador_registration_and_login(condominio_id)
        
        # Test prestador registration and login (CRITICAL)
        prestador_success, prestador_token = self.test_prestador_registration_and_login()
        
        # Test marketplace functionality (CRITICAL - lixeira não funciona)
        if morador_success:
            marketplace_success = self.test_marketplace_functionality(morador_token, morador_user)
        
        # Test service requests
        if morador_success:
            service_requests_success = self.test_service_requests(morador_token, morador_user)
        
        # Generate final report
        self.generate_critical_report()
    
    def generate_critical_report(self):
        """Generate focused report on critical issues"""
        print("\n" + "=" * 60)
        print("📊 RELATÓRIO CRÍTICO DOS TESTES")
        print("=" * 60)
        
        total_tests = len(self.results)
        passed_tests = len([r for r in self.results if "✅ PASS" in r["status"]])
        failed_tests = total_tests - passed_tests
        critical_failures = len(self.critical_issues)
        
        print(f"Total de testes: {total_tests}")
        print(f"✅ Passou: {passed_tests}")
        print(f"❌ Falhou: {failed_tests}")
        print(f"🔥 Falhas críticas: {critical_failures}")
        print(f"Taxa de sucesso: {(passed_tests/total_tests)*100:.1f}%")
        
        print("\n🔥 STATUS DOS PROBLEMAS REPORTADOS PELO USUÁRIO:")
        
        # Check specific issues
        login_issues = [r for r in self.results if "Login" in r["test"] and "❌ FAIL" in r["status"]]
        register_issues = [r for r in self.results if "Registration" in r["test"] and "❌ FAIL" in r["status"]]
        marketplace_delete_issues = [r for r in self.results if "Lixeira" in r["test"] and "❌ FAIL" in r["status"]]
        
        print(f"\n1. LOGIN NÃO FUNCIONA: {'❌ CONFIRMADO' if login_issues else '✅ FUNCIONANDO'}")
        if login_issues:
            for issue in login_issues:
                print(f"   • {issue['test']}: {issue['message']}")
        
        print(f"\n2. CADASTRO NÃO COMPLETA: {'❌ CONFIRMADO' if register_issues else '✅ FUNCIONANDO'}")
        if register_issues:
            for issue in register_issues:
                print(f"   • {issue['test']}: {issue['message']}")
        
        print(f"\n3. LIXEIRA NÃO FUNCIONA: {'❌ CONFIRMADO' if marketplace_delete_issues else '✅ FUNCIONANDO'}")
        if marketplace_delete_issues:
            for issue in marketplace_delete_issues:
                print(f"   • {issue['test']}: {issue['message']}")
        
        print("\n❌ TODAS AS FALHAS CRÍTICAS ENCONTRADAS:")
        if self.critical_issues:
            for issue in self.critical_issues:
                print(f"  🔥 {issue['test']}: {issue['message']}")
                if issue.get('details'):
                    print(f"     Detalhes: {issue['details']}")
        else:
            print("  ✅ Nenhuma falha crítica encontrada!")
        
        print("\n" + "=" * 60)
        print("🎯 RESUMO PARA O MAIN AGENT:")
        
        if self.critical_issues:
            print("❌ PROBLEMAS CRÍTICOS CONFIRMADOS - REQUER AÇÃO IMEDIATA")
            for issue in self.critical_issues:
                print(f"  • {issue['test']}: {issue['message']}")
        else:
            print("✅ TODOS OS TESTES CRÍTICOS PASSARAM - PLATAFORMA FUNCIONANDO")
        
        print("\n" + "=" * 60)

if __name__ == "__main__":
    tester = CriticalTester()
    tester.run_critical_tests()