from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime
from pydantic import BaseModel

from app.db.session import get_db
from app.db.models import Customer, CampaignResponse, AuditLog
from app.schemas.campaign import CampaignTriggerRequest, CampaignResponseSchema
from app.services.notification_service import notification_service
from app.core.security import get_current_user
from app.db.models.user import User

router = APIRouter(prefix="/campaigns", tags=["Campaigns"])

class RespondOfferRequest(BaseModel):
    customer_id: str
    action_offered: str
    channel: str = "web_portal"
    response_status: str # accepted, rejected, ignored

@router.post("/trigger", response_model=CampaignResponseSchema, status_code=status.HTTP_201_CREATED)
def trigger_campaign(
    payload: CampaignTriggerRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    customer = db.query(Customer).filter(Customer.customer_id == payload.customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    offer_text = payload.predicted_offer or f"Special Offer for {payload.action_offered}"

    notif_res = notification_service.send_notification(
        customer_email=customer.email,
        customer_phone=customer.phone or "N/A",
        channel=payload.channel,
        action_offered=payload.action_offered,
        offer_details=offer_text
    )

    campaign_log = CampaignResponse(
        customer_id=customer.customer_id,
        channel=payload.channel,
        action_offered=payload.action_offered,
        sent_at=datetime.utcnow(),
        status="delivered" if notif_res["success"] else "failed"
    )
    db.add(campaign_log)

    audit = AuditLog(
        user_id=current_user.user_id,
        action="TRIGGER_CAMPAIGN",
        details={
            "customer_id": customer.customer_id,
            "channel": payload.channel,
            "action_offered": payload.action_offered,
            "triggered_by": current_user.email
        }
    )
    db.add(audit)

    db.commit()
    db.refresh(campaign_log)
    return campaign_log

@router.post("/respond", status_code=status.HTTP_200_OK)
def respond_to_offer(
    payload: RespondOfferRequest,
    db: Session = Depends(get_db)
):
    customer = db.query(Customer).filter(Customer.customer_id == payload.customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    response_log = CampaignResponse(
        customer_id=customer.customer_id,
        channel=payload.channel,
        action_offered=payload.action_offered,
        sent_at=datetime.utcnow(),
        status=payload.response_status,
        responded_at=datetime.utcnow()
    )
    db.add(response_log)
    db.commit()

    return {
        "status": "success",
        "message": f"Offer response '{payload.response_status}' recorded for customer {customer.name}."
    }

@router.get("/{campaign_id}/status", response_model=CampaignResponseSchema)
def get_campaign_status(
    campaign_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    campaign = db.query(CampaignResponse).filter(CampaignResponse.campaign_id == campaign_id).first()
    if not campaign:
        campaign = db.query(CampaignResponse).filter(CampaignResponse.response_id == campaign_id).first()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    return campaign
