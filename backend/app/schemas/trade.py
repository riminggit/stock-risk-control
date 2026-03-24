from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class TradeBase(BaseModel):
    stock_code: str
    stock_name: str


class TradeCreate(TradeBase):
    position_id: Optional[str] = None
    direction: str  # BUY/SELL
    price: float
    shares: int
    commission: float = 0
    stamp_tax: float = 0
    strategy: Optional[str] = None
    trade_time: Optional[datetime] = None
    notes: Optional[str] = None


class Trade(TradeBase):
    id: str
    user_id: str
    position_id: Optional[str] = None
    direction: str
    price: float
    shares: int
    amount: float
    commission: float
    stamp_tax: float
    strategy: Optional[str] = None
    trade_time: datetime
    notes: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class TradeStats(BaseModel):
    total_trades: int
    buy_count: int
    sell_count: int
    total_amount: float
    total_profit: float
    win_rate: float
