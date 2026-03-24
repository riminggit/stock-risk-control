from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class PositionBase(BaseModel):
    stock_code: str
    stock_name: str


class PositionCreate(PositionBase):
    shares: int
    cost_price: float
    current_price: Optional[float] = None
    target_price: Optional[float] = None
    stop_loss_price: Optional[float] = None
    strategy: Optional[str] = None


class PositionUpdate(BaseModel):
    stock_code: Optional[str] = None
    stock_name: Optional[str] = None
    shares: Optional[int] = None
    cost_price: Optional[float] = None
    current_price: Optional[float] = None
    target_price: Optional[float] = None
    stop_loss_price: Optional[float] = None
    strategy: Optional[str] = None
    is_enabled: Optional[bool] = None
    notes: Optional[str] = None


class Position(PositionBase):
    id: str
    user_id: str
    shares: int
    available_shares: int
    cost_price: float
    current_price: Optional[float] = None
    target_price: Optional[float] = None
    stop_loss_price: Optional[float] = None
    strategy: Optional[str] = None
    is_enabled: bool
    notes: Optional[str] = None
    profit_loss: float = 0
    profit_loss_ratio: float = 0
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class PositionStats(BaseModel):
    total_positions: int
    total_value: float
    total_cost: float
    total_profit_loss: float
    profit_loss_ratio: float
