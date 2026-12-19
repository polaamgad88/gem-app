"""Start the persistent local GEM sign-in fixture and the sibling HR app."""
import os
from pathlib import Path
import sys
import webbrowser
from local_hr import local_service, ROOT, HOST

if __name__ == "__main__":
    real = "--local-gem" in sys.argv[2:]
    port = 5084 if real else 5083
    profile = Path(os.environ["LOCALAPPDATA"]) / "GEM-HR-SSO" / ("operations-v1" if real else "local-v1")
    with local_service(ROOT.parent/"Zen-Hr-backend",Path(sys.argv[1]),port,
                       single_login=True,profile=profile,operations_port=5000 if real else None) as (server,password):
        url = f"http://{HOST}:{server.server_port}/"
        print("Local GEM SSO test", url, flush=True)
        if real:
            print("Only use your own trusted GEM server on 127.0.0.1:5000 with a test database.")
            print("Logout ends the local bridge session only. Do not use a production account.")
        else:
            print("Accounts: hr_admin / payroll_admin / employee / hr_admin_review / payroll_admin_review / unlinked")
            print("Temporary GEM password", password, flush=True)
        print("Manage HR access in a separate tab:", url+"hr/hr-access.html")
        print("Sandbox only: CRISTAL / sandbox_operator /", server.operator_password, flush=True)
        print("Local HR test database persists across restarts. Press Ctrl+C to stop.")
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
