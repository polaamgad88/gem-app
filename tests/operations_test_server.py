"""Exercise the sibling GEM routes in a separate process with synthetic SQL data."""
import logging
from pathlib import Path
import secrets
import sqlite3
import sys

from flask import Flask, g, abort, request
from flask_jwt_extended import JWTManager
from werkzeug.serving import make_server

source = Path(__file__).resolve().parents[2] / "GEM_Representative_App"
sys.path.insert(0, str(source))
from auth import auth_api, hash_password
from users import users_api


class Cursor(sqlite3.Cursor):
    def execute(self, sql, args=()):
        return super().execute(sql.replace("%s","?"), args)


class DB(sqlite3.Connection):
    def cursor(self):
        return super().cursor(Cursor)


if __name__ == "__main__":
    logging.getLogger("werkzeug").setLevel(logging.ERROR)
    app = Flask(__name__)
    # The sibling uses PyJWT 2.8 with a dictionary subject.
    app.config.update(JWT_SECRET_KEY=secrets.token_hex(48), JWT_VERIFY_SUB=False)
    JWTManager(app)
    app.register_blueprint(auth_api)
    app.register_blueprint(users_api)
    db = sqlite3.connect(":memory:",factory=DB)
    db.executescript("""
        CREATE TABLE users(user_id INTEGER,username TEXT,password BLOB,role TEXT,admin INTEGER,
          assigned_to_user_id INTEGER,email TEXT,phone TEXT,needs_to_relogin INTEGER DEFAULT 0,
          active INTEGER DEFAULT 1,driver INTEGER DEFAULT 0,storage INTEGER DEFAULT 0,
          track_locations INTEGER DEFAULT 0,region TEXT,distributor INTEGER DEFAULT 0,
          Cairo_Target INTEGER,Region_Target INTEGER,local_number TEXT,abroad_number TEXT);
        CREATE TABLE revoked_tokens(token TEXT);
    """)
    for uid, name in [(71,'reviewer'),(72,'staff'),(73,'lead')]:
        db.execute("INSERT INTO users(user_id,username,password,role,admin) VALUES(?,?,?,'sales',1)",
                   (uid,name,hash_password("test-only")))
    db.execute("UPDATE users SET role='manager',admin=0 WHERE user_id=73")
    db.executemany("INSERT INTO users(user_id,username,email,role,admin) VALUES(?,?,?,'sales',0)",
                   [(n, f'sample{n}', f'test{n}@example.invalid') for n in range(1000,1161)])
    db.execute("UPDATE users SET email=username||'@example.invalid' WHERE user_id IN (72,73)")
    db.commit()

    @app.before_request
    def restrict():
        if request.path not in ("/login","/users","/checklogin"):
            abort(404)
        g.db=db

    with make_server("127.0.0.1",0,app) as server:
        print(server.server_port,flush=True)
        server.serve_forever()
