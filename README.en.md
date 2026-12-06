# QQ Farm Assistant

[简体中文](README.md)

A browser-based assistant for a single QQ Farm account. Run it on your computer or keep it running on a server. Current version **0.6.15**.

## Quick start

[Download the source ZIP from GitHub](https://github.com/Aemeath233/qqfarm/archive/refs/heads/main.zip) and extract it. Install [Python 3.12 or later](https://www.python.org/downloads/), then follow the steps for your system.

- **Windows.** Double-click `start.cmd` in the extracted folder. The first run creates a virtual environment and installs the dependencies. Double-click the same file to start it again.
- **Linux.** Open a terminal in the extracted folder and run the command below. On Ubuntu, install `python3-venv` with apt if venv is unavailable.

```bash
python3 scripts/start_local.py
```

Open <http://127.0.0.1:8790>. The first-run password is in `data/server/initial-password.txt` inside the extracted folder. The terminal also shows the path.

1. Save a SAZ file from a recent successful login to your own farm. See [Getting a SAZ file](#getting-a-saz-file).
2. Sign in to the dashboard and select **导入 Fiddler SAZ** (Import Fiddler SAZ). The login must be less than **5 minutes** old and the file must be no larger than **40 MiB**.
3. Set your planting priorities and automation options, save them, and select **开始挂机** (Start automation). The dashboard currently uses Chinese labels.

Automation keeps running after you close the browser. Keep the program open and the computer online and awake. If the program restarts or the farm session expires, import a fresh SAZ and start automation again.

## Getting a SAZ file

A SAZ (Session Archive Zip) is a Fiddler capture file. Use Fiddler Classic on Windows to save a successful login to your own farm.

1. Install and open Fiddler Classic. [Fiddler Classic download](https://www.telerik.com/fiddler/fiddler-classic)
2. Open **Tools → Options → HTTPS**, enable **Decrypt HTTPS traffic**, and follow Fiddler's certificate prompts. [Fiddler HTTPS setup](https://www.telerik.com/fiddler/fiddler-classic/documentation/configure-fiddler/decrypthttps)
3. Close the QQ Farm mini app, clear the previous sessions in Fiddler, and make sure **File → Capture Traffic** is enabled.
4. Sign in to QQ on your computer, reopen QQ Farm, and wait for the farm to load. Fiddler should show the farm connection to `gate-obt.nqf.qq.com`.
5. Close the mini app to finish the connection. Use **File → Save → All Sessions** to save the SAZ. [Fiddler guide to saving a SAZ](https://www.telerik.com/fiddler/fiddler-classic/documentation/save-and-load-traffic/createsaz)
6. Upload the file to your own dashboard within **5 minutes of the successful farm login**.

You can close Fiddler after the import succeeds. Keep SAZ files private because they can contain temporary credentials and traffic from other apps.

## Features

- **Farm overview.** Check your account, coins, plots, and time until crops mature.
- **Planting plan.** Set seed priorities and use seeds from event inventory. The assistant tries the next seed when coins run low and can fall back to white radish.
- **Friend interactions.** Configure helping, harvesting, and adding pests or weeds separately. Check the daily leaderboard and interaction counts.
- **Inventory sales.** View harvested items and sell from the actual inventory records.
- **Quest rewards.** View daily quests and claim completed rewards.
- **Automation and logs.** Configure fertilizing, tending, selling, random delays, and review activity.

The assistant checks plots about **5 seconds** after the maturity time reported by the game. Optional random delays last **1–3 seconds**. Automation covers all unlocked plots. The default daily quest check interval is **4 hours**. Collect mail attachments in the game.

The default friend check interval is **6 minutes**, with an additional check scheduled when a crop is about to mature. The assistant checks the friend's plot again after an optional delay before harvesting or helping. It skips tasks already done and crops already harvested. When the game reports a daily limit, the corresponding action resumes the next day. Unexpected errors pause the affected action and show a message.

## Ubuntu background service

For a first installation on Ubuntu 24.04, download the source and install the service directly.

```bash
sudo apt update
sudo apt install -y python3-venv curl
curl -fL -o qqfarm-main.tar.gz https://github.com/Aemeath233/qqfarm/archive/refs/heads/main.tar.gz
sudo install -d /opt/qqfarm
sudo tar -xzf qqfarm-main.tar.gz -C /opt/qqfarm --strip-components=1 --no-same-owner
sudo bash /opt/qqfarm/deploy/install_ubuntu.sh
```

On the server, run `sudo cat /var/lib/qqfarm/initial-password.txt` to read the first-run password. On your own computer, replace the username and address below with your server details.

```bash
ssh -N -L 8790:127.0.0.1:8790 user@server
```

Keep the SSH window open and visit <http://127.0.0.1:8790>. See the [deployment guide (Chinese)](docs/网页部署说明.md) for updates, backups, and optional HTTPS proxy configuration.

## Project layout

```text
src/qqfarm/        Python backend and scheduling
frontend/src/      Vue dashboard
tests/            Backend tests
frontend/tests/   Frontend tests
deploy/           Ubuntu service and optional reverse proxy
scripts/          Local launcher and server packaging
docs/             Deployment guide and changelog
licenses/         Third-party licenses
```

`pyproject.toml` defines the Python requirements, dependencies, and `qqfarm-web` entry point. Development and GitHub Actions use `uv.lock` to reproduce test environments. See the [changelog (Chinese)](docs/changes.md).

Local runtime data lives in `data/server/`. Keep that directory when you update. The service stores the farm session encrypted and processes the original SAZ only during import.

### Frontend development

With Node.js and npm installed, run:

```bash
npm --prefix frontend ci
npm --prefix frontend run build
```

The build writes to `src/qqfarm/resources/web/`. To use the dev server, run `npm --prefix frontend run dev` and set `FARM_PUBLIC_URL=http://127.0.0.1:5173` for the backend in a separate terminal.

### Package the server

After the first local start, run the packaging command for your system from the source directory.

Windows PowerShell:

```powershell
.\.venv\Scripts\python.exe scripts/package_server.py
```

Linux:

```bash
.venv/bin/python scripts/package_server.py
```

The resulting `dist/qqfarm-web-0.6.15-server.zip` contains the server, built dashboard, and deployment files.

## License

The original project code and documentation are available under the [MIT License](LICENSE). See the [third-party notices](THIRD_PARTY.md) for the licenses of bundled resources.
