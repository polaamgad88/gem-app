"""Run GEM HR with the sibling Flask checkout and a disposable Windows MariaDB 10.11."""
import argparse
import json
from contextlib import nullcontext
import os
from pathlib import Path
import secrets
import socket
import subprocess
import sys
import tempfile
import time
from contextlib import contextmanager

import pymysql
from flask import Flask, abort, send_from_directory
from werkzeug.middleware.dispatcher import DispatcherMiddleware
from werkzeug.security import generate_password_hash
from werkzeug.serving import make_server

ROOT = Path(__file__).resolve().parents[1]
HOST = "127.0.0.1"


@contextmanager
def local_service(backend, binaries, port=0, upgrade=False, single_login=False, profile=None, operations_port=None):
    sys.path.insert(0, str(backend))
    from app import create_app
    import app
    if Path(app.__file__).resolve() != (backend / "app.py").resolve():
        raise RuntimeError("Unexpected backend module")
    schema = backend / "sql/00_FRESH_ONLY_MARIADB_10_11_v2.sql"
    with socket.socket() as sock:
        sock.bind((HOST, 0))
        dbport = sock.getsockname()[1]
    admin, dbpass, password = (secrets.token_hex(16) for _ in range(3))
    if profile:
        if not single_login or upgrade:
            raise ValueError("Persistent profiles are only for the local SSO fixture")
        profile.mkdir(parents=True,exist_ok=True)
    with (nullcontext(profile) if profile else tempfile.TemporaryDirectory(prefix="gem-hr-")) as tmp:
        data = "--datadir=" + str(Path(tmp) / "data")
        existing = (Path(tmp)/"local-db.json").exists()
        if existing:
            admin,dbpass = json.loads((Path(tmp)/"local-db.json").read_text("utf8"))
        else:
            if (Path(tmp)/"data").exists():
                raise RuntimeError("Incomplete local profile. Choose a new directory.")
            install = subprocess.run([binaries/"mariadb-install-db.exe", data, "--password="+admin],
                                     capture_output=True)
            if install.returncode:
                raise RuntimeError("Could not initialize temporary MariaDB")
        proc = subprocess.Popen([binaries/"mariadbd.exe", "--no-defaults", data,
                                 "--bind-address="+HOST, "--skip-name-resolve", "--port="+str(dbport)])
        conn = None
        try:
            for attempt in range(150):
                if proc.poll() is not None:
                    raise RuntimeError("Temporary MariaDB exited")
                try:
                    conn = pymysql.connect(host=HOST, port=dbport, user="root", password=admin, autocommit=True)
                    break
                except pymysql.Error:
                    if attempt == 149:
                        raise
                    time.sleep(.1)
            if not conn.get_server_info().removeprefix("5.5.5-").startswith("10.11."):
                raise RuntimeError("Use MariaDB 10.11")
            with conn.cursor() as c:
                if not existing:
                    c.execute("CREATE DATABASE gemlocal CHARACTER SET utf8mb4")
                    c.execute("USE gemlocal")
                    sql = schema.read_bytes()
                    if upgrade:
                        migration = (backend / "sql/18_hr_workspace.sql").read_bytes()
                        base = sql.split(b"-- Additive workspace records.")[0]
                        assert b"hr_workspace_records" not in base
                        sql = base + b"\n" + migration + b"\n" + migration + b"\n" + (backend / "sql/19_gem_sso.sql").read_bytes()
                    subprocess.run([binaries/"mariadb.exe", "--no-defaults", "-h", HOST, "-P", str(dbport),
                                    "-uroot", "--default-character-set=utf8mb4", "gemlocal"],
                                   env=dict(os.environ, MYSQL_PWD=admin), input=sql,
                                   stdout=subprocess.DEVNULL, check=True)
                    c.execute("GRANT SELECT,INSERT,UPDATE,DELETE ON gemlocal.* TO 'localhr'@'127.0.0.1' IDENTIFIED BY %s", (dbpass,))
                    c.execute("SELECT id FROM companies WHERE code='CRISTAL'")
                    company = c.fetchone()[0]
                    for i, role in enumerate(("hr_admin", "payroll_admin", "employee"), 1):
                        c.execute("""INSERT INTO employees(company_id,employment_no,first_name_en,employee_status,hire_date)
                                     VALUES(%s,%s,%s,'active','2025-01-01')""", (company, str(i).zfill(3), "Local "+role))
                        if operations_port:
                            continue
                        c.execute("""INSERT INTO system_users(company_id,employee_id,login,password_hash)
                                     VALUES(%s,%s,%s,%s)""", (company, c.lastrowid, role, generate_password_hash(password, method="pbkdf2:sha256:600000")))
                        c.execute("INSERT INTO user_roles(user_id,role_id) SELECT %s,id FROM roles WHERE company_id=%s AND code=%s",
                                  (c.lastrowid, company, role))
                        if c.rowcount != 1:
                            raise RuntimeError("Missing role "+role)
                    for role in (() if operations_port else ("hr_admin", "payroll_admin")):
                        c.execute("""INSERT INTO system_users(company_id,login,password_hash)
                                     VALUES(%s,%s,%s)""", (company, role+"_review", generate_password_hash(password, method="pbkdf2:sha256:600000")))
                        c.execute("INSERT INTO user_roles(user_id,role_id) SELECT %s,id FROM roles WHERE company_id=%s AND code=%s",
                                  (c.lastrowid, company, role))
                    c.execute("INSERT INTO companies(code,name_en) VALUES('OTHER','Other test tenant')")
                    c.execute("INSERT INTO employees(company_id,employment_no,employee_status) VALUES(%s,'OTHER','active')", (c.lastrowid,))
                    if single_login and not operations_port:
                        c.execute("UPDATE system_users SET auth_provider='gem',password_hash=NULL")
                        for uid, role in enumerate(("hr_admin","payroll_admin","employee","hr_admin_review","payroll_admin_review"),1):
                            c.execute("""INSERT INTO gem_identity_links(provider,gem_user_id,hr_user_id)
                                         SELECT 'local-fixture',%s,id FROM system_users WHERE company_id=%s AND login=%s""",
                                      (uid,company,role))
                    if single_login:
                        if profile:
                            with (profile / "local-db.json").open("x",encoding="utf8") as handle:
                                json.dump([admin,dbpass],handle)
                if single_login:
                    c.execute("USE gemlocal")
                    c.execute("SELECT id FROM companies WHERE code='CRISTAL'")
                    company = c.fetchone()[0]
                    migration20 = (backend / "sql/20_gem_default_roles.sql").read_text("utf8")
                    c.execute(migration20)
                    # Dedicated sandbox operator, independent of every employee identity.
                    c.execute("""SELECT id FROM system_users WHERE company_id=%s AND login='sandbox_operator'
                                 AND auth_provider='local' AND employee_id IS NULL""", (company,))
                    operator = c.fetchone()
                    operator_password = secrets.token_hex(16)
                    digest = generate_password_hash(operator_password, method="pbkdf2:sha256:600000")
                    if not operator:
                        c.execute("INSERT INTO system_users(company_id,login,password_hash) VALUES(%s,'sandbox_operator',%s)",
                                  (company,digest))
                        c.execute("INSERT INTO user_roles(user_id,role_id) SELECT %s,id FROM roles WHERE company_id=%s AND code='system_admin'",
                                  (c.lastrowid,company))
                    else:
                        c.execute("UPDATE system_users SET password_hash=%s,auth_version=auth_version+1 WHERE id=%s",
                                  (digest,operator[0]))
            hr = create_app(dict(MYSQL_HOST=HOST, MYSQL_PORT=dbport, MYSQL_DATABASE="gemlocal",
                                 MYSQL_USER="localhr", MYSQL_PASSWORD=dbpass, JWT_SECRET_KEY=secrets.token_hex(48),
                                 CORS_ORIGINS=[], DEBUG=False))
            ui = Flask("local_hr", static_folder=None)

            if single_login:
                from local_identity import setup_shell
                setup_shell(ui, ROOT, password, operations_port)
            else:
                @ui.get("/")
                def index():
                    return send_from_directory(ROOT/"hr", "local.html")

            @ui.get("/hr/<filename>")
            def asset(filename):
                if not filename.endswith((".js", ".css", ".html")):
                    abort(404)
                return send_from_directory(ROOT/"hr", filename)

            service = DispatcherMiddleware(ui, {"/zenhr": hr})

            def localhost(environ, respond):
                if environ.get("HTTP_HOST") != f"{HOST}:{http.server_port}":
                    respond("400 Bad Request", [])
                    return [b"Invalid host"]
                return service(environ, respond)

            with make_server(HOST, port, localhost, threaded=True) as http:
                if single_login:
                    http.operator_password = operator_password
                    hr.config.update(GEM_LOCAL_FIXTURE=True, GEM_LOCAL_OPERATIONS=bool(operations_port), GEM_CHECKLOGIN_URL=f"http://{HOST}:{http.server_port}/api/checklogin")
                http.local_app = hr
                yield http, password
        finally:
            if conn is not None:
                try:
                    conn.cursor().execute("SHUTDOWN")
                except pymysql.Error:
                    pass
                conn.close()
            try:
                proc.wait(timeout=10)
            except subprocess.TimeoutExpired:
                proc.terminate()
                proc.wait()


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--backend", type=Path, default=ROOT.parent/"Zen-Hr-backend")
    cli.add_argument("--bin", type=Path, required=True, help="MariaDB 10.11 bin folder")
    cli.add_argument("--port", type=int, default=5082)
    args = cli.parse_args()
    with local_service(args.backend.resolve(), args.bin.resolve(), args.port) as (server, login):
        print(f"Local HR http://{HOST}:{server.server_port}/  CRISTAL  hr_admin / payroll_admin / employee")
        print("Temporary local password", login, flush=True)
        server.serve_forever()
