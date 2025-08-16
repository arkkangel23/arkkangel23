import requests
import sys
import json
from datetime import datetime

class TalavarteriaAPITester:
    def __init__(self, base_url="https://artesania-cuero.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.session = requests.Session()

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = self.session.get(url, headers=test_headers)
            elif method == 'POST':
                response = self.session.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = self.session.put(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = self.session.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    if isinstance(response_data, list):
                        print(f"   Response: List with {len(response_data)} items")
                    elif isinstance(response_data, dict):
                        print(f"   Response keys: {list(response_data.keys())}")
                except:
                    print(f"   Response: {response.text[:100]}...")
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text[:200]}...")

            return success, response.json() if response.text and response.status_code < 500 else {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_admin_login(self):
        """Test admin login and get token"""
        print("\n" + "="*50)
        print("TESTING ADMIN AUTHENTICATION")
        print("="*50)
        
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "api/admin/login",
            200,
            data={"username": "admin", "password": "admin123"}
        )
        if success and 'access_token' in response:
            self.token = response['access_token']
            print(f"✅ Token obtained: {self.token[:20]}...")
            return True
        return False

    def test_public_endpoints(self):
        """Test all public endpoints"""
        print("\n" + "="*50)
        print("TESTING PUBLIC ENDPOINTS")
        print("="*50)
        
        # Test random products
        success, products = self.run_test(
            "Get Random Products",
            "GET",
            "api/products/random?limit=6",
            200
        )
        
        product_id = None
        if success and products and len(products) > 0:
            product_id = products[0].get('id')
            print(f"   Found {len(products)} products")
            print(f"   Sample product: {products[0].get('title', 'No title')}")
        
        # Test all products
        self.run_test(
            "Get All Products",
            "GET",
            "api/products",
            200
        )
        
        # Test specific product if we have an ID
        if product_id:
            self.run_test(
                "Get Specific Product",
                "GET",
                f"api/products/{product_id}",
                200
            )
        
        # Test categories
        success, categories = self.run_test(
            "Get Categories",
            "GET",
            "api/categories",
            200
        )
        
        # Test categories tree
        success, tree = self.run_test(
            "Get Categories Tree",
            "GET",
            "api/categories/tree",
            200
        )
        
        if success and tree:
            print(f"   Found {len(tree)} root categories")
            for cat in tree:
                print(f"   - {cat.get('name', 'Unknown')}")
        
        # Test products by category if we have categories
        if success and tree and len(tree) > 0:
            category_id = tree[0].get('id')
            if category_id:
                self.run_test(
                    "Get Products by Category",
                    "GET",
                    f"api/products?category_id={category_id}",
                    200
                )

    def test_admin_endpoints(self):
        """Test admin-protected endpoints"""
        if not self.token:
            print("\n❌ No admin token available, skipping admin tests")
            return
            
        print("\n" + "="*50)
        print("TESTING ADMIN ENDPOINTS")
        print("="*50)
        
        # Test get admins
        self.run_test(
            "Get Admins",
            "GET",
            "api/admin/admins",
            200
        )
        
        # Test creating a product
        test_product = {
            "title": "Test Product",
            "description": "This is a test product created by automated testing",
            "price": 25.99,
            "images": ["https://example.com/test-image.jpg"],
            "category_id": None
        }
        
        success, created_product = self.run_test(
            "Create Product",
            "POST",
            "api/admin/products",
            201,
            data=test_product
        )
        
        created_product_id = None
        if success and created_product:
            created_product_id = created_product.get('id')
            print(f"   Created product ID: {created_product_id}")
        
        # Test updating the created product
        if created_product_id:
            updated_product = test_product.copy()
            updated_product['title'] = "Updated Test Product"
            updated_product['price'] = 29.99
            
            self.run_test(
                "Update Product",
                "PUT",
                f"api/admin/products/{created_product_id}",
                200,
                data=updated_product
            )
        
        # Test creating a category
        test_category = {
            "name": "Test Category",
            "parent_id": None,
            "level": 1
        }
        
        success, created_category = self.run_test(
            "Create Category",
            "POST",
            "api/admin/categories",
            201,
            data=test_category
        )
        
        created_category_id = None
        if success and created_category:
            created_category_id = created_category.get('id')
            print(f"   Created category ID: {created_category_id}")
        
        # Clean up - delete created items
        if created_product_id:
            self.run_test(
                "Delete Test Product",
                "DELETE",
                f"api/admin/products/{created_product_id}",
                200
            )
        
        if created_category_id:
            self.run_test(
                "Delete Test Category",
                "DELETE",
                f"api/admin/categories/{created_category_id}",
                200
            )

    def test_error_cases(self):
        """Test error handling"""
        print("\n" + "="*50)
        print("TESTING ERROR CASES")
        print("="*50)
        
        # Test non-existent product
        self.run_test(
            "Get Non-existent Product",
            "GET",
            "api/products/non-existent-id",
            404
        )
        
        # Test invalid admin login
        self.run_test(
            "Invalid Admin Login",
            "POST",
            "api/admin/login",
            401,
            data={"username": "wrong", "password": "wrong"}
        )
        
        # Test admin endpoint without token
        old_token = self.token
        self.token = None
        self.run_test(
            "Admin Endpoint Without Token",
            "GET",
            "api/admin/admins",
            401
        )
        self.token = old_token

def main():
    print("🚀 Starting Talavartería Díaz API Tests")
    print("="*60)
    
    # Setup
    tester = TalavarteriaAPITester()
    
    # Run all tests
    try:
        # Test public endpoints first
        tester.test_public_endpoints()
        
        # Test admin authentication
        if tester.test_admin_login():
            # Test admin endpoints
            tester.test_admin_endpoints()
        
        # Test error cases
        tester.test_error_cases()
        
    except Exception as e:
        print(f"\n💥 Unexpected error during testing: {str(e)}")
    
    # Print final results
    print("\n" + "="*60)
    print("📊 FINAL TEST RESULTS")
    print("="*60)
    print(f"Tests run: {tester.tests_run}")
    print(f"Tests passed: {tester.tests_passed}")
    print(f"Tests failed: {tester.tests_run - tester.tests_passed}")
    print(f"Success rate: {(tester.tests_passed/tester.tests_run*100):.1f}%")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print("⚠️  Some tests failed. Check the output above for details.")
        return 1

if __name__ == "__main__":
    sys.exit(main())