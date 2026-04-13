import urllib.request
import urllib.parse
import urllib.error
import json
import traceback
import sys
import uuid
import time

BASE_URL = "http://127.0.0.1:8000"

def http_request(method, url, data=None, token=None, urlencoded=False):
    headers = {"Authorization": f"Bearer {token}"} if token else {}
    
    if data and not urlencoded:
        data = json.dumps(data).encode('utf-8')
        headers["Content-Type"] = "application/json"
    elif data and urlencoded:
        data = urllib.parse.urlencode(data).encode('utf-8')
        headers["Content-Type"] = "application/x-www-form-urlencoded"
        
    req = urllib.request.Request(f"{BASE_URL}{url}", data=data, headers=headers, method=method)
    
    try:
        with urllib.request.urlopen(req) as response:
            return response.status, json.loads(response.read().decode())
    except urllib.error.HTTPError as e:
        body = e.read().decode()
        try:
            body = json.loads(body)
        except Exception:
            pass
        return e.code, body

def run_audit():
    rnd = str(uuid.uuid4())[:8]
    print(f"Starting FULL E2E Audit with prefix: {rnd}...")
    try:
        # 1. AUTHENTICATION
        print("\n--- 1. Authentication ---")
        admin_data = {"name": "Admin", "email": f"admin_{rnd}@example.com", "password": "pass", "role": "admin"}
        status, res = http_request("POST", "/auth/register", admin_data)
        if status != 201: raise Exception(f"Admin Registration: {res}")
        status, res = http_request("POST", "/auth/login", {"username": f"admin_{rnd}@example.com", "password": "pass"}, urlencoded=True)
        admin_token = res["access_token"]
        print("✅ Admin authenticated")

        worker_data = {"name": "Worker 1", "email": f"worker1_{rnd}@example.com", "password": "pass", "role": "worker"}
        http_request("POST", "/auth/register", worker_data)
        status, res = http_request("POST", "/auth/login", {"username": f"worker1_{rnd}@example.com", "password": "pass"}, urlencoded=True)
        worker_token = res["access_token"]
        status, res = http_request("GET", "/auth/me", token=worker_token)
        worker_id = res["id"]
        print("✅ Worker authenticated")

        cust_data = {"name": "Customer", "email": f"cust_{rnd}@example.com", "password": "pass", "role": "customer"}
        http_request("POST", "/auth/register", cust_data)
        status, res = http_request("POST", "/auth/login", {"username": f"cust_{rnd}@example.com", "password": "pass"}, urlencoded=True)
        cust_token = res["access_token"]
        print("✅ Customer authenticated")

        # 2. SETUP
        print("\n--- 2. Setup (Store & Product) ---")
        store_data = {"name": f"Smart Store {rnd}", "address": "123 Main St", "pincode": "10001", "latitude": 40.7, "longitude": -74.0, "manager_id": worker_id}
        status, res = http_request("POST", "/stores/", store_data, token=admin_token)
        if status != 201: raise Exception(f"Store creation failed: {res}")
        store_id = res["id"]
        print(f"✅ Store ready. ID: {store_id}")

        prod_data = {"name": f"Apple {rnd}", "category": "Food"}
        status, res = http_request("POST", "/products/", prod_data, token=admin_token)
        if status != 201: raise Exception(f"Product creation failed: {res}")
        prod_id = res["id"]
        print(f"✅ Product ready. ID: {prod_id}")

        ts_data = {"store_id": store_id, "date": "2026-12-01", "start_time": "10:00:00", "end_time": "11:00:00", "capacity": 5}
        status, res = http_request("POST", f"/stores/{store_id}/timeslots", ts_data, token=admin_token)
        if status != 201: raise Exception(f"Timeslot failed: {res}")
        ts_id = res["id"]
        print(f"✅ Timeslot ready. ID: {ts_id}")

        inv_data = {"store_id": store_id, "product_id": prod_id, "price": 10.5, "stock_quantity": 20}
        status, res = http_request("POST", "/inventory/", inv_data, token=worker_token)
        if status != 201: raise Exception(f"Inventory failed: {res}")
        inv_id = res["id"]
        print(f"✅ Inventory ready. ID: {inv_id} (Stock=20)")

        # 3. CUSTOMER FLOW (Browse & Cart)
        print("\n--- 3. Customer Flow (Cart & Checkout) ---")
        status, stores = http_request("GET", "/stores/")
        if store_id not in [s["id"] for s in stores]: raise Exception("Store not listed")

        cart_data = {"store_id": store_id, "inventory_id": inv_id, "quantity": 2}
        status, res = http_request("POST", "/cart/add-item", cart_data, token=cust_token)
        if status not in (200, 201): raise Exception(f"Cart add failed: {res}")
        
        status, cart = http_request("GET", "/cart/", token=cust_token)
        if len(cart[0]["items"]) != 1: raise Exception("Cart invalid")

        checkout_data = {"store_id": store_id, "timeslot_id": ts_id}
        status, checkout = http_request("POST", "/orders/", checkout_data, token=cust_token)
        if status != 201: raise Exception(f"Checkout Failed: {checkout}")
        order_id = checkout["id"]
        print(f"✅ Order completed successfully! ID: {order_id}, Total: {checkout['total_price']}")

        # 4. VALIDATION CHECKS
        print("\n--- 4. Validation Checks ---")
        status, invs = http_request("GET", f"/inventory/store/{store_id}", token=cust_token)
        current_stock = next(i["stock_quantity"] for i in invs if i["id"] == inv_id)
        if current_stock != 18: raise Exception(f"Stock mismatch: {current_stock}")
        print("✅ Inventory stock strictly reduced (20 -> 18)")

        status, cart_after = http_request("GET", "/cart/", token=cust_token)
        if len(cart_after[0]["items"]) != 0: raise Exception("Cart was not cleared!")
        print("✅ Cart was appropriately cleared")

        # 5. WORKER FLOW
        print("\n--- 5. Worker Flow ---")
        status, queue = http_request("GET", "/worker/orders", token=worker_token)
        if order_id not in [o["id"] for o in queue]: raise Exception("Worker order queue failure")

        # Set ETA
        status, eta_res = http_request("PATCH", f"/worker/orders/{order_id}/eta", {"eta_minutes": 15}, token=worker_token)
        if eta_res["eta_minutes"] != 15: raise Exception("ETA patch failed")
        print("✅ Order ETA successfully patched to 15 mins")

        # Update status -> Preparing -> Ready
        status, res = http_request("PATCH", f"/worker/orders/{order_id}/status", {"status": "preparing"}, token=worker_token)
        if status != 200: raise Exception(f"Status->Preparing failed: {res}")
        
        status, res = http_request("PATCH", f"/worker/orders/{order_id}/status", {"status": "ready"}, token=worker_token)
        if status != 200: raise Exception(f"Status->Ready failed: {res}")
        print("✅ Transitions worked: Pending -> Preparing -> Ready")

        # 6. QR FLOW
        print("\n--- 6. QR Flow & Validation ---")
        status, qr_res = http_request("GET", f"/orders/{order_id}/qr", token=cust_token)
        if status != 200: raise Exception(f"Could not get customer QR code: {qr_res}")
        token_str = qr_res["token"]
        print(f"✅ QR Code generated: {token_str}")

        # Worker scans
        status, scan_res = http_request("POST", f"/worker/orders/{order_id}/verify-qr", {"token": token_str}, token=worker_token)
        if status != 200: raise Exception(f"Worker QR scan failed: {scan_res}")
        print("✅ Worker verified QR. Order picked up!")

        # 7. SECURITY CHECKS
        print("\n--- 7. Security Checks ---")
        status, dup_scan = http_request("POST", f"/worker/orders/{order_id}/verify-qr", {"token": token_str}, token=worker_token)
        if status != 400: raise Exception(f"Security fail: Double scan allowed? Code: {status}")
        print("✅ Rejected Double-Scan of Token")

        status, invalid_scan = http_request("POST", f"/worker/orders/{order_id}/verify-qr", {"token": "made_up_uuid"}, token=worker_token)
        if status != 404: raise Exception("Security fail: Fake token accepted")
        print("✅ Rejected Fake Token")

        # Worker 2 trying to verify Order 1
        worker2_data = {"name": "Worker 2", "email": f"worker2_{rnd}@example.com", "password": "pass", "role": "worker"}
        http_request("POST", "/auth/register", worker2_data)
        _, w2_res = http_request("POST", "/auth/login", {"username": f"worker2_{rnd}@example.com", "password": "pass"}, urlencoded=True)
        worker2_token = w2_res["access_token"]
        
        status, w2_scan = http_request("POST", f"/worker/orders/{order_id}/verify-qr", {"token": token_str}, token=worker2_token)
        if status not in (404, 403, 400): raise Exception(f"Security fail: Worker 2 verified store 1 order: {w2_scan}")
        print("✅ Rejected unauthorized worker cross-store scan")

        # 8. FINAL STATE
        print("\n--- 8. Final State Validations ---")
        status, detail = http_request("GET", f"/orders/{order_id}", token=cust_token)
        if detail["status"] != "picked": raise Exception(f"Order state was not fully closed: {detail['status']}")
        print("✅ Final Order status completely transitioned to 'Picked'")

        print("\n🎉 ALL TESTS PASSED! FULL END-TO-END SYSTEM IS ROCK SOLID!")

    except Exception as e:
        with open("error.txt", "w", encoding="utf-8") as f:
            f.write(traceback.format_exc())
            f.write(f"\n❌ E2E AUDIT FAILED: {str(e)}\n")
        print(f"\n❌ E2E AUDIT FAILED - Check error.txt for details:\n{e}")
        sys.exit(1)

if __name__ == "__main__":
    run_audit()
