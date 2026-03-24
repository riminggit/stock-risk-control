# A股四层风控看板

稳健超短 + 妖股博弈双策略，支持持仓管理、交易记录、预警提醒、风控检查。

## 一键部署

```bash
curl -fsSL https://raw.githubusercontent.com/rimind/stock-risk-control/main/scripts/deploy.sh | bash
```

## 功能特性

- 📊 **持仓管理** - 实时行情、盈亏统计
- 📈 **交易记录** - 买入/卖出记录、统计分析
- 🔔 **预警提醒** - 价格预警、盈亏预警、涨跌幅预警
- 🛡️ **四层风控** - 账户层/策略层/个股层/交易层

## 快速开始

### 后端

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

### 前端

```bash
cd frontend
npm install
npm run dev
```

## 访问地址

- 前端: http://localhost:3000
- 后端API: http://localhost:8000

## 技术栈

- 后端: FastAPI + SQLAlchemy + SQLite
- 前端: Next.js 14 + TypeScript + TailwindCSS
- 行情: 腾讯行情API

## License

MIT
