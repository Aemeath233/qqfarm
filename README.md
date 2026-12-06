# QQ 农场管家

[English](README.en.md)

一个单账号的 QQ 农场挂机工具，使用浏览器操作。可以在自己的电脑运行，也可以在服务器上长期开着。当前版本 **0.6.15**。

## 本机快速开始

从 [GitHub 下载源码 ZIP](https://github.com/Aemeath233/qqfarm/archive/refs/heads/main.zip) 并解压。安装 [Python 3.12 或更新版本](https://www.python.org/downloads/)，然后按系统启动。

- **Windows**：双击解压目录里的 `start.cmd`。首次启动会自动创建虚拟环境并安装依赖，后续双击即可重新启动。
- **Linux**：在解压目录打开终端，执行下面的命令。Ubuntu 缺少 venv 时，先执行 `sudo apt install python3-venv`。

```bash
python3 scripts/start_local.py
```

启动后打开 <http://127.0.0.1:8790>。首次登录密码在解压目录的 `data/server/initial-password.txt`，终端也会显示路径。

1. 按 [SAZ 获取步骤](#saz-是什么怎么获取)导出自己账号最近一次成功登录的 SAZ。
2. 登录控制台，点击 **导入 Fiddler SAZ**。登录记录需在 **5 分钟内**，文件不超过 **40 MiB**。
3. 设置种植优先级和挂机选项，保存后点击 **开始挂机**。

关闭网页后，挂机仍会继续。保持程序窗口打开、电脑联网且不休眠。程序重启或农场授权失效后，重新导入新的 SAZ 并开始挂机。

## SAZ 是什么，怎么获取？

**SAZ（Session Archive Zip）是 Fiddler 保存网络请求和回复的抓包文件。** 本项目从中提取农场临时授权和登录信息，连接你的农场；不需要手动复制 Cookie。以下使用 Windows 上的 Fiddler Classic：

1. 从 [官网下载 Fiddler Classic](https://www.telerik.com/fiddler/fiddler-classic)，安装后打开。
2. 进入 **Tools → Options → HTTPS**，勾选 **Decrypt HTTPS traffic**，按软件提示安装、信任其解密证书。可参考 [官方 HTTPS 设置说明](https://www.telerik.com/fiddler/fiddler-classic/documentation/configure-fiddler/decrypthttps)。
3. 先关闭 QQ 农场小程序，清空 Fiddler 的旧会话；确认 **File → Capture Traffic** 已开启。
4. 登录电脑 QQ，重新打开 QQ 农场小程序，等待成功进入农场。Fiddler 中应出现 `gate-obt.nqf.qq.com` 的农场连接。
5. 关闭农场小程序，让这次连接结束，然后使用 **File → Save → All Sessions** 保存为 `.saz`。这是 [Fiddler 官方的 SAZ 保存方式](https://www.telerik.com/fiddler/fiddler-classic/documentation/save-and-load-traffic/createsaz)，不要导出成 HAR 或只保存截图。
6. 在 **5 分钟内**把 SAZ 上传到农场管家。这里的时间从游戏成功登录算起，刚导出旧记录也不能使用。

授权成功后可以退出 Fiddler，挂机期间不需要它一直运行。SAZ 可能包含其他应用的请求和临时凭证，请只上传到自己的程序，不要提交到 GitHub。

## 功能

- **农场概览**：账号、金币、土地状态和成熟倒计时。
- **种植计划**：按优先级种植，支持活动库存种子；金币不足时尝试下一种，也可开启白萝卜回退。
- **好友互动**：分别设置帮助、采摘、放虫、放草，查看今日互动排行和次数。
- **仓库出售**：查看收获物，按实际库存记录出售。
- **任务奖励**：查看每日任务并领取已完成奖励。
- **挂机设置与日志**：施肥、照料、出售、随机等待和运行记录。

程序按游戏返回的成熟时间安排检查，成熟后约 **5 秒**复查；开启操作前随机等待时，每次等待 **1～3 秒**。自动管理已解锁的全部土地。每日任务默认 **4 小时**检查一次，邮件附件由用户在游戏内领取。

好友默认每 **6 分钟**巡查一次；发现即将成熟的作物，会按预计成熟时间追加一次检查。采摘和帮助随机等待后会重新核对好友土地。作物不需要照料、果实已被摘走时自动跳过；游戏提示达到当天操作上限时当天停手，次日自动恢复。未知错误仍保留暂停和提示。

## Ubuntu 后台运行

需要长期开着时，可以用 Ubuntu 24.04 的后台服务。以下命令直接下载源码并安装服务，适用于首次安装。

```bash
sudo apt update
sudo apt install -y python3-venv curl
curl -fL -o qqfarm-main.tar.gz https://github.com/Aemeath233/qqfarm/archive/refs/heads/main.tar.gz
sudo install -d /opt/qqfarm
sudo tar -xzf qqfarm-main.tar.gz -C /opt/qqfarm --strip-components=1 --no-same-owner
sudo bash /opt/qqfarm/deploy/install_ubuntu.sh
```

在服务器上运行 `sudo cat /var/lib/qqfarm/initial-password.txt` 查看首次登录密码。在自己的电脑上开一个终端，把下面的用户名和地址换成服务器的实际值：

```bash
ssh -N -L 8790:127.0.0.1:8790 用户名@服务器地址
```

保持 SSH 窗口打开，在浏览器访问 <http://127.0.0.1:8790>。更新、备份和可选的 HTTPS 反代配置见[部署说明](docs/网页部署说明.md)。

## 源码结构

```text
src/qqfarm/        Python 后端、农场协议与调度
frontend/src/      Vue 网页和界面逻辑
tests/            后端测试
frontend/tests/   前端测试
deploy/           Ubuntu 服务与可选反代配置
scripts/          本机启动与服务器打包脚本
docs/             部署说明与更新记录
licenses/         第三方许可证
```

`pyproject.toml` 定义 Python 版本要求、依赖和 `qqfarm-web` 启动命令。`uv.lock` 供开发和 GitHub Actions 复现测试环境。版本变化见[更新记录](docs/changes.md)。

运行数据保存在 `data/server/`，不提交到 Git。SAZ 含有临时授权信息，请保管好；程序不保存上传的原始 SAZ，运行会话会加密保存。

### 修改前端

安装 Node.js/npm 后执行：

```bash
npm --prefix frontend ci
npm --prefix frontend run build
```

构建结果写入 `src/qqfarm/resources/web/`。开发时可运行 `npm --prefix frontend run dev`；另一个终端启动后端，并将其环境变量 `FARM_PUBLIC_URL` 设置为 `http://127.0.0.1:5173`。

### 打包

在源码目录完成[首次启动](#本机快速开始)后，运行对应平台的命令。

```powershell
.\.venv\Scripts\python.exe scripts/package_server.py
```

```bash
.venv/bin/python scripts/package_server.py
```

输出 `dist/qqfarm-web-0.6.15-server.zip`，不含运行数据、密码或抓包文件。

## 许可证

本项目原创代码与文档按 [MIT License](LICENSE) 开源。内置第三方资源保留原版权与许可声明，详见 [THIRD_PARTY.md](THIRD_PARTY.md)。
