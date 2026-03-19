import requests
import sys
import json
from datetime import datetime

class ZenFinanceAPITester:
    def __init__(self, base_url="https://vendor-analytics-14.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.sample_file_url = "https://customer-assets.emergentagent.com/job_vendor-analytics-14/artifacts/ox3auz9d_OpTransactionHistory19-03-2026.numbers"

    def run_test(self, name, method, endpoint, expected_status, data=None, files=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}" if endpoint else self.api_url
        headers = {}
        
        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                if files:
                    response = requests.post(url, files=files, timeout=60)
                else:
                    headers['Content-Type'] = 'application/json'
                    response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'PUT':
                headers['Content-Type'] = 'application/json'
                response = requests.put(url, json=data, headers=headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=30)

            print(f"Response Status: {response.status_code}")
            
            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                
                # Try to parse response as JSON
                try:
                    response_data = response.json()
                    if response_data:
                        print(f"Response preview: {json.dumps(response_data, indent=2)[:200]}...")
                    return True, response_data
                except:
                    return True, response.text[:200] if response.text else {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"Error details: {error_detail}")
                except:
                    print(f"Error response: {response.text[:200]}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Exception: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test the root API endpoint"""
        success, response = self.run_test(
            "Root API Endpoint",
            "GET",
            "",
            200
        )
        return success

    def test_analytics_empty(self):
        """Test analytics endpoint with no data"""
        success, response = self.run_test(
            "Analytics (Empty State)",
            "GET", 
            "analytics",
            200
        )
        if success:
            print(f"Empty analytics response: {response}")
        return success

    def test_transactions_empty(self):
        """Test transactions endpoint with no data"""
        success, response = self.run_test(
            "Transactions (Empty State)",
            "GET",
            "transactions",
            200
        )
        if success:
            print(f"Empty transactions response: {response}")
        return success

    def download_sample_file(self):
        """Download the sample .numbers file"""
        try:
            print(f"\n📥 Downloading sample file from: {self.sample_file_url}")
            response = requests.get(self.sample_file_url, timeout=30)
            if response.status_code == 200:
                print(f"✅ Sample file downloaded successfully ({len(response.content)} bytes)")
                return response.content
            else:
                print(f"❌ Failed to download sample file - Status: {response.status_code}")
                return None
        except Exception as e:
            print(f"❌ Error downloading sample file: {str(e)}")
            return None

    def test_file_upload(self):
        """Test file upload functionality"""
        sample_file_content = self.download_sample_file()
        if not sample_file_content:
            print("❌ Cannot test upload without sample file")
            return False

        files = {
            'file': ('sample_statement.numbers', sample_file_content, 'application/octet-stream')
        }
        
        success, response = self.run_test(
            "File Upload (.numbers)",
            "POST",
            "upload",
            200,
            files=files
        )
        
        if success and response:
            self.transactions_count = response.get('transactions_count', 0)
            print(f"✅ Uploaded {self.transactions_count} transactions")
        
        return success

    def test_analytics_with_data(self):
        """Test analytics endpoint after uploading data"""
        success, response = self.run_test(
            "Analytics (With Data)",
            "GET",
            "analytics",
            200
        )
        
        if success and response:
            print(f"Total expenses: ₹{response.get('total_expenses', 0)}")
            print(f"Total transactions: {response.get('total_transactions', 0)}")
            print(f"Categories found: {len(response.get('category_breakdown', []))}")
            print(f"Monthly trends: {len(response.get('monthly_trends', []))}")
            print(f"Top vendors: {len(response.get('top_vendors', []))}")
        
        return success

    def test_transactions_with_data(self):
        """Test transactions endpoint after uploading data"""
        success, response = self.run_test(
            "Transactions (With Data)",
            "GET",
            "transactions?limit=10",
            200
        )
        
        if success and response:
            print(f"Retrieved {len(response)} transactions")
            if response:
                print(f"First transaction vendor: {response[0].get('vendor', 'N/A')}")
                print(f"First transaction category: {response[0].get('category', 'N/A')}")
        
        return success

    def test_ai_categorization(self):
        """Test AI categorization functionality"""
        print(f"\n🤖 Testing AI Categorization (this may take 10-15 seconds)...")
        success, response = self.run_test(
            "AI Categorization",
            "POST",
            "categorize",
            200
        )
        
        if success and response:
            categorized_count = response.get('categorized_count', 0)
            print(f"✅ AI categorized {categorized_count} transactions")
        
        return success

    def test_categories_endpoint(self):
        """Test categories endpoint"""
        success, response = self.run_test(
            "Categories Endpoint",
            "GET",
            "categories",
            200
        )
        return success

    def test_create_category(self):
        """Test creating a new category"""
        category_data = {
            "name": "Test Category",
            "color": "#FF5733",
            "icon": "TestIcon"
        }
        
        success, response = self.run_test(
            "Create Category",
            "POST",
            "categories",
            200,
            data=category_data
        )
        return success

def main():
    print("🚀 Starting ZenFinance Backend API Testing...")
    tester = ZenFinanceAPITester()
    
    # Test sequence
    tests = [
        ("Root Endpoint", tester.test_root_endpoint),
        ("Analytics (Empty)", tester.test_analytics_empty),
        ("Transactions (Empty)", tester.test_transactions_empty),
        ("Categories", tester.test_categories_endpoint),
        ("Create Category", tester.test_create_category),
        ("File Upload", tester.test_file_upload),
        ("Analytics (With Data)", tester.test_analytics_with_data),
        ("Transactions (With Data)", tester.test_transactions_with_data),
        ("AI Categorization", tester.test_ai_categorization),
    ]
    
    print(f"\n📋 Running {len(tests)} test scenarios...")
    
    # Run all tests
    for test_name, test_func in tests:
        try:
            test_func()
        except Exception as e:
            print(f"❌ {test_name} failed with exception: {str(e)}")
    
    # Print final results
    print(f"\n📊 Test Results:")
    print(f"Tests Run: {tester.tests_run}")
    print(f"Tests Passed: {tester.tests_passed}")
    print(f"Success Rate: {(tester.tests_passed / tester.tests_run * 100):.1f}%")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed! Backend is working correctly.")
        return 0
    else:
        print("⚠️  Some tests failed. Check the details above.")
        return 1

if __name__ == "__main__":
    sys.exit(main())