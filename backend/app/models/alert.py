from sqlalchemy import Column, String, Float, Boolean, DateTime, Integer, Enum, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base
import uuid
import enum


class AlertType(str, enum.Enum):
    PRICE_UP = "PRICE_UP"      # 价格上穿
    PRICE_DOWN = "PRICE_DOWN"   # 价格下穿
    PROFIT = "PROFIT"           # 盈利达标
    LOSS = "LOSS"              # 亏损止损
    CHANGE_RATE = "CHANGE_RATE" # 涨跌幅
    VOLUME = "VOLUME"          # 量能异动
    RISK_LEVEL = "RISK_LEVEL"  # 风控等级


class ThresholdType(str, enum.Enum):
    UP = "UP"    # 上穿阈值
    DOWN = "DOWN"  # 下穿阈值


class AlertRule(Base):
    __tablename__ = "alert_rules"
    
    id = Column(String(36), primary_key=True, default=lambda: uuid.uuid4().hex)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    name = Column(String(100), nullable=False)
    alert_type = Column(String(20), nullable=False)  # PRICE_UP/PRICE_DOWN/PROFIT/LOSS/CHANGE_RATE
    stock_code = Column(String(10), nullable=True)
    stock_name = Column(String(50), nullable=True)
    threshold_value = Column(Float, nullable=False)
    threshold_type = Column(String(10), default="UP")  # UP/DOWN
    notify_browser = Column(Boolean, default=True)
    notify_sound = Column(Boolean, default=True)
    notify_feishu = Column(Boolean, default=False)
    notify_wecom = Column(Boolean, default=False)
    is_enabled = Column(Boolean, default=True)
    last_triggered_at = Column(DateTime, nullable=True)
    trigger_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    user = relationship("User", back_populates="alert_rules")
