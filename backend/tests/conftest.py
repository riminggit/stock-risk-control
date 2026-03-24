"""
Pytest 配置 & 全局 Fixtures
===========================
- test_client: FastAPI TestClient（同步）
- async_client: AsyncClient（异步 WebSocket 测试）
- test_db: 测试用 SQLite In-Memory 数据库（每个 session 独立）
- test_user: 已认证的测试用户 + JWT token
- test_headers: 包含 Authorization 的请求头
- mock_market_service: Mock 腾讯行情服务
"""

import pytest
import pytest_asyncio
from unittest.mock import patch, AsyncMock, MagicMock
from datetime import datetime, timedelta

from fastapi.testclient import TestClient
from httpx import AsyncClient, ASGITransport
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker, Session
from sqlalchemy.pool import StaticPool
from sqlalchemy.ext.declarative import declarative_base

# 必须在导入 app 之前设置测试环境
import os
os.environ["DATABASE_URL"] = "sqlite:///:memory:"
os.environ["JWT_SECRET_KEY"] = "test-secret-key-for-testing-only"
os.environ["JWT_ALGORITHM"] = "HS256"
os.environ["DEBUG"] = "false"

from app.main import app
from app.database import Base, get_db
from app.models.user import User
from app.models.position import Position
from app.models.trade import Trade
from app.models.alert import AlertRule
from app.models.risk import RiskRule
from app.core.security import get_password_hash, create_access_token


# ============================================================
# Test Database Engine（每次 session 独立 in-memory DB）
# ============================================================
@pytest.fixture(scope="session")
def engine():
    """Session 级别：单一 engine，所有 session 共用"""
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
        echo=False,
    )
    # 创建所有表
    Base.metadata.create_all(bind=engine)
    yield engine
    Base.metadata.drop_all(bind=engine)


@pytest.fixture(scope="function")
def db_session(engine) -> Session:
    """Function 级别：每个测试函数独立 session + 自动回滚"""
    connection = engine.connect()
    transaction = connection.begin()

    SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=connection)
    session = SessionLocal()

    # 启用外键约束（SQLite）
    session.execute("PRAGMA foreign_keys = ON")

    yield session

    session.close()
    transaction.rollback()
    connection.close()


# ============================================================
# FastAPI TestClient（覆盖 get_db 依赖）
# ============================================================
@pytest.fixture(scope="function")
def test_client(db_session: Session) -> TestClient:
    """FastAPI 同步 TestClient，使用测试数据库"""
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    from app.main import app
    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app, raise_server_exceptions=True) as client:
        yield client

    app.dependency_overrides.clear()


# ============================================================
# 测试用户 Fixtures
# ============================================================
@pytest.fixture
def test_user(db_session: Session) -> User:
    """创建一个普通测试用户（不提交到 DB，仅 session 有效）"""
    user = User(
        id="test-user-id-001",
        username="testuser",
        email="test@example.com",
        password_hash=get_password_hash("TestPassword123"),
        is_active=True,
        is_superuser=False,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture
def admin_user(db_session: Session) -> User:
    """创建一个管理员测试用户"""
    user = User(
        id="admin-user-id-001",
        username="admin",
        email="admin@example.com",
        password_hash=get_password_hash("AdminPassword123"),
        is_active=True,
        is_superuser=True,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture
def inactive_user(db_session: Session) -> User:
    """创建一个已禁用用户"""
    user = User(
        id="inactive-user-id-001",
        username="inactive",
        email="inactive@example.com",
        password_hash=get_password_hash("InactivePassword123"),
        is_active=False,
        is_superuser=False,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


# ============================================================
# JWT Token Fixtures
# ============================================================
@pytest.fixture
def user_token(test_user: User) -> str:
    """普通用户 JWT token"""
    return create_access_token(data={"sub": test_user.id})


@pytest.fixture
def admin_token(admin_user: User) -> str:
    """管理员 JWT token"""
    return create_access_token(data={"sub": admin_user.id})


@pytest.fixture
def user_headers(user_token: str) -> dict:
    """普通用户认证请求头"""
    return {"Authorization": f"Bearer {user_token}"}


@pytest.fixture
def admin_headers(admin_token: str) -> dict:
    """管理员认证请求头"""
    return {"Authorization": f"Bearer {admin_token}"}


# ============================================================
# Mock 行情服务（避免真实网络请求）
# ============================================================
MOCK_PRICES = {
    "600000": {"current_price": 10.50, "change": 0.20, "change_ratio": 1.94, "volume": 1000000},
    "000001": {"current_price": 12.30, "change": -0.15, "change_ratio": -1.21, "volume": 800000},
    "600519": {"current_price": 1850.0, "change": 15.0, "change_ratio": 0.82, "volume": 200000},
    "300750": {"current_price": 280.5, "change": -8.5, "change_ratio": -2.94, "volume": 500000},
    "000858": {"current_price": 28.90, "change": 0.50, "change_ratio": 1.76, "volume": 600000},
}


@pytest.fixture
def mock_market_service():
    """Mock 腾讯行情服务，所有测试使用内存数据"""
    async def mock_get_realtime_price(stock_code: str):
        return MOCK_PRICES.get(stock_code, {
            "current_price": 10.0,
            "change": 0.0,
            "change_ratio": 0.0,
            "volume": 100000,
        })

    async def mock_get_multiple_prices(stock_codes):
        return {code: MOCK_PRICES.get(code, {
            "current_price": 10.0,
            "change": 0.0,
            "change_ratio": 0.0,
            "volume": 100000,
        }) for code in stock_codes}

    with patch("app.core.market.MarketService.get_realtime_price", side_effect=mock_get_realtime_price):
        with patch("app.core.market.MarketService.get_multiple_prices", side_effect=mock_get_multiple_prices):
            with patch("app.api.positions.market_service.get_realtime_price", side_effect=mock_get_realtime_price):
                with patch("app.api.positions.market_service.get_multiple_prices", side_effect=mock_get_multiple_prices):
                    with patch("app.api.risk.market_service.get_realtime_price", side_effect=mock_get_realtime_price):
                        with patch("app.api.risk.market_service.get_multiple_prices", side_effect=mock_get_multiple_prices):
                            yield


# ============================================================
# Async Test Client（WebSocket 测试用）
# ============================================================
@pytest_asyncio.fixture
async def async_client(db_session: Session):
    """异步 HTTPX AsyncClient（用于 WebSocket 连接测试）"""
    def override_get_db():
        yield db_session

    from app.main import app
    app.dependency_overrides[get_db] = override_get_db

    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test",
    ) as client:
        yield client

    app.dependency_overrides.clear()


# ============================================================
# 测试数据 Factory（简化测试数据创建）
# ============================================================
@pytest.fixture
def sample_position(db_session: Session, test_user: User) -> Position:
    """创建示例持仓"""
    pos = Position(
        id="pos-001",
        user_id=test_user.id,
        stock_code="600000",
        stock_name="浦发银行",
        shares=1000,
        available_shares=1000,
        cost_price=10.00,
        current_price=10.50,
        strategy="稳健",
        is_enabled=True,
    )
    db_session.add(pos)
    db_session.commit()
    db_session.refresh(pos)
    return pos


@pytest.fixture
def sample_trade(db_session: Session, test_user: User) -> Trade:
    """创建示例交易记录"""
    trade = Trade(
        id="trade-001",
        user_id=test_user.id,
        stock_code="600000",
        stock_name="浦发银行",
        direction="BUY",
        price=10.00,
        shares=1000,
        amount=10000.0,
        commission=10.0,
        stamp_tax=0.0,
        trade_time=datetime.utcnow() - timedelta(days=1),
        strategy="稳健",
    )
    db_session.add(trade)
    db_session.commit()
    db_session.refresh(trade)
    return trade


@pytest.fixture
def sample_alert_rule(db_session: Session, test_user: User) -> AlertRule:
    """创建示例预警规则"""
    rule = AlertRule(
        id="alert-001",
        user_id=test_user.id,
        name="浦发银行跌破10元",
        alert_type="PRICE_DOWN",
        stock_code="600000",
        stock_name="浦发银行",
        threshold_value=10.0,
        threshold_type="DOWN",
        notify_browser=True,
        notify_sound=True,
        is_enabled=True,
    )
    db_session.add(rule)
    db_session.commit()
    db_session.refresh(rule)
    return rule


@pytest.fixture
def sample_risk_rule(db_session: Session, test_user: User) -> RiskRule:
    """创建示例风控规则"""
    rule = RiskRule(
        id="risk-001",
        user_id=test_user.id,
        name="单票止损8%",
        risk_level="STOCK",
        rule_config={"max_loss_ratio": 0.08},
        action="WARN",
        is_enabled=True,
    )
    db_session.add(rule)
    db_session.commit()
    db_session.refresh(rule)
    return rule


# ============================================================
# Pytest Configuration
# ============================================================
def pytest_configure(config):
    """注册自定义标记"""
    config.addinivalue_line("markers", "auth: 认证相关测试")
    config.addinivalue_line("markers", "positions: 持仓相关测试")
    config.addinivalue_line("markers", "trades: 交易相关测试")
    config.addinivalue_line("markers", "alerts: 预警相关测试")
    config.addinivalue_line("markers", "risk: 风控相关测试")
    config.addinivalue_line("markers", "websocket: WebSocket相关测试")
    config.addinivalue_line("markers", "integration: 集成测试（需要完整数据库）")
    config.addinivalue_line("markers", "unit: 单元测试")
