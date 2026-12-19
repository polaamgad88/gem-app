"""Loopback only. Keep Operations tokens out of storage and never invoke its logout."""
import http.client
import json
import secrets
import time
import threading

from flask import request, jsonify
import jwt


def upstream(port, path, token=None, credentials=None):
    conn = http.client.HTTPConnection("127.0.0.1", port, timeout=4)
    headers = {"Accept": "application/json", "Content-Type": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    try:
        conn.request("POST" if credentials else "GET", "/" + path,
                     json.dumps(credentials) if credentials else None, headers)
        response = conn.getresponse()
        if response.status in (401, 403, 422):
            return None
        if response.status != 200:
            raise OSError()
        data = json.loads(response.read(4000000))
        if not isinstance(data, dict):
            raise ValueError()
        return data
    finally:
        conn.close()


def connect(ui, port):
    sessions = {}
    lock = threading.Lock()
    key = secrets.token_bytes(48)

    def verify():
        header = request.headers.get("Authorization", "")
        if not header.startswith("Bearer "):
            return None
        local = header[7:]
        with lock:
            now = time.time()
            for handle in list(sessions):
                if sessions[handle][0] <= now:
                    sessions.pop(handle)
            entry = sessions.get(local)
        if not entry:
            return None
        _, upstream_token, user = entry
        status = upstream(port, "checklogin", upstream_token)
        if not status or status.get("logged_in_as") != user["username"]:
            return None
        with lock:
            if local not in sessions:
                return None
        return upstream_token, status

    @ui.post("/api/login")
    def login():
        user, password = request.form.get("username"), request.form.get("password")
        if not user or not password or request.headers.get("Origin") != request.host_url.rstrip("/"):
            return jsonify(message="Use the local login form"), 403
        result = upstream(port, "login", credentials=dict(username=user, password=password))
        if not result or result.get("username") != user or type(result.get("user_id")) is not int:
            return jsonify(message="Local GEM sign-in denied"), 401
        token = result["access_token"]
        status = upstream(port, "checklogin", token)
        if not status or status.get("logged_in_as") != user:
            return jsonify(message="GEM could not verify the session"), 401
        identity = dict(id=result["user_id"], username=user, admin=status.get("admin", 0),
                        role=status.get("role"))
        exp = int(time.time()) + 1800
        local = jwt.encode(dict(sub=identity, type="access", jti=secrets.token_hex(16), exp=exp), key, algorithm="HS256")
        with lock:
            sessions[local] = (exp, token, identity)
        return jsonify(access_token=local, user_id=identity["id"], region=status.get("region"), **identity)

    @ui.get("/api/logout")
    def logout():
        with lock:
            sessions.pop(request.headers.get("Authorization", "").removeprefix("Bearer "), None)
        return jsonify(message="Local session ended")

    @ui.get("/api/users")
    @ui.get("/api/checklogin")
    def check():
        entry = verify()
        if not entry:
            return jsonify(message="Sign in to GEM again"), 401
        token, status = entry
        if request.path.endswith("/checklogin"):
            return jsonify(status)
        if status.get("admin") != 1:
            return jsonify(message="A GEM administrator is required for the directory"), 403
        result = upstream(port, "users", token)
        if not result:
            return jsonify(message="Directory unavailable"), 403
        return jsonify(users=[dict(username=u["username"], email=u.get("email"), user_id=u["user_id"], status=u["status"])
                              for u in result["users"] if u.get("status") == 1])

    def unavailable(error):
        return jsonify(message="Check the local GEM server and its database"), 503

    for error in (OSError, http.client.HTTPException, ValueError, KeyError, TypeError):
        ui.register_error_handler(error, unavailable)
