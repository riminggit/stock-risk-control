from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.user import User
from app.models.alert import AlertRule
from app.schemas.alert import AlertRule, AlertRuleCreate, AlertRuleUpdate
from app.core.security import get_current_user

router = APIRouter(prefix="/api/alerts", tags=["预警"])


@router.get("", response_model=List[AlertRule])
async def get_alerts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return db.query(AlertRule).filter(
        AlertRule.user_id == current_user.id
    ).order_by(AlertRule.created_at.desc()).all()


@router.post("", response_model=AlertRule)
async def create_alert(
    data: AlertRuleCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    alert = AlertRule(
        user_id=current_user.id,
        name=data.name,
        alert_type=data.alert_type,
        stock_code=data.stock_code,
        stock_name=data.stock_name,
        threshold_value=data.threshold_value,
        threshold_type=data.threshold_type,
        notify_browser=data.notify_browser,
        notify_sound=data.notify_sound,
        notify_feishu=data.notify_feishu,
        notify_wecom=data.notify_wecom,
    )
    db.add(alert)
    db.commit()
    db.refresh(alert)
    return alert


@router.put("/{alert_id}", response_model=AlertRule)
async def update_alert(
    alert_id: str,
    data: AlertRuleUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    alert = db.query(AlertRule).filter(
        AlertRule.id == alert_id,
        AlertRule.user_id == current_user.id
    ).first()
    if not alert:
        raise HTTPException(status_code=404, detail="预警规则不存在")
    
    for key, value in data.dict(exclude_unset=True).items():
        setattr(alert, key, value)
    
    db.commit()
    db.refresh(alert)
    return alert


@router.delete("/{alert_id}")
async def delete_alert(
    alert_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    alert = db.query(AlertRule).filter(
        AlertRule.id == alert_id,
        AlertRule.user_id == current_user.id
    ).first()
    if not alert:
        raise HTTPException(status_code=404, detail="预警规则不存在")
    
    db.delete(alert)
    db.commit()
    return {"message": "删除成功"}
