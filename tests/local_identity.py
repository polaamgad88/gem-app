"""Loopback-only GEM contract fixture. No production accounts, APIs or order data."""
from datetime import datetime, timedelta, timezone
import hmac
import re
import secrets

import jwt
from flask import Response, abort, jsonify, redirect, request, send_from_directory


def setup_shell(ui, root, password, operations_port=None):
    signing_key = secrets.token_hex(48)
    names = ("hr_admin", "payroll_admin", "employee", "hr_admin_review", "payroll_admin_review", "unlinked")
    revoked = set()

    @ui.after_request
    def local_only(response):
        response.headers['Cache-Control'] = 'no-store'
        response.headers['Content-Security-Policy'] = (
            "default-src 'self'; connect-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; "
            "script-src 'self'; frame-ancestors 'self'; form-action 'self'")
        return response

    @ui.get("/")
    def start():
        return redirect("/login.html")

    @ui.get("/login.html")
    @ui.get("/index.html")
    def shell():
        html = (root / request.path[1:]).read_text("utf8")
        html = re.sub(r"<script>.*?</script>", "", html, flags=re.S)
        html = html.replace("<form>", '<form><p>GEM SSO · Local test accounts only</p>')
        if operations_port:
            html = html.replace('Local test accounts only', 'Local GEM account · HR sandbox')
        return html

    @ui.get("/<folder>/<filename>")
    def shell_asset(folder, filename):
        if folder not in ("scripts", "styles", "assets"):
            abort(404)
        if folder == "scripts" and filename == "utils.js":
            js = (root / folder / filename).read_text("utf8")
            return Response(js.replace('https://order-app.gemegypt.net/api','/api'), mimetype="application/javascript")
        return send_from_directory(root/folder, filename)

    @ui.get("/dashboard.html")
    def dashboard():
        return """<main style="font:16px system-ui;padding:3rem;color:#183861">
        <h1>GEM Operations · Local SSO test</h1>
        <p>Select the workspace menu below the logo and choose GEM Human Resources.</p>
        <p dir="rtl">اختر الموارد البشرية من قائمة مساحة العمل أسفل الشعار.</p>
        <p>HR sandbox. Order data and actions are disconnected.</p></main>"""

    if operations_port:
        from local_operations import connect
        connect(ui, operations_port)
        return

    @ui.get("/api/users")
    def directory():
        result = checklogin()
        if isinstance(result, tuple):
            return result
        return jsonify(users=[dict(user_id=i, username=name, status=1)
                              for i, name in enumerate(names, 1)])

    @ui.post("/api/login")
    def login():
        name = request.form.get("username")
        if name not in names or not hmac.compare_digest(request.form.get("password","").encode(), password.encode()):
            return jsonify(message="Invalid local login"), 401
        identity = dict(id=names.index(name)+1,username=name,admin=int(name=="unlinked"),role="Local")
        token = jwt.encode(dict(sub=identity, jti=secrets.token_hex(16), type="access",
                                exp=datetime.now(timezone.utc)+timedelta(hours=1)),signing_key,algorithm="HS256")
        return jsonify(access_token=token,user_id=identity['id'],region="cairo",**identity)

    @ui.get("/api/checklogin")
    @ui.get("/api/logout")
    def checklogin():
        try:
            header = request.headers.get("Authorization","")
            if not header.startswith("Bearer "):
                abort(401)
            data = jwt.decode(header[7:],signing_key,algorithms=["HS256"],options={"verify_sub":False})
            if data["jti"] in revoked:
                return jsonify(message="Signed out"), 401
        except jwt.PyJWTError:
            return jsonify(message="Invalid local session"), 401
        if request.path.endswith("/logout"):
            revoked.add(data["jti"])
        identity = data["sub"]
        return jsonify(logged_in_as=identity["username"],admin=identity["admin"],role="Local",region="cairo")
