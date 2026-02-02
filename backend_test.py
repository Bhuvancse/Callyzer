import requests
import sys
import json
from datetime import datetime, timedelta

class CallyzerAPITester:
    def __init__(self, base_url="https://voiceflow-app-3.preview.emergentagent.com"):
        self.base_url = base_url
        self.admin_token = None
        self.user_token = None
        self.admin_user_id = None
        self.regular_user_id = None
        self.team_id = None
        self.call_id = None
        self.lead_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None, params=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json() if response.content else {}
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Response: {response.text}")
                self.failed_tests.append({
                    "test": name,
                    "expected": expected_status,
                    "actual": response.status_code,
                    "endpoint": endpoint
                })
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.failed_tests.append({
                "test": name,
                "error": str(e),
                "endpoint": endpoint
            })
            return False, {}

    def test_auth_register_admin(self):
        """Test admin user registration"""
        success, response = self.run_test(
            "Register Admin User",
            "POST",
            "auth/register",
            200,
            data={
                "email": "admin@test.com",
                "password": "admin123",
                "name": "Admin User",
                "role": "admin"
            }
        )
        if success and 'access_token' in response:
            self.admin_token = response['access_token']
            self.admin_user_id = response['user']['id']
            return True
        return False

    def test_auth_register_user(self):
        """Test regular user registration"""
        success, response = self.run_test(
            "Register Regular User",
            "POST",
            "auth/register",
            200,
            data={
                "email": "user@test.com",
                "password": "user123",
                "name": "Regular User",
                "role": "user"
            }
        )
        if success and 'access_token' in response:
            self.user_token = response['access_token']
            self.regular_user_id = response['user']['id']
            return True
        return False

    def test_auth_login_admin(self):
        """Test admin login"""
        success, response = self.run_test(
            "Login Admin",
            "POST",
            "auth/login",
            200,
            data={
                "email": "admin@test.com",
                "password": "admin123"
            }
        )
        if success and 'access_token' in response:
            self.admin_token = response['access_token']
            return True
        return False

    def test_auth_login_invalid(self):
        """Test login with invalid credentials"""
        success, _ = self.run_test(
            "Login Invalid Credentials",
            "POST",
            "auth/login",
            401,
            data={
                "email": "admin@test.com",
                "password": "wrongpassword"
            }
        )
        return success

    def test_auth_me(self):
        """Test get current user"""
        success, _ = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200,
            token=self.admin_token
        )
        return success

    def test_teams_create(self):
        """Test team creation"""
        success, response = self.run_test(
            "Create Team",
            "POST",
            "teams",
            200,
            data={
                "name": "Test Sales Team",
                "description": "Our test sales team"
            },
            token=self.admin_token
        )
        if success and 'id' in response:
            self.team_id = response['id']
            return True
        return False

    def test_teams_get(self):
        """Test get teams"""
        success, _ = self.run_test(
            "Get Teams",
            "GET",
            "teams",
            200,
            token=self.admin_token
        )
        return success

    def test_teams_add_member(self):
        """Test adding team member"""
        if not self.team_id:
            return False
        success, _ = self.run_test(
            "Add Team Member",
            "POST",
            f"teams/{self.team_id}/members",
            200,
            data={"user_email": "user@test.com"},
            token=self.admin_token
        )
        return success

    def test_teams_get_members(self):
        """Test get team members"""
        if not self.team_id:
            return False
        success, _ = self.run_test(
            "Get Team Members",
            "GET",
            f"teams/{self.team_id}/members",
            200,
            token=self.admin_token
        )
        return success

    def test_calls_create(self):
        """Test call creation"""
        success, response = self.run_test(
            "Create Call",
            "POST",
            "calls",
            200,
            data={
                "contact_name": "John Doe",
                "contact_number": "+1234567890",
                "call_type": "outgoing",
                "duration": 120,
                "notes": "Test call"
            },
            token=self.admin_token
        )
        if success and 'id' in response:
            self.call_id = response['id']
            return True
        return False

    def test_calls_get_all(self):
        """Test get all calls"""
        success, _ = self.run_test(
            "Get All Calls",
            "GET",
            "calls",
            200,
            token=self.admin_token
        )
        return success

    def test_calls_filter_by_type(self):
        """Test filter calls by type"""
        success, _ = self.run_test(
            "Filter Calls by Type",
            "GET",
            "calls",
            200,
            token=self.admin_token,
            params={"call_type": "outgoing"}
        )
        return success

    def test_calls_delete(self):
        """Test call deletion"""
        if not self.call_id:
            return False
        success, _ = self.run_test(
            "Delete Call",
            "DELETE",
            f"calls/{self.call_id}",
            200,
            token=self.admin_token
        )
        return success

    def test_leads_create(self):
        """Test lead creation"""
        success, response = self.run_test(
            "Create Lead",
            "POST",
            "leads",
            200,
            data={
                "name": "Jane Smith",
                "email": "jane@example.com",
                "phone": "+1987654321",
                "company": "Test Corp",
                "status": "new",
                "notes": "Potential customer"
            },
            token=self.admin_token
        )
        if success and 'id' in response:
            self.lead_id = response['id']
            return True
        return False

    def test_leads_get_all(self):
        """Test get all leads"""
        success, _ = self.run_test(
            "Get All Leads",
            "GET",
            "leads",
            200,
            token=self.admin_token
        )
        return success

    def test_leads_get_by_id(self):
        """Test get lead by ID"""
        if not self.lead_id:
            return False
        success, _ = self.run_test(
            "Get Lead by ID",
            "GET",
            f"leads/{self.lead_id}",
            200,
            token=self.admin_token
        )
        return success

    def test_leads_update(self):
        """Test lead update"""
        if not self.lead_id:
            return False
        success, _ = self.run_test(
            "Update Lead",
            "PUT",
            f"leads/{self.lead_id}",
            200,
            data={
                "name": "Jane Smith Updated",
                "email": "jane.updated@example.com",
                "phone": "+1987654321",
                "company": "Test Corp Updated",
                "status": "contacted",
                "notes": "Updated notes"
            },
            token=self.admin_token
        )
        return success

    def test_leads_filter_by_status(self):
        """Test filter leads by status"""
        success, _ = self.run_test(
            "Filter Leads by Status",
            "GET",
            "leads",
            200,
            token=self.admin_token,
            params={"status": "new"}
        )
        return success

    def test_analytics_dashboard(self):
        """Test dashboard analytics"""
        success, _ = self.run_test(
            "Get Dashboard Stats",
            "GET",
            "analytics/dashboard",
            200,
            token=self.admin_token
        )
        return success

    def test_analytics_chart(self):
        """Test chart analytics"""
        success, _ = self.run_test(
            "Get Chart Data",
            "GET",
            "analytics/chart",
            200,
            token=self.admin_token,
            params={"days": 7}
        )
        return success

    def test_analytics_top_callers(self):
        """Test top callers analytics"""
        success, _ = self.run_test(
            "Get Top Callers",
            "GET",
            "analytics/top-callers",
            200,
            token=self.admin_token
        )
        return success

    def test_analytics_employee_performance(self):
        """Test employee performance analytics"""
        success, _ = self.run_test(
            "Get Employee Performance",
            "GET",
            "analytics/employee-performance",
            200,
            token=self.admin_token
        )
        return success

    def test_export_calls_csv(self):
        """Test calls CSV export"""
        success, _ = self.run_test(
            "Export Calls CSV",
            "GET",
            "export/calls/csv",
            200,
            token=self.admin_token
        )
        return success

    def test_export_leads_csv(self):
        """Test leads CSV export"""
        success, _ = self.run_test(
            "Export Leads CSV",
            "GET",
            "export/leads/csv",
            200,
            token=self.admin_token
        )
        return success

def main():
    print("🚀 Starting Callyzer API Testing...")
    tester = CallyzerAPITester()

    # Test sequence
    test_sequence = [
        # Auth tests
        ("Auth Registration (Admin)", tester.test_auth_register_admin),
        ("Auth Registration (User)", tester.test_auth_register_user),
        ("Auth Login (Admin)", tester.test_auth_login_admin),
        ("Auth Login (Invalid)", tester.test_auth_login_invalid),
        ("Auth Get Profile", tester.test_auth_me),
        
        # Team tests
        ("Team Creation", tester.test_teams_create),
        ("Team Get All", tester.test_teams_get),
        ("Team Add Member", tester.test_teams_add_member),
        ("Team Get Members", tester.test_teams_get_members),
        
        # Call tests
        ("Call Creation", tester.test_calls_create),
        ("Call Get All", tester.test_calls_get_all),
        ("Call Filter by Type", tester.test_calls_filter_by_type),
        ("Call Delete", tester.test_calls_delete),
        
        # Lead tests
        ("Lead Creation", tester.test_leads_create),
        ("Lead Get All", tester.test_leads_get_all),
        ("Lead Get by ID", tester.test_leads_get_by_id),
        ("Lead Update", tester.test_leads_update),
        ("Lead Filter by Status", tester.test_leads_filter_by_status),
        
        # Analytics tests
        ("Analytics Dashboard", tester.test_analytics_dashboard),
        ("Analytics Chart", tester.test_analytics_chart),
        ("Analytics Top Callers", tester.test_analytics_top_callers),
        ("Analytics Employee Performance", tester.test_analytics_employee_performance),
        
        # Export tests
        ("Export Calls CSV", tester.test_export_calls_csv),
        ("Export Leads CSV", tester.test_export_leads_csv),
    ]

    # Run all tests
    for test_name, test_func in test_sequence:
        try:
            test_func()
        except Exception as e:
            print(f"❌ {test_name} - Exception: {str(e)}")
            tester.failed_tests.append({
                "test": test_name,
                "error": str(e)
            })

    # Print results
    print(f"\n📊 Test Results:")
    print(f"Tests Run: {tester.tests_run}")
    print(f"Tests Passed: {tester.tests_passed}")
    print(f"Tests Failed: {len(tester.failed_tests)}")
    print(f"Success Rate: {(tester.tests_passed / tester.tests_run * 100):.1f}%")

    if tester.failed_tests:
        print(f"\n❌ Failed Tests:")
        for failure in tester.failed_tests:
            print(f"  - {failure.get('test', 'Unknown')}: {failure.get('error', failure.get('actual', 'Unknown error'))}")

    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())