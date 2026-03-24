#!/bin/bash
set -e

echo "=========================================="
echo "  A股四层风控看板 一键部署脚本"
echo "  稳健超短 + 妖股博弈双策略"
echo "=========================================="
echo ""

BACKEND_PORT=8000
FRONTEND_PORT=3000
REPO_URL="https://github.com/rimind/stock-risk-control.git"

# 检测权限
if [ "$(id -u)" = 0 ]; then
    INSTALL_DIR="/opt/stock-risk-control"
else
    INSTALL_DIR="$HOME/stock-risk-control"
fi

# 解析参数
while [[ $# -gt 0 ]]; do
    case $1 in
        --dir)
            INSTALL_DIR="$2"
            shift 2
            ;;
        --port)
            FRONTEND_PORT="$2"
            shift 2
            ;;
        --backend-port)
            BACKEND_PORT="$2"
            shift 2
            ;;
        *)
            echo "未知参数: $1"
            exit 1
            ;;
    esac
done

echo "📦 安装目录: $INSTALL_DIR"
echo "🌐 前端端口: $FRONTEND_PORT"
echo "🔧 后端端口: $BACKEND_PORT"
echo ""

# 1. 安装系统依赖
echo "📦 安装系统依赖..."
if command -v apt-get &> /dev/null; then
    sudo apt-get update -qq
    sudo apt-get install -y -qq python3 python3-pip python3-venv git curl
elif command -v yum &> /dev/null; then
    sudo yum install -y python3 python3-pip git curl
elif command -v apk &> /dev/null; then
    sudo apk add python3 py3-pip git curl
fi

# 2. 安装 Node.js
echo "📦 安装 Node.js..."
if ! command -v node &> /dev/null || [[ $(node -v | cut -d'v' -f2 | cut -d'.' -f1) -lt 18 ]]; then
    curl -fsSL https://deb.nodesource.com/setup_22.x | sudo bash -
    sudo apt-get install -y -qq nodejs
fi
echo "✅ Node.js $(node -v)"

# 3. 克隆或更新代码
echo "📥 下载代码..."
if [ -d "$INSTALL_DIR/.git" ]; then
    echo "📡 更新代码..."
    cd "$INSTALL_DIR"
    git pull origin main
else
    echo "🧬 克隆仓库..."
    sudo rm -rf "$INSTALL_DIR"
    git clone $REPO_URL "$INSTALL_DIR"
    cd "$INSTALL_DIR"
fi

# 4. 安装后端依赖
echo "🐍 安装后端依赖..."
cd "$INSTALL_DIR/backend"
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip -q
pip install -r requirements.txt -q
echo "✅ 后端依赖安装完成"

# 5. 安装前端依赖
echo "📦 安装前端依赖..."
cd "$INSTALL_DIR/frontend"
npm install --legacy-peer-deps -q
echo "✅ 前端依赖安装完成"

# 6. 配置环境变量
echo "⚙️ 配置环境变量..."
cat > "$INSTALL_DIR/backend/.env" << EOF
APP_NAME=A股风控看板
APP_VERSION=1.0.0
DEBUG=false
HOST=0.0.0.0
PORT=$BACKEND_PORT
DATABASE_URL=sqlite:///./stock_risk.db
JWT_SECRET_KEY=$(openssl rand -hex 32)
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=10080
JWT_EXPIRATION_HOURS=168
CORS_ORIGINS=http://localhost:$FRONTEND_PORT,http://127.0.0.1:$FRONTEND_PORT
TENCENT_MARKET_URL=https://qt.gtimg.cn/q=
EOF

cat > "$INSTALL_DIR/frontend/.env.local" << EOF
NEXT_PUBLIC_API_URL=http://localhost:$BACKEND_PORT/api
EOF

# 7. 初始化数据库
echo "🗄️ 初始化数据库..."
cd "$INSTALL_DIR/backend"
source .venv/bin/activate
python -c "from app.database import init_db; init_db()" 2>/dev/null || echo "数据库已就绪"

# 8. 创建启动脚本
echo "🚀 创建启动脚本..."
cat > "$INSTALL_DIR/start.sh" << EOF
#!/bin/bash
cd "$(dirname "$0")"

# 启动后端
cd backend
source .venv/bin/activate
nohup python -m uvicorn app.main:app --host 0.0.0.0 --port $BACKEND_PORT > backend.log 2>&1 &
BACKEND_PID=\$!
echo "后端启动: PID \$BACKEND_PID"

# 启动前端
cd ../frontend
nohup npm run dev -- -p $FRONTEND_PORT > frontend.log 2>&1 &
FRONTEND_PID=\$!
echo "前端启动: PID \$FRONTEND_PID"

# 保存 PID
echo "\$BACKEND_PID" > backend.pid
echo "\$FRONTEND_PID" > frontend.pid

echo ""
echo "=========================================="
echo "  ✅ 启动成功！"
echo "  前端: http://localhost:$FRONTEND_PORT"
echo "  后端: http://localhost:$BACKEND_PORT"
echo "=========================================="
EOF

chmod +x "$INSTALL_DIR/start.sh"

cat > "$INSTALL_DIR/stop.sh" << EOF
#!/bin/bash
cd "$(dirname "$0")"
[ -f backend.pid ] && kill \$(cat backend.pid) 2>/dev/null && echo "后端已停止"
[ -f frontend.pid ] && kill \$(cat frontend.pid) 2>/dev/null && echo "前端已停止"
rm -f backend.pid frontend.pid
EOF

chmod +x "$INSTALL_DIR/stop.sh"

cat > "$INSTALL_DIR/restart.sh" << EOF
#!/bin/bash
"\$(dirname "\$0")/stop.sh"
sleep 2
"\$(dirname "\$0")/start.sh"
EOF

chmod +x "$INSTALL_DIR/restart.sh"

# 9. 创建 systemd 服务（可选）
if [ "$(id -u)" = 0 ]; then
    echo "⚙️ 创建系统服务..."
    sudo tee /etc/systemd/system/stock-risk-control.service > /dev/null << EOF
[Unit]
Description=A股四层风控看板
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=$INSTALL_DIR
ExecStart=$INSTALL_DIR/start.sh
ExecStop=$INSTALL_DIR/stop.sh
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF
    sudo systemctl daemon-reload
    sudo systemctl enable stock-risk-control.service
    echo "✅ 系统服务已创建: sudo systemctl start stock-risk-control"
fi

echo ""
echo "=========================================="
echo "  ✅ 安装完成！"
echo "=========================================="
echo ""
echo "启动方式："
echo "  方式1: $INSTALL_DIR/start.sh"
echo "  方式2: sudo systemctl start stock-risk-control"
echo ""
echo "访问地址："
echo "  前端: http://localhost:$FRONTEND_PORT"
echo "  后端: http://localhost:$BACKEND_PORT"
echo ""
echo "管理命令："
echo "  重启: $INSTALL_DIR/restart.sh"
echo "  停止: $INSTALL_DIR/stop.sh"
echo "  日志: tail -f $INSTALL_DIR/backend/backend.log"
echo "=========================================="
