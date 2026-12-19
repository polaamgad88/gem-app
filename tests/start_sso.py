"""Start the persistent local GEM sign-in fixture and the sibling HR app."""
import os
from pathlib import Path
import sys
import webbrowser
from local_hr import local_service, ROOT, HOST

if __name__ == "__main__":
    profile = Path(os.environ["LOCALAPPDATA"]) / "GEM-HR-SSO" / "local-v1"
    with local_service(ROOT.parent/"Zen-Hr-backend",Path(sys.argv[1]),5083,
                       single_login=True,profile=profile) as (server,password):
        url = f"http://{HOST}:{server.server_port}/"
        print("Local GEM SSO test", url, flush=True)
        print("Accounts: hr_admin / payroll_admin / employee / hr_admin_review / payroll_admin_review / unlinked")
        print("Temporary GEM password", password, flush=True)
        print("Local HR test database persists across restarts. Press Ctrl+C to stop.")
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
