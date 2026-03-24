from sqlalchemy import Column, String, Boolean, DateTime, JSON, Enum, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base
import uuid
import enum


class RiskLevel(str, enum.Enum):
    ACCOUNT = "ACCOUNT"      # 账户层
    STRATEGY = "STRATEGY"   # 策略层
    STOCK = "STOCK"          # 个股层
    TRADE = "TRADE"          # 交易层


class RiskAction(str, enum.Enum):
    WARN = "WARN"           # 警告
    STOP_NEW = "STOP_NEW"    # 禁止新开仓
    REDUCE = "REDUCE"       # 减仓
    CLOSE_ALL = "CLOSE_ALL" # 清仓


class RiskRule(Base):
    __tablename__ = "risk_rules"
    
    id = Column(String(36), primary_key=True, default=lambda: uuid.uuid4().hex)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    name = Column(String(100), nullable=False)
    risk_level = Column(String(20), nullable=False)  # ACCOUNT/STRATEGY/STOCK/TRADE
    rule_config = Column(JSON, nullable=False, default=dict)  # 规则配置
    action = Column(String(20), default="WARN")  # WARN/STOP_NEW/REDUCE/CLOSE_ALL
    is_enabled = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    user = relationship("User", back_populates="risk_rules")
