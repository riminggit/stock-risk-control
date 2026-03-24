from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class AlertRuleBase(BaseModel):
    name: str
    alert_type: str
    stock_code: Optional[str] = None
    stock_name: Optional[str] = None
    threshold_value: float
    threshold_type: str = "UP"


class AlertRuleCreate(AlertRuleBase):
    notify_browser: bool = True
    notify_sound: bool = True
    notify_feishu: bool = False
    notify_wecom: bool = False


class AlertRuleUpdate(BaseModel):
    name: Optional[str] = None
    alert_type: Optional[str] = None
    stock_code: Optional[str] = None
    stock_name: Optional[str] = None
    threshold_value: Optional[float] = None
    threshold_type: Optional[str] = None
    notify_browser: Optional[bool] = None
    notify_sound: Optional[bool] = None
    notify_feishu: Optional[bool] = None
    notify_wecom: Optional[bool] = None
    is_enabled: Optional[bool] = None


class AlertRule(AlertRuleBase):
    id: str
    user_id: str
    notify_browser: bool
    notify_sound: bool
    notify_feishu: bool
    notify_wecom: bool
    is_enabled: bool
    last_triggered_at: Optional[datetime] = None
    trigger_count: int = 0
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
