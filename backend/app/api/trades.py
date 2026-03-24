from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
from app.database import get_db
from app.models.user import User
from app.models.trade import Trade
from app.schemas.trade import Trade, TradeCreate, TradeStats
from app.core.security import get_current_user

router = APIRouter(prefix="/api/trades", tags=["交易"])


@router.get("", response_model=List[Trade])
async def get_trades(
    stock_code: Optional[str] = None,
    direction: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Trade).filter(Trade.user_id == current_user.id)
    if stock_code:
        query = query.filter(Trade.stock_code == stock_code)
    if direction:
        query = query.filter(Trade.direction == direction)
    return query.order_by(Trade.trade_time.desc()).limit(100).all()


@router.post("", response_model=Trade)
async def create_trade(
    data: TradeCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    amount = data.price * data.shares
    trade = Trade(
        user_id=current_user.id,
        position_id=data.position_id,
        stock_code=data.stock_code,
        stock_name=data.stock_name,
        direction=data.direction,
        price=data.price,
        shares=data.shares,
        amount=amount,
        commission=data.commission,
        stamp_tax=data.stamp_tax,
        strategy=data.strategy,
        trade_time=data.trade_time or datetime.utcnow(),
        notes=data.notes,
    )
    db.add(trade)
    db.commit()
    db.refresh(trade)
    return trade


@router.get("/stats", response_model=TradeStats)
async def get_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    trades = db.query(Trade).filter(Trade.user_id == current_user.id).all()
    
    buy_count = sum(1 for t in trades if t.direction == "BUY")
    sell_count = sum(1 for t in trades if t.direction == "SELL")
    total_buy = sum(t.amount for t in trades if t.direction == "BUY")
    total_sell = sum(t.amount for t in trades if t.direction == "SELL")
    
    return TradeStats(
        total_trades=len(trades),
        buy_count=buy_count,
        sell_count=sell_count,
        total_amount=round(total_buy + total_sell, 2),
        total_profit=round(total_sell - total_buy, 2),
        win_rate=round(sell_count / len(trades) * 100, 2) if trades else 0
    )
