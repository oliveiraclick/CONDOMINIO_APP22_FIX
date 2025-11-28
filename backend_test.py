#!/usr/bin/env python3
"""
Backend Test Suite for Service Condos Application
Testing Phase 1 features and critical authentication issues
Focus: Authentication, Toggles, Gallery CRUD, Services CRUD, Posts CRUD
"""

import requests
import json
import base64
from datetime import datetime

# Configuration
BASE_URL = "https://condoserve.preview.emergentagent.com/api"
HEADERS = {"Content-Type": "application/json"}

# Test data
TEST_PROVIDER_DATA = {
    "email": "prestador.teste@email.com",
    "password": "senha123",
    "nome": "João Silva Prestador",
    "telefone": "(11) 99999-9999",
    "user_type": "prestador",
    "cnpj": "12.345.678/0001-90",
    "category_ids": ["category1", "category2"],
    "whatsapp": "(11) 99999-9999"
}

# Global variables to store test data
auth_token = None
provider_id = None

def print_test_header(test_name):
    print(f"\n{'='*60}")
    print(f"🧪 TESTING: {test_name}")
    print(f"{'='*60}")

def print_result(success, message, details=None):
    status = "✅ PASS" if success else "❌ FAIL"
    print(f"{status}: {message}")
    if details:
        print(f"   Details: {details}")

def make_request(method, endpoint, data=None, headers=None, auth_required=True):
    """Make HTTP request with proper error handling"""
    url = f"{BASE_URL}{endpoint}"
    request_headers = HEADERS.copy()
    
    if headers:
        request_headers.update(headers)
    
    if auth_required and auth_token:
        request_headers["Authorization"] = f"Bearer {auth_token}"
    
    try:
        if method.upper() == "GET":
            response = requests.get(url, headers=request_headers, timeout=30)
        elif method.upper() == "POST":
            response = requests.post(url, json=data, headers=request_headers, timeout=30)
        elif method.upper() == "PATCH":
            response = requests.patch(url, json=data, headers=request_headers, timeout=30)
        elif method.upper() == "DELETE":
            response = requests.delete(url, headers=request_headers, timeout=30)
        else:
            raise ValueError(f"Unsupported method: {method}")
        
        print(f"   📡 {method.upper()} {endpoint} -> Status: {response.status_code}")
        
        return response
    except requests.exceptions.RequestException as e:
        print(f"   ❌ Request failed: {str(e)}")
        return None

def test_provider_registration():
    """Test 1: Provider Registration"""
    print_test_header("PROVIDER REGISTRATION")
    
    response = make_request("POST", "/register", TEST_PROVIDER_DATA, auth_required=False)
    
    if not response:
        print_result(False, "Failed to make registration request")
        return False
    
    if response.status_code == 201 or response.status_code == 200:
        try:
            data = response.json()
            global auth_token, provider_id
            auth_token = data.get("access_token")
            provider_id = data.get("user", {}).get("id")
            
            print_result(True, f"Provider registered successfully")
            print(f"   Token: {auth_token[:20]}..." if auth_token else "No token")
            print(f"   Provider ID: {provider_id}")
            return True
        except json.JSONDecodeError:
            print_result(False, "Invalid JSON response", response.text[:200])
            return False
    else:
        try:
            error_data = response.json()
            print_result(False, f"Registration failed (Status: {response.status_code})", error_data.get("detail", "Unknown error"))
        except:
            print_result(False, f"Registration failed (Status: {response.status_code})", response.text[:200])
        return False

def test_provider_login():
    """Test 2: Provider Login"""
    print_test_header("PROVIDER LOGIN")
    
    login_data = {
        "email": TEST_PROVIDER_DATA["email"],
        "password": TEST_PROVIDER_DATA["password"]
    }
    
    response = make_request("POST", "/login", login_data, auth_required=False)
    
    if not response:
        print_result(False, "Failed to make login request")
        return False
    
    if response.status_code == 200:
        try:
            data = response.json()
            global auth_token, provider_id
            auth_token = data.get("access_token")
            provider_id = data.get("user", {}).get("id")
            
            print_result(True, "Provider login successful")
            print(f"   Token: {auth_token[:20]}..." if auth_token else "No token")
            print(f"   Provider ID: {provider_id}")
            return True
        except json.JSONDecodeError:
            print_result(False, "Invalid JSON response", response.text[:200])
            return False
    else:
        try:
            error_data = response.json()
            print_result(False, f"Login failed (Status: {response.status_code})", error_data.get("detail", "Unknown error"))
        except:
            print_result(False, f"Login failed (Status: {response.status_code})", response.text[:200])
        return False

def test_profile_verification():
    """Test 3: Profile Verification (/me)"""
    print_test_header("PROFILE VERIFICATION (/me)")
    
    if not auth_token:
        print_result(False, "No auth token available")
        return False
    
    response = make_request("GET", "/me")
    
    if not response:
        print_result(False, "Failed to make profile request")
        return False
    
    if response.status_code == 200:
        try:
            data = response.json()
            print_result(True, "Profile retrieved successfully")
            print(f"   Name: {data.get('nome', 'N/A')}")
            print(f"   Email: {data.get('email', 'N/A')}")
            print(f"   User Type: {data.get('user_type', 'N/A')}")
            print(f"   Approval Status: {data.get('approval_status', 'N/A')}")
            return True
        except json.JSONDecodeError:
            print_result(False, "Invalid JSON response", response.text[:200])
            return False
    else:
        try:
            error_data = response.json()
            print_result(False, f"Profile request failed (Status: {response.status_code})", error_data.get("detail", "Unknown error"))
        except:
            print_result(False, f"Profile request failed (Status: {response.status_code})", response.text[:200])
        return False

def test_toggle_disponibilidade():
    """Test 4: Toggle Disponibilidade"""
    print_test_header("TOGGLE DISPONIBILIDADE")
    
    if not auth_token:
        print_result(False, "No auth token available")
        return False
    
    response = make_request("PATCH", "/prestadores/toggle-disponibilidade")
    
    if not response:
        print_result(False, "Failed to make toggle request")
        return False
    
    if response.status_code == 200:
        try:
            data = response.json()
            print_result(True, "Toggle disponibilidade successful")
            print(f"   New status: {data.get('disponivel', 'N/A')}")
            return True
        except json.JSONDecodeError:
            print_result(False, "Invalid JSON response", response.text[:200])
            return False
    else:
        try:
            error_data = response.json()
            print_result(False, f"Toggle failed (Status: {response.status_code})", error_data.get("detail", "Unknown error"))
        except:
            print_result(False, f"Toggle failed (Status: {response.status_code})", response.text[:200])
        return False

def test_toggle_no_condominio():
    """Test 5: Toggle No Condominio"""
    print_test_header("TOGGLE NO CONDOMINIO")
    
    if not auth_token:
        print_result(False, "No auth token available")
        return False
    
    response = make_request("PATCH", "/prestadores/toggle-no-condominio")
    
    if not response:
        print_result(False, "Failed to make toggle request")
        return False
    
    if response.status_code == 200:
        try:
            data = response.json()
            print_result(True, "Toggle no condominio successful")
            print(f"   New status: {data.get('no_condominio', 'N/A')}")
            return True
        except json.JSONDecodeError:
            print_result(False, "Invalid JSON response", response.text[:200])
            return False
    else:
        try:
            error_data = response.json()
            print_result(False, f"Toggle failed (Status: {response.status_code})", error_data.get("detail", "Unknown error"))
        except:
            print_result(False, f"Toggle failed (Status: {response.status_code})", response.text[:200])
        return False

def test_gallery_crud():
    """Test 6: Gallery CRUD Operations"""
    print_test_header("GALLERY CRUD OPERATIONS")
    
    if not auth_token:
        print_result(False, "No auth token available")
        return False
    
    # Test small base64 image
    test_image_b64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="
    
    # CREATE Gallery Photo
    print("\n📸 Testing CREATE Gallery Photo...")
    gallery_data = {
        "imagem": test_image_b64,
        "legenda": "Foto de teste da galeria"
    }
    
    response = make_request("POST", "/galeria", gallery_data)
    
    if not response:
        print_result(False, "Failed to create gallery photo")
        return False
    
    foto_id = None
    if response.status_code in [200, 201]:
        try:
            data = response.json()
            foto_id = data.get("id")
            print_result(True, f"Gallery photo created successfully (ID: {foto_id})")
        except json.JSONDecodeError:
            print_result(False, "Invalid JSON response", response.text[:200])
            return False
    else:
        try:
            error_data = response.json()
            print_result(False, f"Create failed (Status: {response.status_code})", error_data.get("detail", "Unknown error"))
        except:
            print_result(False, f"Create failed (Status: {response.status_code})", response.text[:200])
        return False
    
    # READ Gallery Photos
    print("\n📋 Testing READ Gallery Photos...")
    response = make_request("GET", "/galeria")
    
    if not response:
        print_result(False, "Failed to read gallery photos")
        return False
    
    if response.status_code == 200:
        try:
            data = response.json()
            print_result(True, f"Gallery photos retrieved successfully ({len(data)} photos)")
        except json.JSONDecodeError:
            print_result(False, "Invalid JSON response", response.text[:200])
            return False
    else:
        try:
            error_data = response.json()
            print_result(False, f"Read failed (Status: {response.status_code})", error_data.get("detail", "Unknown error"))
        except:
            print_result(False, f"Read failed (Status: {response.status_code})", response.text[:200])
        return False
    
    # DELETE Gallery Photo
    if foto_id:
        print(f"\n🗑️ Testing DELETE Gallery Photo (ID: {foto_id})...")
        response = make_request("DELETE", f"/galeria/{foto_id}")
        
        if not response:
            print_result(False, "Failed to delete gallery photo")
            return False
        
        if response.status_code in [200, 204]:
            print_result(True, "Gallery photo deleted successfully")
        else:
            try:
                error_data = response.json()
                print_result(False, f"Delete failed (Status: {response.status_code})", error_data.get("detail", "Unknown error"))
            except:
                print_result(False, f"Delete failed (Status: {response.status_code})", response.text[:200])
            return False
    
    return True

def test_services_crud():
    """Test 7: Services/Offers CRUD Operations"""
    print_test_header("SERVICES/OFFERS CRUD OPERATIONS")
    
    if not auth_token:
        print_result(False, "No auth token available")
        return False
    
    # CREATE Service
    print("\n🔧 Testing CREATE Service...")
    service_data = {
        "titulo": "Serviço de Encanamento",
        "descricao": "Reparo de vazamentos e instalações",
        "preco": 150.0,
        "tempo_estimado": "2h",
        "tipo": "servico",
        "ativo": True
    }
    
    response = make_request("POST", "/servicos", service_data)
    
    if not response:
        print_result(False, "Failed to create service")
        return False
    
    service_id = None
    if response.status_code in [200, 201]:
        try:
            data = response.json()
            service_id = data.get("id")
            print_result(True, f"Service created successfully (ID: {service_id})")
        except json.JSONDecodeError:
            print_result(False, "Invalid JSON response", response.text[:200])
            return False
    else:
        try:
            error_data = response.json()
            print_result(False, f"Create failed (Status: {response.status_code})", error_data.get("detail", "Unknown error"))
        except:
            print_result(False, f"Create failed (Status: {response.status_code})", response.text[:200])
        return False
    
    # READ Services
    print("\n📋 Testing READ Services...")
    response = make_request("GET", "/servicos")
    
    if not response:
        print_result(False, "Failed to read services")
        return False
    
    if response.status_code == 200:
        try:
            data = response.json()
            print_result(True, f"Services retrieved successfully ({len(data)} services)")
        except json.JSONDecodeError:
            print_result(False, "Invalid JSON response", response.text[:200])
            return False
    else:
        try:
            error_data = response.json()
            print_result(False, f"Read failed (Status: {response.status_code})", error_data.get("detail", "Unknown error"))
        except:
            print_result(False, f"Read failed (Status: {response.status_code})", response.text[:200])
        return False
    
    # TOGGLE Service Active Status
    if service_id:
        print(f"\n🔄 Testing TOGGLE Service Active Status (ID: {service_id})...")
        response = make_request("PATCH", f"/servicos/{service_id}/toggle-ativo")
        
        if not response:
            print_result(False, "Failed to toggle service status")
            return False
        
        if response.status_code == 200:
            try:
                data = response.json()
                print_result(True, f"Service status toggled successfully (Active: {data.get('ativo', 'N/A')})")
            except json.JSONDecodeError:
                print_result(False, "Invalid JSON response", response.text[:200])
                return False
        else:
            try:
                error_data = response.json()
                print_result(False, f"Toggle failed (Status: {response.status_code})", error_data.get("detail", "Unknown error"))
            except:
                print_result(False, f"Toggle failed (Status: {response.status_code})", response.text[:200])
            return False
    
    return True

def test_posts_crud():
    """Test 8: Posts CRUD Operations"""
    print_test_header("POSTS CRUD OPERATIONS")
    
    if not auth_token:
        print_result(False, "No auth token available")
        return False
    
    # Test small base64 image
    test_image_b64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="
    
    # CREATE Post
    print("\n📝 Testing CREATE Post...")
    post_data = {
        "imagem": test_image_b64,
        "descricao": "Novo post de teste com novidades do prestador"
    }
    
    response = make_request("POST", "/posts", post_data)
    
    if not response:
        print_result(False, "Failed to create post")
        return False
    
    post_id = None
    if response.status_code in [200, 201]:
        try:
            data = response.json()
            post_id = data.get("id")
            print_result(True, f"Post created successfully (ID: {post_id})")
        except json.JSONDecodeError:
            print_result(False, "Invalid JSON response", response.text[:200])
            return False
    else:
        try:
            error_data = response.json()
            print_result(False, f"Create failed (Status: {response.status_code})", error_data.get("detail", "Unknown error"))
        except:
            print_result(False, f"Create failed (Status: {response.status_code})", response.text[:200])
        return False
    
    # READ Posts
    print("\n📋 Testing READ Posts...")
    response = make_request("GET", "/posts")
    
    if not response:
        print_result(False, "Failed to read posts")
        return False
    
    if response.status_code == 200:
        try:
            data = response.json()
            print_result(True, f"Posts retrieved successfully ({len(data)} posts)")
        except json.JSONDecodeError:
            print_result(False, "Invalid JSON response", response.text[:200])
            return False
    else:
        try:
            error_data = response.json()
            print_result(False, f"Read failed (Status: {response.status_code})", error_data.get("detail", "Unknown error"))
        except:
            print_result(False, f"Read failed (Status: {response.status_code})", response.text[:200])
        return False
    
    # DELETE Post
    if post_id:
        print(f"\n🗑️ Testing DELETE Post (ID: {post_id})...")
        response = make_request("DELETE", f"/posts/{post_id}")
        
        if not response:
            print_result(False, "Failed to delete post")
            return False
        
        if response.status_code in [200, 204]:
            print_result(True, "Post deleted successfully")
        else:
            try:
                error_data = response.json()
                print_result(False, f"Delete failed (Status: {response.status_code})", error_data.get("detail", "Unknown error"))
            except:
                print_result(False, f"Delete failed (Status: {response.status_code})", response.text[:200])
            return False
    
    return True

def run_all_tests():
    """Run all tests in the specified order"""
    print(f"\n🚀 STARTING SERVICE CONDOS BACKEND TESTS")
    print(f"📡 Base URL: {BASE_URL}")
    print(f"⏰ Test started at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    
    test_results = []
    
    # Test 1: Provider Registration
    test_results.append(("Provider Registration", test_provider_registration()))
    
    # Test 2: Provider Login
    test_results.append(("Provider Login", test_provider_login()))
    
    # Test 3: Profile Verification
    test_results.append(("Profile Verification (/me)", test_profile_verification()))
    
    # Test 4: Toggle Disponibilidade
    test_results.append(("Toggle Disponibilidade", test_toggle_disponibilidade()))
    
    # Test 5: Toggle No Condominio
    test_results.append(("Toggle No Condominio", test_toggle_no_condominio()))
    
    # Test 6: Gallery CRUD
    test_results.append(("Gallery CRUD", test_gallery_crud()))
    
    # Test 7: Services CRUD
    test_results.append(("Services CRUD", test_services_crud()))
    
    # Test 8: Posts CRUD
    test_results.append(("Posts CRUD", test_posts_crud()))
    
    # Summary
    print(f"\n{'='*60}")
    print(f"📊 TEST SUMMARY")
    print(f"{'='*60}")
    
    passed = 0
    failed = 0
    
    for test_name, result in test_results:
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"{status}: {test_name}")
        if result:
            passed += 1
        else:
            failed += 1
    
    print(f"\n📈 RESULTS: {passed} passed, {failed} failed out of {len(test_results)} tests")
    print(f"⏰ Test completed at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    
    if failed > 0:
        print(f"\n⚠️  CRITICAL ISSUES FOUND: {failed} tests failed")
        print("🔍 Check the detailed logs above for specific error messages")
    else:
        print(f"\n🎉 ALL TESTS PASSED! Backend is working correctly.")

if __name__ == "__main__":
    run_all_tests()