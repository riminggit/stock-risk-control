from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.user import User
from app.models.risk import RiskRule
from app.models.position import Position
from app.schemas.risk import RiskRule, RiskRuleCreate, RiskRuleUpdate, RiskStatus, RiskCheckResult
from app.core.security import get_current_user
from app.core.market import market_service

router = APIRouter(prefix="/api/risk", tags=["风控"])


@router.get("/rules", response_model=List[RiskRule])
async def get_rules(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return db.query(RiskRule).filter(
        RiskRule.user_id == current_user.id
    ).order_by(RiskRule.created_at.desc()).all()


@router.post("/rules", response_model=RiskRule)
async def create_rule(
    data: RiskRuleCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    rule = RiskRule(
        user_id=current_user.id,
        name=data.name,
        risk_level=data.risk_level,
        rule_config=data.rule_config,
        action=data.action,
    )
    db.add(rule)
    db.commit()
    db.refresh(rule)
    return rule


@router.put("/rules/{rule_id}", response_model=RiskRule)
async def update_rule(
    rule_id: str,
    data: RiskRuleUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    rule = db.query(RiskRule).filter(
        RiskRule.id == rule_id,
        RiskRule.user_id == current_user.id
    ).first()
    if not rule:
        raise HTTPException(status_code=404, detail="风控规则不存在")
    
    for key, value in data.dict(exclude_unset=True).items():
        setattr(rule, key, value)
    
    db.commit()
    db.refresh(rule)
    return rule


@router.delete("/rules/{rule_id}")
async def delete_rule(
    rule_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    rule = db.query(RiskRule).filter(
        RiskRule.id == rule_id,
        RiskRule.user_id == current_user.id
    ).first()
    if not rule:
        raise HTTPException(status_code=404, detail="风控规则不存在")
    
    db.delete(rule)
    db.commit()
    return {"message": "删除成功"}


@router.get("/status", response_model=RiskCheckResult)
async def check_status(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    positions = db.query(Position).filter(
        Position.user_id == current_user.id,
        Position.is_enabled == True
    ).all()
    
    codes = [p.stock_code for p in positions]
    prices = await market_service.get_multiple_prices(codes)
    
    total_capital = 1000000  # 默认100万
    total_cost = 0
    total_value = 0
    risks = []
    
    for pos in positions:
        cost = pos.cost_price * pos.shares
        total_cost += cost
        price = prices.get(pos.stock_code, {}).get("current_price", pos.current_price or pos.cost_price)
        total_value += price * pos.shares
        
        # 检查单票亏损
        loss_ratio = (pos.cost_price - price) / pos.cost_price if pos.cost_price > 0 else 0
        if loss_ratio > 0.08:  # 超过8%亏损
            risks.append(RiskStatus(
                risk_level="STOCK",
                risk_name=f"{pos.stock_name} 止损风险",
                current_value=round(loss_ratio * 100, 2),
                threshold_value=8.0,
                ratio=round(loss_ratio / 0.08 * 100, 2),
                status="DANGER" if loss_ratio > 0.1 else "WARNING",
                message=f"{pos.stock_name} 亏损 {round(loss_ratio * 100, 2)}%"
            ))
    
    position_ratio = total_value / total_capital if total_capital > 0 else 0
    
    # 检查仓位
    if position_ratio > 0.8:
        risks.append(RiskStatus(
            risk_level="ACCOUNT",
            risk_name="仓位超限",
            current_value=round(position_ratio * 100, 2),
            threshold_value=80.0,
            ratio=round(position_ratio / 0.8 * 100, 2),
            status="DANGER",
            message=f"当前仓位 {round(position_ratio * 100, 2)}%，超过80%限制"
        ))
    
    danger_count = sum(1 for r in risks if r.status == "DANGER")
    
    return RiskCheckResult(
        overall_status="DANGER" if danger_count > 0 else "SAFE",
        risk_level=5 if danger_count > 0 else 1,
        risks=risks,
        account_value=round(total_value, 2),
        position_ratio=round(position_ratio * 100, 2),
        cash_ratio=round((1 - position_ratio) * 100, 2)
    )
