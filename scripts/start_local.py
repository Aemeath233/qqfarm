import hashlib
import os
import subprocess
import sys
from pathlib import Path


def main() -> int:
    if sys.version_info < (3, 12):  # noqa: UP036 - the launcher can run before Python is upgraded
        print("QQ Farm needs Python 3.12 or newer. Install it from python.org.", file=sys.stderr)
        return 1

    root = Path(__file__).resolve().parents[1]
    environment = root / ".venv"
    python = environment / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
    stamp = environment / ".qqfarm-install"
    metadata = hashlib.sha256((root / "pyproject.toml").read_bytes()).hexdigest()
    install_key = f"{root}\n{metadata}"

    try:
        new_environment = not python.is_file()
        if new_environment:
            print("Creating the local Python environment...", flush=True)
            subprocess.run([sys.executable, "-m", "venv", environment], check=True)
        installed = stamp.read_text(encoding="utf-8") if stamp.is_file() else None
        if new_environment or installed != install_key:
            print("Installing QQ Farm and its dependencies...", flush=True)
            pip = subprocess.run([python, "-m", "pip", "--version"], capture_output=True)
            if pip.returncode:
                subprocess.run([python, "-m", "ensurepip"], check=True)
            subprocess.run([python, "-m", "pip", "install", "-e", root], check=True)
            stamp.write_text(install_key, encoding="utf-8")
        return subprocess.call([python, "-m", "qqfarm.web_cli", *sys.argv[1:]], cwd=root)
    except subprocess.CalledProcessError as error:
        print("Setup failed. Check the message above and run the launcher again.", file=sys.stderr)
        return error.returncode
    except KeyboardInterrupt:
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
