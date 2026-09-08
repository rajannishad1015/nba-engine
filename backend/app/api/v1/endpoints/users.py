"""
User-facing API endpoints for the NBA Engine customer portal.
Covers: profile, accounts, transactions, loans, cards, predictions, events.
"""
import random
from datetime import datetime, timedelta
from typing import Any, Dict
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.rbac import get_current_user_payload
from app.models.user import User
from app.models.account import Account
from app.models.transaction import Transaction
from app.models.loan import Loan
from app.models.card import Card
from app.models.prediction import Prediction
from app.models.event import Event
from app.services.nba_service import nba_engine

router = APIRouter()


def _get_user(current_user: dict, db: Session) -> User:
    user_id = current_user.get("sub")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


def _ensure_seed_data(user: User, db: Session):
    """Auto-seed realistic banking data for demo users or initialize fresh account for new users."""
    if db.query(Account).filter(Account.user_id == user.id).count() > 0:
        return

    is_demo_user = (user.phone == "9876543210" or user.email in ["raj.sharma@example.com", "demo@nba.com", "user_3210@example.com"])

    if is_demo_user:
        savings = Account(user_id=user.id, account_type="SAVINGS", balance=124560.00,
                          account_number=f"SB{random.randint(10000000,99999999)}", status="ACTIVE")
        current = Account(user_id=user.id, account_type="CURRENT", balance=75340.25,
                          account_number=f"CA{random.randint(10000000,99999999)}", status="ACTIVE")
        fd      = Account(user_id=user.id, account_type="FD",      balance=250000.00,
                          account_number=f"FD{random.randint(10000000,99999999)}", status="ACTIVE")
        db.add_all([savings, current, fd])
        db.flush()

        txns = [
            Transaction(account_id=savings.id, type="DEBIT",  amount=650.00,    counterparty="Zomato",                status="COMPLETED", timestamp=datetime.utcnow()-timedelta(days=2)),
            Transaction(account_id=savings.id, type="CREDIT", amount=90000.00,  counterparty="Salary Credit",         status="COMPLETED", timestamp=datetime.utcnow()-timedelta(days=4)),
            Transaction(account_id=savings.id, type="DEBIT",  amount=1299.00,   counterparty="Amazon Pay",            status="COMPLETED", timestamp=datetime.utcnow()-timedelta(days=5)),
            Transaction(account_id=savings.id, type="DEBIT",  amount=1850.00,   counterparty="Electricity Bill",      status="COMPLETED", timestamp=datetime.utcnow()-timedelta(days=6)),
            Transaction(account_id=savings.id, type="DEBIT",  amount=2000.00,   counterparty="UPI Transfer to Rahul", status="COMPLETED", timestamp=datetime.utcnow()-timedelta(days=7)),
            Transaction(account_id=savings.id, type="CREDIT", amount=5000.00,   counterparty="Cashback Reward",       status="COMPLETED", timestamp=datetime.utcnow()-timedelta(days=10)),
            Transaction(account_id=savings.id, type="DEBIT",  amount=3500.00,   counterparty="Swiggy Instamart",      status="COMPLETED", timestamp=datetime.utcnow()-timedelta(days=12)),
            Transaction(account_id=savings.id, type="DEBIT",  amount=12000.00,  counterparty="Rent Transfer",         status="COMPLETED", timestamp=datetime.utcnow()-timedelta(days=15)),
            Transaction(account_id=savings.id, type="CREDIT", amount=2500.00,   counterparty="Freelance Payment",     status="COMPLETED", timestamp=datetime.utcnow()-timedelta(days=18)),
            Transaction(account_id=savings.id, type="DEBIT",  amount=8500.00,   counterparty="Flipkart",              status="COMPLETED", timestamp=datetime.utcnow()-timedelta(days=20)),
        ]
        db.add_all(txns)

        loans = [
            Loan(user_id=user.id, product_type="HOME_LOAN",     amount=5000000, tenure=240, interest_rate=8.40,  status="IN_REVIEW"),
            Loan(user_id=user.id, product_type="PERSONAL_LOAN", amount=750000,  tenure=48,  interest_rate=10.49, status="APPROVED"),
        ]
        db.add_all(loans)

        cards = [
            Card(user_id=user.id, card_type="DEBIT",  masked_number="XXXX XXXX XXXX 1234", limit=100000, status="ACTIVE"),
            Card(user_id=user.id, card_type="CREDIT", masked_number="XXXX XXXX XXXX 5678", limit=200000, status="ACTIVE"),
        ]
        db.add_all(cards)

        offers = [
            Prediction(user_id=user.id, model_version="v1.0.0-xgboost", predicted_action="Home_Loan",
                       channel="WHATSAPP", best_time="Morning_09_12", confidence_score=0.91, offer_amount=5000000, status="PENDING"),
            Prediction(user_id=user.id, model_version="v1.0.0-xgboost", predicted_action="Personal_Loan",
                       channel="WHATSAPP", best_time="Morning_09_12", confidence_score=0.88, offer_amount=750000,  status="PENDING"),
            Prediction(user_id=user.id, model_version="v1.0.0-xgboost", predicted_action="Credit_Card_Upgrade",
                       channel="EMAIL",    best_time="Evening_18_21", confidence_score=0.85, offer_amount=None,    status="PENDING"),
        ]
        db.add_all(offers)
        db.commit()
    else:
        # Genuine New Customer: Clean single Savings Account with 0 balance
        savings = Account(user_id=user.id, account_type="SAVINGS", balance=0.00,
                          account_number=f"SB{random.randint(10000000,99999999)}", status="ACTIVE")
        card = Card(user_id=user.id, card_type="DEBIT", masked_number=f"XXXX XXXX XXXX {random.randint(1000,9999)}", limit=50000, status="ACTIVE")
        db.add_all([savings, card])
        db.commit()


# ─── PROFILE ─────────────────────────────────────────────────────────────────
@router.get("/me")
def get_my_profile(current_user: dict = Depends(get_current_user_payload), db: Session = Depends(get_db)) -> Dict[str, Any]:
    user = _get_user(current_user, db)
    _ensure_seed_data(user, db)
    return {
        "id": user.id, "name": user.name, "phone": user.phone, "email": user.email,
        "kyc_status": user.kyc_status, "credit_score": user.credit_score,
        "salary_band": user.salary_band, "is_active": user.is_active,
        "created_at": user.created_at.isoformat() if user.created_at else None,
    }


@router.put("/me")
def update_my_profile(payload: Dict[str, Any], current_user: dict = Depends(get_current_user_payload), db: Session = Depends(get_db)) -> Dict[str, Any]:
    user = _get_user(current_user, db)
    if "name" in payload and payload["name"]:
        user.name = payload["name"]
    if "email" in payload and payload["email"]:
        user.email = payload["email"]
    if "phone" in payload and payload["phone"]:
        user.phone = payload["phone"]
    if "salary_band" in payload and payload["salary_band"]:
        user.salary_band = payload["salary_band"]
    db.commit()
    db.refresh(user)
    return {
        "id": user.id, "name": user.name, "phone": user.phone, "email": user.email,
        "kyc_status": user.kyc_status, "credit_score": user.credit_score,
        "salary_band": user.salary_band, "is_active": user.is_active,
        "created_at": user.created_at.isoformat() if user.created_at else None,
    }



# ─── ACCOUNTS ────────────────────────────────────────────────────────────────
@router.get("/accounts")
def get_accounts(current_user: dict = Depends(get_current_user_payload), db: Session = Depends(get_db)) -> Dict[str, Any]:
    user = _get_user(current_user, db)
    _ensure_seed_data(user, db)
    accounts = db.query(Account).filter(Account.user_id == user.id).all()
    result = [{"id": a.id, "account_type": a.account_type, "account_number": a.account_number,
               "balance": float(a.balance), "status": a.status} for a in accounts]
    return {"accounts": result, "total_balance": sum(a["balance"] for a in result)}


@router.post("/accounts/open", status_code=201)
def open_account(payload: Dict[str, Any], current_user: dict = Depends(get_current_user_payload), db: Session = Depends(get_db)):
    user = _get_user(current_user, db)
    acc_type = payload.get("account_type", "CURRENT").upper()
    if acc_type not in ["SAVINGS", "CURRENT", "FD"]:
        raise HTTPException(status_code=400, detail="Invalid account type. Choose SAVINGS, CURRENT, or FD.")
    
    initial_deposit = float(payload.get("initial_deposit", 0.0))
    prefix = "CA" if acc_type == "CURRENT" else ("FD" if acc_type == "FD" else "SB")
    acc_num = f"{prefix}{random.randint(10000000, 99999999)}"

    # If funded from existing savings account
    source_acc_id = payload.get("source_account_id")
    if initial_deposit > 0 and source_acc_id:
        source_acc = db.query(Account).filter(Account.id == source_acc_id, Account.user_id == user.id).first()
        if not source_acc or float(source_acc.balance) < initial_deposit:
            raise HTTPException(status_code=400, detail="Insufficient funds in source account for initial deposit")
        source_acc.balance = float(source_acc.balance) - initial_deposit
        debit_txn = Transaction(
            account_id=source_acc.id,
            type="DEBIT",
            amount=initial_deposit,
            counterparty=f"Fund New {acc_type.title()} Account ({acc_num})",
            status="COMPLETED",
            timestamp=datetime.utcnow()
        )
        db.add(debit_txn)

    new_acc = Account(
        user_id=user.id,
        account_type=acc_type,
        balance=initial_deposit,
        account_number=acc_num,
        status="ACTIVE"
    )
    db.add(new_acc)
    db.flush()

    if initial_deposit > 0:
        credit_txn = Transaction(
            account_id=new_acc.id,
            type="CREDIT",
            amount=initial_deposit,
            counterparty="Initial Account Opening Deposit",
            status="COMPLETED",
            timestamp=datetime.utcnow()
        )
        db.add(credit_txn)

    db.commit()
    db.refresh(new_acc)
    return {
        "message": f"New {acc_type.title()} Account opened successfully!",
        "account": {
            "id": new_acc.id,
            "account_type": new_acc.account_type,
            "account_number": new_acc.account_number,
            "balance": float(new_acc.balance),
            "status": new_acc.status
        }
    }


@router.post("/accounts/chequebook/order", status_code=201)
def order_chequebook(payload: Dict[str, Any], current_user: dict = Depends(get_current_user_payload), db: Session = Depends(get_db)):
    user = _get_user(current_user, db)
    account_id = payload.get("account_id")
    leaves = int(payload.get("leaves", 25))
    address = payload.get("delivery_address", "Registered Address, New Delhi, India")
    
    account = db.query(Account).filter(Account.id == account_id, Account.user_id == user.id).first() if account_id else None
    if not account:
        account = db.query(Account).filter(Account.user_id == user.id).first()
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")

    order_id = f"CHQ-2026-{random.randint(10000, 99999)}"
    
    event = Event(
        user_id=user.id,
        event_type="CHEQUEBOOK_ORDER",
        metadata_json=f'{{"order_id": "{order_id}", "leaves": {leaves}, "account_number": "{account.account_number}"}}',
        timestamp=datetime.utcnow()
    )
    db.add(event)
    db.commit()

    return {
        "message": f"Cheque book order with {leaves} leaves placed successfully!",
        "order_id": order_id,
        "leaves": leaves,
        "account_number": account.account_number,
        "delivery_address": address,
        "estimated_delivery": (datetime.utcnow() + timedelta(days=3)).strftime("%d %b %Y"),
        "status": "PROCESSING"
    }


@router.post("/accounts/statement/download")
def download_statement(payload: Dict[str, Any], current_user: dict = Depends(get_current_user_payload), db: Session = Depends(get_db)):
    user = _get_user(current_user, db)
    account_id = payload.get("account_id")
    period = payload.get("period", "Last 3 Months")
    fmt = payload.get("format", "PDF").upper()

    account = db.query(Account).filter(Account.id == account_id, Account.user_id == user.id).first() if account_id else None
    if not account:
        account = db.query(Account).filter(Account.user_id == user.id).first()
    
    txns = []
    if account:
        txns = db.query(Transaction).filter(Transaction.account_id == account.id).order_by(Transaction.timestamp.desc()).all()
    
    statement_id = f"STM-2026-{random.randint(100000, 999999)}"
    return {
        "statement_id": statement_id,
        "account_number": account.account_number if account else "N/A",
        "period": period,
        "format": fmt,
        "generated_at": datetime.utcnow().isoformat(),
        "total_transactions": len(txns),
        "closing_balance": float(account.balance) if account else 0.0,
        "message": f"Statement for {period} generated successfully in {fmt} format."
    }



# ─── TRANSACTIONS ────────────────────────────────────────────────────────────
@router.get("/transactions")
def get_transactions(
    limit: int = Query(default=20, le=100), offset: int = Query(default=0),
    current_user: dict = Depends(get_current_user_payload), db: Session = Depends(get_db)
) -> Dict[str, Any]:
    user = _get_user(current_user, db)
    _ensure_seed_data(user, db)
    account_ids = [a.id for a in db.query(Account).filter(Account.user_id == user.id).all()]
    if not account_ids:
        return {"transactions": [], "total": 0}
    q = db.query(Transaction).filter(Transaction.account_id.in_(account_ids)).order_by(Transaction.timestamp.desc())
    txns = q.offset(offset).limit(limit).all()
    return {
        "transactions": [{"id": t.id, "type": t.type, "amount": float(t.amount),
                          "counterparty": t.counterparty, "status": t.status,
                          "timestamp": t.timestamp.isoformat() if t.timestamp else None} for t in txns],
        "total": q.count()
    }


# ─── LOANS ───────────────────────────────────────────────────────────────────
@router.get("/loans")
def get_loans(current_user: dict = Depends(get_current_user_payload), db: Session = Depends(get_db)) -> Dict[str, Any]:
    user = _get_user(current_user, db)
    _ensure_seed_data(user, db)
    loans = db.query(Loan).filter(Loan.user_id == user.id).order_by(Loan.applied_at.desc()).all()

    def emi_calc(amount, rate, tenure):
        if not tenure or tenure <= 0:
            return 0
        r = (rate or 10.5) / 12 / 100
        try:
            return round((amount * r * (1 + r) ** tenure) / ((1 + r) ** tenure - 1))
        except Exception:
            return round(amount / tenure)

    results = []
    for l in loans:
        amt = float(l.amount)
        rate = float(l.interest_rate) if l.interest_rate else 10.49
        tenure = l.tenure or 12
        monthly_emi = emi_calc(amt, rate, tenure)
        
        # Simulated progress
        if l.status in ("APPROVED", "DISBURSED"):
            emis_paid = min(6, tenure)
            outstanding = max(0, round(amt - (emis_paid * (amt / tenure))))
            progress = round((emis_paid / tenure) * 100)
        else:
            emis_paid = 0
            outstanding = amt
            progress = 0

        results.append({
            "id": l.id,
            "account_no": f"LN-{l.id[:8].upper()}",
            "product_type": l.product_type,
            "amount": amt,
            "disbursed_amount": amt if l.status in ("APPROVED", "DISBURSED") else 0,
            "tenure": tenure,
            "interest_rate": rate,
            "status": l.status,
            "emi": monthly_emi,
            "emis_paid": emis_paid,
            "total_emis": tenure,
            "outstanding": outstanding,
            "progress": progress,
            "next_emi_date": "10 Oct 2026",
            "applied_at": l.applied_at.isoformat() if l.applied_at else None
        })
    return {"loans": results}


@router.post("/loans/apply", status_code=201)
def apply_loan(payload: Dict[str, Any], current_user: dict = Depends(get_current_user_payload), db: Session = Depends(get_db)):
    user = _get_user(current_user, db)
    product_type = payload.get("product_type", "PERSONAL_LOAN")
    amount = float(payload.get("amount", 100000))
    tenure = int(payload.get("tenure", 12))
    interest_rate = float(payload.get("interest_rate", 10.49))
    instant_disburse = bool(payload.get("instant_disburse", False))
    account_id = payload.get("account_id")

    status = "DISBURSED" if instant_disburse else "IN_REVIEW"
    loan = Loan(
        user_id=user.id,
        product_type=product_type,
        amount=amount,
        tenure=tenure,
        interest_rate=interest_rate,
        status=status
    )
    db.add(loan)
    db.commit()
    db.refresh(loan)

    disbursed_info = None
    if instant_disburse:
        if account_id:
            account = db.query(Account).filter(Account.id == account_id, Account.user_id == user.id).first()
        else:
            account = db.query(Account).filter(Account.user_id == user.id, Account.account_type == "SAVINGS").first()
            if not account:
                account = db.query(Account).filter(Account.user_id == user.id).first()
        
        if account:
            account.balance = float(account.balance) + amount
            txn = Transaction(
                account_id=account.id,
                type="CREDIT",
                amount=amount,
                counterparty=f"Loan Disbursal - {product_type.replace('_', ' ').title()} (Ref: LN-{loan.id[:8].upper()})",
                status="COMPLETED",
                timestamp=datetime.utcnow()
            )
            db.add(txn)
            db.commit()
            db.refresh(account)
            disbursed_info = {
                "account_number": account.account_number,
                "new_balance": float(account.balance)
            }

    ref_no = f"APP-LN-{random.randint(10000, 99999)}"
    return {
        "message": "Loan sanctioned and disbursed immediately!" if instant_disburse else "Loan application submitted successfully",
        "loan_id": loan.id,
        "ref_no": ref_no,
        "status": loan.status,
        "amount": amount,
        "disbursed": instant_disburse,
        "account_info": disbursed_info
    }


@router.post("/loans/pay-emi", status_code=200)
def pay_loan_emi(payload: Dict[str, Any], current_user: dict = Depends(get_current_user_payload), db: Session = Depends(get_db)):
    user = _get_user(current_user, db)
    loan_id = payload.get("loan_id")
    account_id = payload.get("account_id")
    amount = float(payload.get("amount", 0))

    if not loan_id:
        raise HTTPException(status_code=400, detail="Loan ID is required")
    loan = db.query(Loan).filter(Loan.id == loan_id, Loan.user_id == user.id).first()
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")

    if amount <= 0:
        r = float(loan.interest_rate or 10.5) / 12 / 100
        n = loan.tenure or 12
        amt = float(loan.amount)
        amount = round((amt * r * (1 + r) ** n) / ((1 + r) ** n - 1)) if n > 0 else 5000

    if account_id:
        account = db.query(Account).filter(Account.id == account_id, Account.user_id == user.id).first()
    else:
        account = db.query(Account).filter(Account.user_id == user.id, Account.account_type == "SAVINGS").first()
        if not account:
            account = db.query(Account).filter(Account.user_id == user.id).first()

    if not account:
        raise HTTPException(status_code=400, detail="No active account found for EMI deduction")

    if float(account.balance) < amount:
        raise HTTPException(status_code=400, detail=f"Insufficient funds in account {account.account_number}. Available balance: ₹{float(account.balance):,.2f}")

    account.balance = float(account.balance) - amount
    txn = Transaction(
        account_id=account.id,
        type="DEBIT",
        amount=amount,
        counterparty=f"EMI Repayment - {loan.product_type.replace('_', ' ').title()} (Ref: LN-{loan.id[:8].upper()})",
        status="COMPLETED",
        timestamp=datetime.utcnow()
    )
    db.add(txn)
    db.commit()
    db.refresh(account)

    utr = f"BBPS{random.randint(100000000000, 999999999999)}"
    return {
        "message": "EMI paid successfully",
        "utr": utr,
        "loan_id": loan.id,
        "loan_type": loan.product_type,
        "amount": amount,
        "account_number": account.account_number,
        "new_balance": float(account.balance),
        "paid_at": datetime.utcnow().isoformat()
    }


@router.post("/loans/disburse", status_code=200)
def disburse_loan(payload: Dict[str, Any], current_user: dict = Depends(get_current_user_payload), db: Session = Depends(get_db)):
    user = _get_user(current_user, db)
    loan_id = payload.get("loan_id")
    account_id = payload.get("account_id")
    
    if loan_id:
        loan = db.query(Loan).filter(Loan.id == loan_id, Loan.user_id == user.id).first()
        if not loan:
            raise HTTPException(status_code=404, detail="Loan not found")
        loan.status = "DISBURSED"
        amount = float(loan.amount)
        product_type = loan.product_type
    else:
        amount = float(payload.get("amount", 200000))
        product_type = payload.get("product_type", "PERSONAL_LOAN")
        tenure = int(payload.get("tenure", 24))
        interest_rate = float(payload.get("interest_rate", 10.49))
        loan = Loan(
            user_id=user.id,
            product_type=product_type,
            amount=amount,
            tenure=tenure,
            interest_rate=interest_rate,
            status="DISBURSED"
        )
        db.add(loan)

    if account_id:
        account = db.query(Account).filter(Account.id == account_id, Account.user_id == user.id).first()
    else:
        account = db.query(Account).filter(Account.user_id == user.id, Account.account_type == "SAVINGS").first()
        if not account:
            account = db.query(Account).filter(Account.user_id == user.id).first()

    if not account:
        raise HTTPException(status_code=400, detail="No active account found to credit funds")

    account.balance = float(account.balance) + amount
    txn = Transaction(
        account_id=account.id,
        type="CREDIT",
        amount=amount,
        counterparty=f"Pre-Approved Loan Disbursal - {product_type.replace('_', ' ').title()}",
        status="COMPLETED",
        timestamp=datetime.utcnow()
    )
    db.add(txn)
    db.commit()
    db.refresh(loan)
    db.refresh(account)

    return {
        "message": f"Loan amount of ₹{amount:,.2f} disbursed to account {account.account_number} successfully!",
        "loan_id": loan.id,
        "amount": amount,
        "account_number": account.account_number,
        "new_balance": float(account.balance),
        "status": loan.status
    }


# ─── CARDS ───────────────────────────────────────────────────────────────────
@router.get("/cards")
def get_cards(current_user: dict = Depends(get_current_user_payload), db: Session = Depends(get_db)) -> Dict[str, Any]:
    user = _get_user(current_user, db)
    _ensure_seed_data(user, db)
    cards = db.query(Card).filter(Card.user_id == user.id).all()
    results = []
    for c in cards:
        limit_val = float(c.limit)
        is_credit = c.card_type == "CREDIT"
        outstanding = round(limit_val * 0.12, 2) if is_credit else 0
        min_due = round(outstanding * 0.05, 2) if is_credit else 0
        avail = limit_val - outstanding if is_credit else limit_val

        results.append({
            "id": c.id,
            "card_type": c.card_type,
            "variant": "Sapphire Metal Credit" if is_credit else "Global Platinum Debit",
            "network": "MASTERCARD" if is_credit else "VISA",
            "masked_number": c.masked_number,
            "expiry": "12/28",
            "holder": user.name.upper() if user.name else "ALICE SMITH",
            "limit": limit_val,
            "available_limit": avail,
            "outstanding": outstanding,
            "min_due": min_due,
            "due_date": "18 Oct 2026" if is_credit else None,
            "status": c.status,
            "controls": {
                "online": True,
                "contactless": True,
                "international": False,
                "atm": True,
                "ecommerce_limit": round(limit_val * 0.5),
                "atm_limit": 25000,
                "contactless_limit": 5000,
            }
        })
    return {"cards": results}


@router.post("/cards/apply", status_code=201)
def apply_card(payload: Dict[str, Any], current_user: dict = Depends(get_current_user_payload), db: Session = Depends(get_db)):
    user = _get_user(current_user, db)
    card_type = payload.get("card_type", "CREDIT").upper()
    variant = payload.get("variant", "Sapphire Metal Credit" if card_type == "CREDIT" else "Global Platinum Debit")
    limit_val = float(payload.get("limit", 300000 if card_type == "CREDIT" else 150000))
    
    last4 = f"{random.randint(1000, 9999)}"
    prefix = "5241" if card_type == "CREDIT" else "4532"
    masked = f"{prefix} **** **** {last4}"
    
    card = Card(
        user_id=user.id,
        card_type=card_type,
        masked_number=masked,
        limit=limit_val,
        status="ACTIVE"
    )
    db.add(card)
    db.commit()
    db.refresh(card)

    return {
        "message": f"Your new {variant} has been issued and activated!",
        "card": {
            "id": card.id,
            "card_type": card.card_type,
            "variant": variant,
            "network": "MASTERCARD" if card_type == "CREDIT" else "VISA",
            "masked_number": card.masked_number,
            "expiry": "10/30",
            "limit": float(card.limit),
            "available_limit": float(card.limit),
            "outstanding": 0,
            "status": card.status
        }
    }


@router.post("/cards/{card_id}/status")
def update_card_status(card_id: str, payload: Dict[str, Any], current_user: dict = Depends(get_current_user_payload), db: Session = Depends(get_db)):
    user = _get_user(current_user, db)
    card = db.query(Card).filter(Card.id == card_id, Card.user_id == user.id).first()
    if not card:
        raise HTTPException(status_code=404, detail="Card not found")
    
    new_status = payload.get("status", "ACTIVE").upper()
    if new_status not in ("ACTIVE", "BLOCKED", "FROZEN"):
        raise HTTPException(status_code=400, detail="Invalid status. Must be ACTIVE, BLOCKED, or FROZEN.")
    
    card.status = new_status
    db.commit()
    db.refresh(card)
    return {"message": f"Card has been marked as {new_status}", "card_id": card.id, "status": card.status}


@router.post("/cards/{card_id}/pin")
def update_card_pin(card_id: str, payload: Dict[str, Any], current_user: dict = Depends(get_current_user_payload), db: Session = Depends(get_db)):
    user = _get_user(current_user, db)
    card = db.query(Card).filter(Card.id == card_id, Card.user_id == user.id).first()
    if not card:
        raise HTTPException(status_code=404, detail="Card not found")
    pin = str(payload.get("pin", ""))
    if len(pin) != 4 or not pin.isdigit():
        raise HTTPException(status_code=400, detail="PIN must be exactly 4 digits")
    
    return {"message": "Card ATM PIN changed successfully via secure HSM encryption", "card_id": card.id}


@router.post("/cards/{card_id}/pay-bill", status_code=200)
def pay_card_bill(card_id: str, payload: Dict[str, Any], current_user: dict = Depends(get_current_user_payload), db: Session = Depends(get_db)):
    user = _get_user(current_user, db)
    card = db.query(Card).filter(Card.id == card_id, Card.user_id == user.id).first()
    if not card:
        raise HTTPException(status_code=404, detail="Card not found")
    
    amount = float(payload.get("amount", 0))
    if amount <= 0:
        raise HTTPException(status_code=400, detail="Payment amount must be positive")
    
    account_id = payload.get("account_id")
    if account_id:
        account = db.query(Account).filter(Account.id == account_id, Account.user_id == user.id).first()
    else:
        account = db.query(Account).filter(Account.user_id == user.id, Account.account_type == "SAVINGS").first()
        if not account:
            account = db.query(Account).filter(Account.user_id == user.id).first()

    if not account:
        raise HTTPException(status_code=400, detail="No active account found for bill settlement")

    if float(account.balance) < amount:
        raise HTTPException(status_code=400, detail=f"Insufficient funds in account {account.account_number}. Balance: ₹{float(account.balance):,.2f}")

    account.balance = float(account.balance) - amount
    txn = Transaction(
        account_id=account.id,
        type="DEBIT",
        amount=amount,
        counterparty=f"Credit Card Bill Payment - {card.masked_number}",
        status="COMPLETED",
        timestamp=datetime.utcnow()
    )
    db.add(txn)
    db.commit()
    db.refresh(account)

    utr = f"BBPS{random.randint(100000000000, 999999999999)}"
    return {
        "message": "Credit card bill payment successful!",
        "utr": utr,
        "card_id": card.id,
        "amount": amount,
        "account_number": account.account_number,
        "new_balance": float(account.balance),
        "paid_at": datetime.utcnow().isoformat()
    }


# ─── PREDICTIONS / OFFERS ────────────────────────────────────────────────────
OFFER_META = {
    "Home_Loan":          {"emoji": "🏠", "title": "Home Loan",          "subtitle": "Up to ₹50 Lakhs @ 8.40%",         "bullets": ["Rate starting @ 8.40%*", "Low EMI Options", "Quick Approval"],                               "tag": "🏷 Recommended for You"},
    "Personal_Loan":      {"emoji": "💰", "title": "Personal Loan",      "subtitle": "Instant approval up to ₹7.5 Lakhs","bullets": ["Rate starting @ 10.49%*", "Instant Disbursal", "No Collateral"],                              "tag": "✨ Pre-Approved"},
    "Credit_Card_Upgrade":{"emoji": "💳", "title": "Credit Card Upgrade","subtitle": "Sapphire — 5X Rewards, Zero Fee",  "bullets": ["₹2,000 Amazon voucher", "Unlimited lounge access", "Instant digital approval"],               "tag": "🎁 Special Offer"},
    "Investment_Plan":    {"emoji": "📈", "title": "Investment Plan",    "subtitle": "Grow your wealth with SIP",        "bullets": ["High yield returns", "Start with ₹500/month", "Tax saving benefits"],                          "tag": "💡 Smart Investment"},
    "Savings_Account":    {"emoji": "🏦", "title": "Premium Savings",    "subtitle": "Up to 7.5% interest p.a.",         "bullets": ["Zero balance account", "Free UPI transactions", "Instant account opening"],                    "tag": "⭐ Exclusive"},
}

@router.get("/predictions")
def get_predictions(current_user: dict = Depends(get_current_user_payload), db: Session = Depends(get_db)) -> Dict[str, Any]:
    user = _get_user(current_user, db)
    _ensure_seed_data(user, db)
    preds = db.query(Prediction).filter(Prediction.user_id == user.id, Prediction.status == "PENDING").order_by(Prediction.confidence_score.desc()).all()
    result = []
    for p in preds:
        meta = OFFER_META.get(p.predicted_action, {"emoji": "⭐", "title": p.predicted_action, "subtitle": "", "bullets": [], "tag": "Special Offer"})
        result.append({"id": p.id, "predicted_action": p.predicted_action, "confidence_score": float(p.confidence_score),
                        "badge": f"{round(float(p.confidence_score)*100)}% Match", "channel": p.channel,
                        "best_time": p.best_time, "offer_amount": float(p.offer_amount) if p.offer_amount else None,
                        "status": p.status, **meta})
    return {"offers": result, "total": len(result)}


@router.post("/predictions/{prediction_id}/respond")
def respond_to_offer(prediction_id: str, payload: Dict[str, Any],
                     current_user: dict = Depends(get_current_user_payload), db: Session = Depends(get_db)):
    user = _get_user(current_user, db)
    pred = db.query(Prediction).filter(Prediction.id == prediction_id, Prediction.user_id == user.id).first()
    if not pred:
        raise HTTPException(status_code=404, detail="Offer not found")
    pred.status = payload.get("action", "ACCEPTED")
    db.commit()
    return {"message": f"Offer {pred.status.lower()}", "prediction_id": prediction_id}


# ─── EVENTS ──────────────────────────────────────────────────────────────────
@router.post("/events", status_code=201)
def ingest_event(payload: Dict[str, Any], current_user: dict = Depends(get_current_user_payload), db: Session = Depends(get_db)):
    user = _get_user(current_user, db)
    event_type = payload.get("event_type", "PAGE_VIEW")
    event = Event(user_id=user.id, event_type=event_type,
                  metadata_json=payload.get("metadata", {}), session_id=payload.get("session_id"))
    db.add(event); db.commit()
    # Real-time automated NBA ML re-scoring on high-intent behavioral events:
    if event_type in ["HOME_LOAN_CALCULATOR_USED", "LOAN_EXPLORED_HOME", "FD_CALCULATOR_USED", "INVESTMENT_VIEWED", "CREDIT_CARD_LIMIT_VIEWED", "PERSONAL_LOAN_CALCULATOR_USED"]:
        try:
            nba_engine.evaluate_customer(user.id, db, trigger_event=event_type)
        except Exception:
            pass
    return {"message": "Event recorded", "event_id": event.id}


# ─── TRANSFER MONEY ───────────────────────────────────────────────────────────
@router.post("/transfer", status_code=201)
def transfer_money(payload: Dict[str, Any], current_user: dict = Depends(get_current_user_payload), db: Session = Depends(get_db)):
    user = _get_user(current_user, db)
    amount = float(payload.get("amount", 0))
    if amount <= 0:
        raise HTTPException(status_code=400, detail="Transfer amount must be positive")
    
    payee = payload.get("payee", "Payee")
    account_id = payload.get("account_id")
    if account_id:
        account = db.query(Account).filter(Account.id == account_id, Account.user_id == user.id).first()
    else:
        account = db.query(Account).filter(Account.user_id == user.id, Account.account_type == "SAVINGS").first()
        if not account:
            account = db.query(Account).filter(Account.user_id == user.id).first()
    if not account:
        raise HTTPException(status_code=400, detail="No active account found")
    
    if float(account.balance) < amount:
        raise HTTPException(status_code=400, detail="Insufficient account balance")
    
    account.balance = float(account.balance) - amount
    remarks = payload.get("remarks", "")
    mode = payload.get("mode", "IMPS")
    counterparty = f"Transfer to {payee}"
    if remarks:
        counterparty += f" ({remarks})"
    txn = Transaction(
        account_id=account.id,
        type="DEBIT",
        amount=amount,
        counterparty=counterparty,
        status="COMPLETED",
        timestamp=datetime.utcnow()
    )
    db.add(txn)
    db.commit()
    db.refresh(txn)
    import random
    utr = f"UTR{random.randint(100000000000, 999999999999)}"
    return {
        "message": "Transfer successful",
        "transaction_id": txn.id,
        "utr": utr,
        "amount": amount,
        "payee": payee,
        "mode": mode,
        "account_id": account.id,
        "account_number": account.account_number,
        "new_balance": float(account.balance)
    }


# ─── PAY BILLS ───────────────────────────────────────────────────────────────
@router.post("/bills/fetch")
def fetch_bill(payload: Dict[str, Any], current_user: dict = Depends(get_current_user_payload), db: Session = Depends(get_db)):
    user = _get_user(current_user, db)
    category = payload.get("category", "Electricity")
    biller = payload.get("biller", "Adani Electricity")
    consumer_id = payload.get("consumer_id", "")
    
    if not consumer_id:
        raise HTTPException(status_code=400, detail="Consumer Number / ID is required to fetch bill")
    
    hash_val = sum(ord(c) for c in consumer_id)
    base_amounts = {
        "Electricity": [850, 1420, 2150, 3100, 1780],
        "Water Bill": [180, 240, 410, 520, 310],
        "Broadband": [699, 999, 1499, 1179],
        "Gas/LPG": [903, 1105, 840],
        "DTH/Cable": [299, 450, 599, 850],
        "FASTag": [500, 1000, 2000],
        "House Rent": [12000, 15000, 22000],
        "Education": [4500, 8500, 12000]
    }
    options = base_amounts.get(category, [1250, 1850, 950])
    amount = options[hash_val % len(options)]
    
    return {
        "biller": biller,
        "category": category,
        "consumer_id": consumer_id,
        "customer_name": user.name.upper(),
        "bill_number": f"BILL-{random.randint(10000000, 99999999)}",
        "bill_date": datetime.utcnow().strftime("%d %b %Y"),
        "due_date": (datetime.utcnow() + timedelta(days=7)).strftime("%d %b %Y"),
        "amount": amount,
        "late_fee": 50,
        "status": "UNPAID"
    }


@router.post("/bills/pay", status_code=201)
def pay_bill(payload: Dict[str, Any], current_user: dict = Depends(get_current_user_payload), db: Session = Depends(get_db)):
    user = _get_user(current_user, db)
    amount = float(payload.get("amount", 0))
    biller = payload.get("biller", "Utility Provider")
    category = payload.get("category", "Utilities")
    mobile_acc = payload.get("mobile", "") or payload.get("consumer_id", "")
    account_id = payload.get("account_id")
    remarks = payload.get("remarks", "")
    
    if amount <= 0:
        raise HTTPException(status_code=400, detail="Bill amount must be positive")
    
    if account_id:
        account = db.query(Account).filter(Account.id == account_id, Account.user_id == user.id).first()
        if not account:
            raise HTTPException(status_code=404, detail="Selected account not found")
    else:
        account = db.query(Account).filter(Account.user_id == user.id, Account.account_type == "SAVINGS").first()
        if not account:
            account = db.query(Account).filter(Account.user_id == user.id).first()
            
    if not account:
        raise HTTPException(status_code=400, detail="No active account found")
    
    if float(account.balance) < amount:
        raise HTTPException(status_code=400, detail=f"Insufficient balance in {account.account_type.capitalize()} (Available: ₹{float(account.balance):,.2f})")
    
    account.balance = float(account.balance) - amount
    bbps_ref = f"BBPS{random.randint(100000000000, 999999999999)}"
    
    counterparty_label = f"{biller} ({mobile_acc})" if mobile_acc else biller
    if remarks:
        counterparty_label += f" - {remarks}"
        
    txn = Transaction(
        account_id=account.id,
        type="DEBIT",
        amount=amount,
        counterparty=counterparty_label,
        status="COMPLETED",
        timestamp=datetime.utcnow()
    )
    db.add(txn)
    db.commit()
    db.refresh(txn)
    return {
        "message": f"{biller} payment successful",
        "transaction_id": txn.id,
        "bbps_ref": bbps_ref,
        "biller": biller,
        "category": category,
        "consumer_id": mobile_acc,
        "amount": amount,
        "account_id": account.id,
        "account_number": account.account_number,
        "new_balance": float(account.balance),
        "timestamp": txn.timestamp.isoformat()
    }


# ─── INVESTMENTS & FD ────────────────────────────────────────────────────────
@router.post("/invest/fd", status_code=201)
def create_fixed_deposit(payload: Dict[str, Any], current_user: dict = Depends(get_current_user_payload), db: Session = Depends(get_db)):
    user = _get_user(current_user, db)
    amount = float(payload.get("amount", 10000))
    tenure_months = int(payload.get("tenure_months", 12))
    rate = float(payload.get("rate", 7.25))
    
    if amount < 1000:
        raise HTTPException(status_code=400, detail="Minimum FD amount is ₹1,000")
        
    savings = db.query(Account).filter(Account.user_id == user.id, Account.account_type == "SAVINGS").first()
    if not savings or float(savings.balance) < amount:
        raise HTTPException(status_code=400, detail="Insufficient savings balance to create FD")
        
    savings.balance = float(savings.balance) - amount
    
    fd = Account(
        user_id=user.id,
        account_type="FD",
        balance=amount,
        account_number=f"FD{random.randint(10000000, 99999999)}",
        status="ACTIVE"
    )
    db.add(fd)
    db.flush()
    
    txn = Transaction(
        account_id=savings.id,
        type="DEBIT",
        amount=amount,
        counterparty=f"Fixed Deposit Creation ({fd.account_number})",
        status="COMPLETED",
        timestamp=datetime.utcnow()
    )
    db.add(txn)
    db.commit()
    db.refresh(fd)
    db.refresh(savings)
    
    maturity_amount = round(amount * (1 + (rate / 100 * (tenure_months / 12))), 2)
    return {
        "message": f"Fixed Deposit of ₹{amount:,.2f} opened successfully!",
        "fd_id": fd.id,
        "account_number": fd.account_number,
        "balance": float(fd.balance),
        "tenure_months": tenure_months,
        "rate": rate,
        "maturity_amount": maturity_amount,
        "savings_balance": float(savings.balance)
    }


@router.post("/invest/fd/{fd_id}/break", status_code=200)
def break_fixed_deposit(fd_id: str, current_user: dict = Depends(get_current_user_payload), db: Session = Depends(get_db)):
    user = _get_user(current_user, db)
    fd = db.query(Account).filter(Account.id == fd_id, Account.user_id == user.id, Account.account_type == "FD").first()
    if not fd:
        raise HTTPException(status_code=404, detail="Fixed Deposit not found")
        
    if fd.status != "ACTIVE":
        raise HTTPException(status_code=400, detail="This Fixed Deposit is already closed")
        
    savings = db.query(Account).filter(Account.user_id == user.id, Account.account_type == "SAVINGS").first()
    if not savings:
        savings = db.query(Account).filter(Account.user_id == user.id).first()
    if not savings:
        raise HTTPException(status_code=400, detail="No active savings account found to credit funds")
        
    payout = float(fd.balance)
    fd.status = "CLOSED"
    fd.balance = 0.00
    savings.balance = float(savings.balance) + payout
    
    txn = Transaction(
        account_id=savings.id,
        type="CREDIT",
        amount=payout,
        counterparty=f"FD Liquidation Proceeds ({fd.account_number})",
        status="COMPLETED",
        timestamp=datetime.utcnow()
    )
    db.add(txn)
    db.commit()
    db.refresh(savings)
    db.refresh(fd)
    
    return {
        "message": f"Fixed Deposit {fd.account_number} closed. ₹{payout:,.2f} credited to savings account {savings.account_number}.",
        "fd_id": fd.id,
        "payout_amount": payout,
        "savings_account": savings.account_number,
        "new_savings_balance": float(savings.balance)
    }


@router.post("/invest/rd", status_code=201)
def create_recurring_deposit(payload: Dict[str, Any], current_user: dict = Depends(get_current_user_payload), db: Session = Depends(get_db)):
    user = _get_user(current_user, db)
    installment = float(payload.get("monthly_installment", 2000))
    tenure_months = int(payload.get("tenure_months", 12))
    rate = float(payload.get("rate", 7.40))
    
    if installment < 500:
        raise HTTPException(status_code=400, detail="Minimum RD installment is ₹500/month")
        
    savings = db.query(Account).filter(Account.user_id == user.id, Account.account_type == "SAVINGS").first()
    if not savings or float(savings.balance) < installment:
        raise HTTPException(status_code=400, detail="Insufficient savings balance for first RD installment")
        
    savings.balance = float(savings.balance) - installment
    
    rd = Account(
        user_id=user.id,
        account_type="RD",
        balance=installment,
        account_number=f"RD{random.randint(10000000, 99999999)}",
        status="ACTIVE"
    )
    db.add(rd)
    db.flush()
    
    txn = Transaction(
        account_id=savings.id,
        type="DEBIT",
        amount=installment,
        counterparty=f"RD 1st Monthly Installment ({rd.account_number})",
        status="COMPLETED",
        timestamp=datetime.utcnow()
    )
    db.add(txn)
    db.commit()
    db.refresh(rd)
    db.refresh(savings)
    
    total_deposit = installment * tenure_months
    est_interest = round(total_deposit * (rate / 100 * (tenure_months / 24)), 2)
    maturity_value = total_deposit + est_interest
    
    return {
        "message": f"Recurring Deposit of ₹{installment:,.2f}/month created successfully!",
        "rd_id": rd.id,
        "account_number": rd.account_number,
        "monthly_installment": installment,
        "tenure_months": tenure_months,
        "rate": rate,
        "total_deposit": total_deposit,
        "maturity_amount": maturity_value,
        "savings_balance": float(savings.balance)
    }


@router.post("/invest/mf/order", status_code=201)
def place_mutual_fund_order(payload: Dict[str, Any], current_user: dict = Depends(get_current_user_payload), db: Session = Depends(get_db)):
    user = _get_user(current_user, db)
    fund_name = payload.get("fund_name", "SBI Bluechip Fund")
    category = payload.get("category", "Equity • Large Cap")
    order_type = payload.get("order_type", "SIP").upper()
    amount = float(payload.get("amount", 1000))
    sip_date = payload.get("sip_date", "10th")
    
    if amount < 500:
        raise HTTPException(status_code=400, detail="Minimum investment amount is ₹500")
        
    savings = db.query(Account).filter(Account.user_id == user.id, Account.account_type == "SAVINGS").first()
    if not savings or float(savings.balance) < amount:
        raise HTTPException(status_code=400, detail="Insufficient savings balance to invest in Mutual Fund")
        
    savings.balance = float(savings.balance) - amount
    
    order_ref = f"MF-ORD-{random.randint(100000, 999999)}"
    folio = f"FOLIO-{random.randint(10000000, 99999999)}"
    nav = round(random.uniform(42.50, 185.20), 2)
    units = round(amount / nav, 3)
    
    txn = Transaction(
        account_id=savings.id,
        type="DEBIT",
        amount=amount,
        counterparty=f"Mutual Fund ({order_type}) - {fund_name} (Ref: {order_ref})",
        status="COMPLETED",
        timestamp=datetime.utcnow()
    )
    db.add(txn)
    db.commit()
    db.refresh(savings)
    
    return {
        "message": f"{'Systematic Investment Plan (SIP)' if order_type == 'SIP' else 'Lumpsum Mutual Fund order'} of ₹{amount:,.2f} placed successfully!",
        "order_ref": order_ref,
        "folio_number": folio,
        "fund_name": fund_name,
        "category": category,
        "order_type": order_type,
        "amount": amount,
        "nav": nav,
        "units_allotted": units,
        "sip_date": sip_date if order_type == "SIP" else None,
        "status": "ALLOCATED",
        "savings_balance": float(savings.balance)
    }


# ─── DEPOSIT / ADD MONEY ─────────────────────────────────────────────────────
@router.post("/deposit", status_code=201)
def deposit_money(payload: Dict[str, Any], current_user: dict = Depends(get_current_user_payload), db: Session = Depends(get_db)):
    user = _get_user(current_user, db)
    amount = float(payload.get("amount", 0))
    if amount <= 0:
        raise HTTPException(status_code=400, detail="Deposit amount must be positive")
    source = payload.get("source", "UPI / Instant Deposit")
    account = db.query(Account).filter(Account.user_id == user.id, Account.account_type == "SAVINGS").first()
    if not account:
        account = db.query(Account).filter(Account.user_id == user.id).first()
    if not account:
        account = Account(user_id=user.id, account_type="SAVINGS", balance=0.00,
                          account_number=f"SB{random.randint(10000000, 99999999)}", status="ACTIVE")
        db.add(account)
        db.flush()

    account.balance = float(account.balance) + amount
    txn = Transaction(
        account_id=account.id,
        type="CREDIT",
        amount=amount,
        counterparty=f"Deposit via {source}",
        status="COMPLETED",
        timestamp=datetime.utcnow()
    )
    db.add(txn)
    db.commit()
    db.refresh(txn)
    return {
        "message": f"Successfully deposited ₹{amount:,.2f}",
        "transaction_id": txn.id,
        "amount": amount,
        "new_balance": float(account.balance)
    }


# ─── TRIGGER NBA AI PREDICTIONS ──────────────────────────────────────────────
@router.post("/predictions/generate", status_code=201)
def generate_user_predictions(current_user: dict = Depends(get_current_user_payload), db: Session = Depends(get_db)):
    user = _get_user(current_user, db)
    pred = nba_engine.evaluate_customer(user.id, db)
    return {
        "message": "AI Next Best Action recommendation generated successfully",
        "prediction_id": pred.id,
        "predicted_action": pred.predicted_action,
        "channel": pred.channel,
        "best_time": pred.best_time,
        "confidence_score": float(pred.confidence_score),
        "offer_amount": float(pred.offer_amount) if pred.offer_amount else None
    }


