from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime


class RiskRuleBase(BaseModel):
    name: str
    risk_level: str
    rule_config: Dict[str, Any] = {}
    action: str = "WARN"


class RiskRuleCreate(RiskRuleBase):
    pass


class RiskRuleUpdate(BaseModel):
    name: Optional[str] = None
    risk_level: Optional[str] = None
    rule_config: Optional[Dict[str, Any]] = None
    action: Optional[str] = None
    is_enabled: Optional[bool] = None


class RiskRule(RiskRuleBase):
    id: str
    user_id: str
    is_enabled: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class RiskStatus(BaseModel):
    risk_level: str
    risk_name: str
    current_value: float
    threshold_value: float
    ratio: float
    status: str  # SAFE/WARNING/DANGER
    message: str


class RiskCheckResult(BaseModel):
    overall_status: str  # SAFE/WARNING/DANGER
    risk_level: int  # 1-5
    risks: List[RiskStatus] = []
    account_value: float
    position_ratio: float
    cash_ratio: float
