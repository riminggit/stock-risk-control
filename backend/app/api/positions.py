from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.models.user import User
from app.models.position import Position
from app.schemas.position import Position, PositionCreate, PositionUpdate, PositionStats
from app.core.security import get_current_user
from app.core.market import market_service

router = APIRouter(prefix="/api/positions", tags=["持仓"])


@router.get("", response_model=List[Position])
async def get_positions(
    stock_code: Optional[str] = None,
    strategy: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Position).filter(Position.user_id == current_user.id)
    if stock_code:
        query = query.filter(Position.stock_code == stock_code)
    if strategy:
        query = query.filter(Position.strategy == strategy)
    
    positions = query.order_by(Position.created_at.desc()).all()
    
    # 获取实时价格
    codes = [p.stock_code for p in positions]
    prices = await market_service.get_multiple_prices(codes)
    
    result = []
    for pos in positions:
        price_data = prices.get(pos.stock_code, {})
        current_price = price_data.get("current_price", pos.current_price or pos.cost_price)
        cost_total = pos.cost_price * pos.shares
        current_total = current_price * pos.shares
        profit_loss = current_total - cost_total
        profit_ratio = (profit_loss / cost_total * 100) if cost_total > 0 else 0
        
        pos_dict = {
            "id": pos.id,
            "user_id": pos.user_id,
            "stock_code": pos.stock_code,
            "stock_name": pos.stock_name,
            "shares": pos.shares,
            "available_shares": pos.available_shares,
            "cost_price": pos.cost_price,
            "current_price": current_price,
            "target_price": pos.target_price,
            "stop_loss_price": pos.stop_loss_price,
            "strategy": pos.strategy,
            "is_enabled": pos.is_enabled,
            "notes": pos.notes,
            "profit_loss": round(profit_loss, 2),
            "profit_loss_ratio": round(profit_ratio, 2),
            "created_at": pos.created_at,
            "updated_at": pos.updated_at,
        }
        result.append(Position(**pos_dict))
    
    return result


@router.post("", response_model=Position)
async def create_position(
    data: PositionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    position = Position(
        user_id=current_user.id,
        stock_code=data.stock_code,
        stock_name=data.stock_name,
        shares=data.shares,
        available_shares=data.shares,
        cost_price=data.cost_price,
        current_price=data.current_price or data.cost_price,
        target_price=data.target_price,
        stop_loss_price=data.stop_loss_price,
        strategy=data.strategy,
    )
    db.add(position)
    db.commit()
    db.refresh(position)
    return position


@router.get("/stats", response_model=PositionStats)
async def get_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    positions = db.query(Position).filter(
        Position.user_id == current_user.id,
        Position.is_enabled == True
    ).all()
    
    codes = [p.stock_code for p in positions]
    prices = await market_service.get_multiple_prices(codes)
    
    total_cost = 0
    total_value = 0
    
    for pos in positions:
        cost = pos.cost_price * pos.shares
        total_cost += cost
        price = prices.get(pos.stock_code, {}).get("current_price", pos.current_price or pos.cost_price)
        total_value += price * pos.shares
    
    profit_loss = total_value - total_cost
    profit_ratio = (profit_loss / total_cost * 100) if total_cost > 0 else 0
    
    return PositionStats(
        total_positions=len(positions),
        total_value=round(total_value, 2),
        total_cost=round(total_cost, 2),
        total_profit_loss=round(profit_loss, 2),
        profit_loss_ratio=round(profit_ratio, 2)
    )


@router.put("/{position_id}", response_model=Position)
async def update_position(
    position_id: str,
    data: PositionUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    position = db.query(Position).filter(
        Position.id == position_id,
        Position.user_id == current_user.id
    ).first()
    if not position:
        raise HTTPException(status_code=404, detail="持仓不存在")
    
    for key, value in data.dict(exclude_unset=True).items():
        setattr(position, key, value)
    
    db.commit()
    db.refresh(position)
    return position


@router.delete("/{position_id}")
async def delete_position(
    position_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    position = db.query(Position).filter(
        Position.id == position_id,
        Position.user_id == current_user.id
    ).first()
    if not position:
        raise HTTPException(status_code=404, detail="持仓不存在")
    
    db.delete(position)
    db.commit()
    return {"message": "删除成功"}
