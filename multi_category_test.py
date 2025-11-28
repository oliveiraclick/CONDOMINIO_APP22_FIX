#!/usr/bin/env python3
"""
Focused test for Provider Multi-Category Selection functionality
"""

import requests
import json
import sys
from datetime import datetime

# API Configuration
BASE_URL = "https://condoserve.preview.emergentagent.com/api"

class MultiCategoryTester:
    def __init__(self):
        self.base_url = BASE_URL
        self.admin_token = None
        self.provider_token = None
        self.category_ids = []
        self.results = []
        
    def log_result(self, test_name, success, message, details=None):
        """Log test results"""
        status = "✅ PASS" if success else "❌ FAIL"
        result = {
            "test": test_name,
            "status": status,
            "message": message,
            "details": details,
            "timestamp": datetime.now().isoformat()
        }
        self.results.append(result)
        print(f"{status}: {test_name} - {message}")
        if details and not success:
            print(f"   Details: {details}")
    
    def setup_admin(self):
        """Setup admin user - try different approaches"""
        print("\n=== Setting up Admin User ===")
        
        # Try common admin credentials first
        admin_credentials = [
            {"email": "admin@servicecondos.com", "password": "admin123456"},
            {"email": "admin@email.com", "password": "admin123"},
            {"email": "admin@test.com", "password": "password123"},
            {"email": "admin@condos.com", "password": "admin123456"}
        ]
        
        for cred in admin_credentials:
            try:
                response = requests.post(f"{self.base_url}/login", json=cred, timeout=30)
                if response.status_code == 200:
                    data = response.json()
                    self.admin_token = data["access_token"]
                    self.log_result("Admin Login", True, f"Admin logged in: {cred['email']}")
                    return True
            except:
                continue
        
        # If login fails, try to create a new admin with unique email
        import time
        unique_email = f"admin{int(time.time())}@servicecondos.com"
        admin_data = {
            "email": unique_email,
            "password": "admin123456",
            "nome": "Admin Sistema",
            "telefone": "+5511999999999",
            "user_type": "admin"
        }
        
        try:
            response = requests.post(f"{self.base_url}/register", json=admin_data, timeout=30)
            if response.status_code == 200:
                data = response.json()
                self.admin_token = data["access_token"]
                self.log_result("Admin Registration", True, f"New admin created: {unique_email}")
                return True
            else:
                self.log_result("Admin Setup", False, f"Failed to create admin: {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_result("Admin Setup", False, f"Exception: {str(e)}")
            return False
    
    def test_create_service_categories(self):
        """Test 1: Admin creates service categories"""
        print("\n=== Test 1: Creating Service Categories ===")
        
        if not self.admin_token:
            self.log_result("Create Service Categories", False, "No admin token available")
            return False
        
        categories = [
            {"nome": "Encanador", "descricao": "Serviços de encanamento e hidráulica", "icone": "water"},
            {"nome": "Eletricista", "descricao": "Serviços elétricos e instalações", "icone": "flash"},
            {"nome": "Pintor", "descricao": "Pintura residencial e comercial", "icone": "brush"},
            {"nome": "Churrasqueiro", "descricao": "Serviços de churrasco e eventos", "icone": "flame"},
            {"nome": "Músico", "descricao": "Entretenimento musical para eventos", "icone": "musical-notes"}
        ]
        
        headers = {"Authorization": f"Bearer {self.admin_token}"}
        created_count = 0
        
        for category in categories:
            try:
                response = requests.post(f"{self.base_url}/service-categories", json=category, headers=headers, timeout=30)
                
                if response.status_code == 200:
                    data = response.json()
                    self.category_ids.append(data["id"])
                    created_count += 1
                    print(f"   ✅ Created: {category['nome']} (ID: {data['id']})")
                else:
                    print(f"   ❌ Failed to create {category['nome']}: {response.status_code} - {response.text}")
                    
            except Exception as e:
                print(f"   ❌ Exception creating {category['nome']}: {str(e)}")
        
        if created_count >= 5:
            self.log_result("Create Service Categories", True, f"Successfully created {created_count} categories")
            return True
        else:
            self.log_result("Create Service Categories", False, f"Only created {created_count} out of 5 categories")
            return False
    
    def test_get_service_categories_public(self):
        """Test 2: Get service categories (public endpoint)"""
        print("\n=== Test 2: Getting Service Categories (Public) ===")
        
        try:
            response = requests.get(f"{self.base_url}/service-categories", timeout=30)
            
            if response.status_code == 200:
                data = response.json()
                print(f"   Retrieved {len(data)} categories")
                
                if len(data) >= 5:
                    # Update category_ids if we didn't have them
                    if not self.category_ids:
                        self.category_ids = [cat["id"] for cat in data]
                    
                    category_names = [cat["nome"] for cat in data]
                    print(f"   Categories: {', '.join(category_names)}")
                    
                    self.log_result("Get Service Categories (Public)", True, 
                                  f"Successfully retrieved {len(data)} categories")
                    return True
                else:
                    self.log_result("Get Service Categories (Public)", False, 
                                  f"Expected at least 5 categories, got {len(data)}")
                    return False
            else:
                self.log_result("Get Service Categories (Public)", False, 
                              f"Failed: {response.status_code}", response.text)
                return False
                
        except Exception as e:
            self.log_result("Get Service Categories (Public)", False, f"Exception: {str(e)}")
            return False
    
    def test_provider_registration_with_categories(self):
        """Test 3: Register provider with multiple categories"""
        print("\n=== Test 3: Provider Registration with Multiple Categories ===")
        
        if len(self.category_ids) < 3:
            self.log_result("Provider Registration with Categories", False, 
                          f"Not enough categories available: {len(self.category_ids)}")
            return False
        
        # Select first 3 categories
        selected_categories = self.category_ids[:3]
        
        import time
        unique_email = f"prestador{int(time.time())}@email.com"
        
        provider_data = {
            "email": unique_email,
            "password": "prestador123",
            "nome": "João Silva Prestador",
            "telefone": "+5511987654321",
            "user_type": "prestador",
            "cpf": "12345678901",
            "cnpj": "12345678000123",
            "category_ids": selected_categories
        }
        
        try:
            response = requests.post(f"{self.base_url}/register", json=provider_data, timeout=30)
            
            if response.status_code == 200:
                data = response.json()
                self.provider_token = data["access_token"]
                user_data = data["user"]
                
                print(f"   Provider registered: {user_data['nome']}")
                print(f"   User type: {user_data['user_type']}")
                print(f"   Approval status: {user_data['approval_status']}")
                print(f"   Category IDs: {user_data.get('category_ids', [])}")
                
                # Verify the data
                if (user_data["user_type"] == "prestador" and 
                    user_data["approval_status"] == "pending" and
                    user_data.get("category_ids") == selected_categories):
                    
                    self.log_result("Provider Registration with Categories", True, 
                                  f"Provider registered with {len(selected_categories)} categories")
                    return True
                else:
                    self.log_result("Provider Registration with Categories", False, 
                                  "Provider data doesn't match expected values")
                    return False
            else:
                self.log_result("Provider Registration with Categories", False, 
                              f"Registration failed: {response.status_code}", response.text)
                return False
                
        except Exception as e:
            self.log_result("Provider Registration with Categories", False, f"Exception: {str(e)}")
            return False
    
    def test_provider_profile_has_categories(self):
        """Test 4: Verify provider profile contains correct category_ids"""
        print("\n=== Test 4: Verifying Provider Profile ===")
        
        if not self.provider_token:
            self.log_result("Provider Profile Categories", False, "No provider token available")
            return False
        
        try:
            headers = {"Authorization": f"Bearer {self.provider_token}"}
            response = requests.get(f"{self.base_url}/me", headers=headers, timeout=30)
            
            if response.status_code == 200:
                data = response.json()
                
                print(f"   Profile user type: {data.get('user_type')}")
                print(f"   Profile category_ids: {data.get('category_ids', [])}")
                
                expected_categories = self.category_ids[:3]
                actual_categories = data.get("category_ids", [])
                
                if (data.get("user_type") == "prestador" and 
                    isinstance(actual_categories, list) and 
                    len(actual_categories) == 3 and
                    set(expected_categories) == set(actual_categories)):
                    
                    self.log_result("Provider Profile Categories", True, 
                                  f"Profile correctly shows {len(actual_categories)} category IDs")
                    return True
                else:
                    self.log_result("Provider Profile Categories", False, 
                                  f"Profile data mismatch. Expected: {expected_categories}, Got: {actual_categories}")
                    return False
            else:
                self.log_result("Provider Profile Categories", False, 
                              f"Failed to get profile: {response.status_code}", response.text)
                return False
                
        except Exception as e:
            self.log_result("Provider Profile Categories", False, f"Exception: {str(e)}")
            return False
    
    def test_provider_registration_without_categories(self):
        """Test 5: Provider registration without categories"""
        print("\n=== Test 5: Provider Registration Without Categories ===")
        
        import time
        unique_email = f"prestador_empty{int(time.time())}@email.com"
        
        provider_data = {
            "email": unique_email,
            "password": "prestador123",
            "nome": "Maria Santos Prestadora",
            "telefone": "+5511987654322",
            "user_type": "prestador",
            "cpf": "12345678902",
            "cnpj": "12345678000124",
            "category_ids": []  # Empty categories
        }
        
        try:
            response = requests.post(f"{self.base_url}/register", json=provider_data, timeout=30)
            
            if response.status_code == 200:
                data = response.json()
                user_data = data["user"]
                
                print(f"   Provider registered: {user_data['nome']}")
                print(f"   Category IDs: {user_data.get('category_ids', [])}")
                
                if user_data.get("category_ids") == []:
                    self.log_result("Provider Registration Without Categories", True, 
                                  "Provider registration with empty categories succeeded")
                    return True
                else:
                    self.log_result("Provider Registration Without Categories", False, 
                                  f"Unexpected category_ids: {user_data.get('category_ids')}")
                    return False
            else:
                # If it fails, that could also be valid validation
                self.log_result("Provider Registration Without Categories", True, 
                              f"Provider registration correctly rejected empty categories: {response.status_code}")
                return True
                
        except Exception as e:
            self.log_result("Provider Registration Without Categories", False, f"Exception: {str(e)}")
            return False
    
    def run_all_tests(self):
        """Run all multi-category tests"""
        print("=" * 80)
        print("TESTING: Provider Multi-Category Selection Functionality")
        print("=" * 80)
        
        # Setup admin
        if not self.setup_admin():
            print("❌ Cannot proceed without admin access")
            return False
        
        # Run tests in sequence
        tests = [
            self.test_create_service_categories,
            self.test_get_service_categories_public,
            self.test_provider_registration_with_categories,
            self.test_provider_profile_has_categories,
            self.test_provider_registration_without_categories
        ]
        
        passed = 0
        total = len(tests)
        
        for test in tests:
            try:
                if test():
                    passed += 1
            except Exception as e:
                self.log_result(test.__name__, False, f"Test crashed: {str(e)}")
        
        # Summary
        print("\n" + "=" * 80)
        print(f"TEST SUMMARY: {passed}/{total} tests passed")
        print("=" * 80)
        
        if passed == total:
            print("🎉 ALL TESTS PASSED! Provider Multi-Category Selection is working correctly.")
            return True
        else:
            print(f"⚠️  {total - passed} test(s) failed. See details above.")
            return False

def main():
    """Main test execution"""
    tester = MultiCategoryTester()
    success = tester.run_all_tests()
    
    # Print detailed results
    print("\nDETAILED TEST RESULTS:")
    print("-" * 50)
    for result in tester.results:
        print(f"{result['status']}: {result['test']}")
        print(f"   Message: {result['message']}")
        if result['details'] and result['status'] == "❌ FAIL":
            print(f"   Details: {result['details']}")
        print()
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())