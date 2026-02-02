from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
from passlib.context import CryptContext
import csv
import io
from fastapi.responses import StreamingResponse

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
JWT_SECRET = os.environ.get('JWT_SECRET', 'callyzer-secret-key-change-in-production')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ============== MODELS ==============

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str = "user"  # admin or user

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: str
    name: str
    role: str
    team_id: Optional[str] = None
    created_at: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class TeamCreate(BaseModel):
    name: str
    description: Optional[str] = ""

class TeamResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    description: str
    admin_id: str
    member_count: int = 0
    created_at: str

class TeamMemberAdd(BaseModel):
    user_email: EmailStr

class CallCreate(BaseModel):
    contact_name: str
    contact_number: str
    call_type: str  # incoming, outgoing, missed, rejected
    duration: int = 0  # in seconds
    notes: Optional[str] = ""
    lead_id: Optional[str] = None

class CallResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    user_name: str
    contact_name: str
    contact_number: str
    call_type: str
    duration: int
    notes: str
    lead_id: Optional[str]
    created_at: str

class LeadCreate(BaseModel):
    name: str
    email: Optional[str] = ""
    phone: str
    company: Optional[str] = ""
    status: str = "new"  # new, contacted, qualified, converted, lost
    notes: Optional[str] = ""

class LeadResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    email: str
    phone: str
    company: str
    status: str
    notes: str
    assigned_to: Optional[str]
    call_count: int
    last_contacted: Optional[str]
    created_at: str

class DashboardStats(BaseModel):
    total_calls: int
    incoming_calls: int
    outgoing_calls: int
    missed_calls: int
    rejected_calls: int
    total_duration: int
    avg_duration: float
    unique_contacts: int
    total_leads: int
    connected_rate: float

class CallAnalytics(BaseModel):
    date: str
    incoming: int
    outgoing: int
    missed: int
    rejected: int
    total_duration: int

# ============== HELPERS ==============

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def require_admin(current_user: dict = Depends(get_current_user)) -> dict:
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

# ============== AUTH ROUTES ==============

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    # Check if user exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "password": hash_password(user_data.password),
        "name": user_data.name,
        "role": user_data.role,
        "team_id": None,
        "created_at": now
    }
    
    await db.users.insert_one(user_doc)
    
    token = create_access_token({"sub": user_id})
    
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user_id,
            email=user_data.email,
            name=user_data.name,
            role=user_data.role,
            team_id=None,
            created_at=now
        )
    )

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_access_token({"sub": user["id"]})
    
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user["id"],
            email=user["email"],
            name=user["name"],
            role=user["role"],
            team_id=user.get("team_id"),
            created_at=user["created_at"]
        )
    )

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(
        id=current_user["id"],
        email=current_user["email"],
        name=current_user["name"],
        role=current_user["role"],
        team_id=current_user.get("team_id"),
        created_at=current_user["created_at"]
    )

# ============== TEAM ROUTES ==============

@api_router.post("/teams", response_model=TeamResponse)
async def create_team(team_data: TeamCreate, current_user: dict = Depends(get_current_user)):
    team_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    team_doc = {
        "id": team_id,
        "name": team_data.name,
        "description": team_data.description or "",
        "admin_id": current_user["id"],
        "created_at": now
    }
    
    await db.teams.insert_one(team_doc)
    
    # Update user to admin role and assign team
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {"role": "admin", "team_id": team_id}}
    )
    
    return TeamResponse(
        id=team_id,
        name=team_data.name,
        description=team_data.description or "",
        admin_id=current_user["id"],
        member_count=1,
        created_at=now
    )

@api_router.get("/teams", response_model=List[TeamResponse])
async def get_teams(current_user: dict = Depends(get_current_user)):
    if current_user["role"] == "admin":
        teams = await db.teams.find({"admin_id": current_user["id"]}, {"_id": 0}).to_list(100)
    else:
        if current_user.get("team_id"):
            teams = await db.teams.find({"id": current_user["team_id"]}, {"_id": 0}).to_list(100)
        else:
            teams = []
    
    result = []
    for team in teams:
        member_count = await db.users.count_documents({"team_id": team["id"]})
        result.append(TeamResponse(
            id=team["id"],
            name=team["name"],
            description=team.get("description", ""),
            admin_id=team["admin_id"],
            member_count=member_count,
            created_at=team["created_at"]
        ))
    
    return result

@api_router.get("/teams/{team_id}/members", response_model=List[UserResponse])
async def get_team_members(team_id: str, current_user: dict = Depends(get_current_user)):
    members = await db.users.find({"team_id": team_id}, {"_id": 0, "password": 0}).to_list(100)
    return [UserResponse(
        id=m["id"],
        email=m["email"],
        name=m["name"],
        role=m["role"],
        team_id=m.get("team_id"),
        created_at=m["created_at"]
    ) for m in members]

@api_router.post("/teams/{team_id}/members")
async def add_team_member(team_id: str, member_data: TeamMemberAdd, current_user: dict = Depends(require_admin)):
    user = await db.users.find_one({"email": member_data.user_email}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    await db.users.update_one(
        {"email": member_data.user_email},
        {"$set": {"team_id": team_id}}
    )
    
    return {"message": "Member added successfully"}

@api_router.delete("/teams/{team_id}/members/{user_id}")
async def remove_team_member(team_id: str, user_id: str, current_user: dict = Depends(require_admin)):
    await db.users.update_one(
        {"id": user_id, "team_id": team_id},
        {"$set": {"team_id": None}}
    )
    return {"message": "Member removed successfully"}

# ============== CALL ROUTES ==============

@api_router.post("/calls", response_model=CallResponse)
async def create_call(call_data: CallCreate, current_user: dict = Depends(get_current_user)):
    call_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    call_doc = {
        "id": call_id,
        "user_id": current_user["id"],
        "user_name": current_user["name"],
        "team_id": current_user.get("team_id"),
        "contact_name": call_data.contact_name,
        "contact_number": call_data.contact_number,
        "call_type": call_data.call_type,
        "duration": call_data.duration,
        "notes": call_data.notes or "",
        "lead_id": call_data.lead_id,
        "created_at": now
    }
    
    await db.calls.insert_one(call_doc)
    
    # Update lead last contacted if linked
    if call_data.lead_id:
        await db.leads.update_one(
            {"id": call_data.lead_id},
            {"$set": {"last_contacted": now}, "$inc": {"call_count": 1}}
        )
    
    return CallResponse(
        id=call_id,
        user_id=current_user["id"],
        user_name=current_user["name"],
        contact_name=call_data.contact_name,
        contact_number=call_data.contact_number,
        call_type=call_data.call_type,
        duration=call_data.duration,
        notes=call_data.notes or "",
        lead_id=call_data.lead_id,
        created_at=now
    )

@api_router.get("/calls", response_model=List[CallResponse])
async def get_calls(
    call_type: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    user_id: Optional[str] = None,
    limit: int = 100,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    
    # Admin can see team calls, user can see own calls
    if current_user["role"] == "admin" and current_user.get("team_id"):
        query["team_id"] = current_user["team_id"]
    else:
        query["user_id"] = current_user["id"]
    
    if user_id and current_user["role"] == "admin":
        query["user_id"] = user_id
    
    if call_type:
        query["call_type"] = call_type
    
    if date_from:
        query["created_at"] = {"$gte": date_from}
    if date_to:
        if "created_at" in query:
            query["created_at"]["$lte"] = date_to
        else:
            query["created_at"] = {"$lte": date_to}
    
    calls = await db.calls.find(query, {"_id": 0}).sort("created_at", -1).to_list(limit)
    
    return [CallResponse(
        id=c["id"],
        user_id=c["user_id"],
        user_name=c["user_name"],
        contact_name=c["contact_name"],
        contact_number=c["contact_number"],
        call_type=c["call_type"],
        duration=c["duration"],
        notes=c.get("notes", ""),
        lead_id=c.get("lead_id"),
        created_at=c["created_at"]
    ) for c in calls]

@api_router.delete("/calls/{call_id}")
async def delete_call(call_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.calls.delete_one({"id": call_id, "user_id": current_user["id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Call not found")
    return {"message": "Call deleted"}

# ============== LEAD ROUTES ==============

@api_router.post("/leads", response_model=LeadResponse)
async def create_lead(lead_data: LeadCreate, current_user: dict = Depends(get_current_user)):
    lead_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    lead_doc = {
        "id": lead_id,
        "name": lead_data.name,
        "email": lead_data.email or "",
        "phone": lead_data.phone,
        "company": lead_data.company or "",
        "status": lead_data.status,
        "notes": lead_data.notes or "",
        "assigned_to": current_user["id"],
        "team_id": current_user.get("team_id"),
        "call_count": 0,
        "last_contacted": None,
        "created_at": now
    }
    
    await db.leads.insert_one(lead_doc)
    
    return LeadResponse(
        id=lead_id,
        name=lead_data.name,
        email=lead_data.email or "",
        phone=lead_data.phone,
        company=lead_data.company or "",
        status=lead_data.status,
        notes=lead_data.notes or "",
        assigned_to=current_user["id"],
        call_count=0,
        last_contacted=None,
        created_at=now
    )

@api_router.get("/leads", response_model=List[LeadResponse])
async def get_leads(
    status: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    
    if current_user["role"] == "admin" and current_user.get("team_id"):
        query["team_id"] = current_user["team_id"]
    else:
        query["assigned_to"] = current_user["id"]
    
    if status:
        query["status"] = status
    
    leads = await db.leads.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    return [LeadResponse(
        id=l["id"],
        name=l["name"],
        email=l.get("email", ""),
        phone=l["phone"],
        company=l.get("company", ""),
        status=l["status"],
        notes=l.get("notes", ""),
        assigned_to=l.get("assigned_to"),
        call_count=l.get("call_count", 0),
        last_contacted=l.get("last_contacted"),
        created_at=l["created_at"]
    ) for l in leads]

@api_router.get("/leads/{lead_id}", response_model=LeadResponse)
async def get_lead(lead_id: str, current_user: dict = Depends(get_current_user)):
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    
    return LeadResponse(
        id=lead["id"],
        name=lead["name"],
        email=lead.get("email", ""),
        phone=lead["phone"],
        company=lead.get("company", ""),
        status=lead["status"],
        notes=lead.get("notes", ""),
        assigned_to=lead.get("assigned_to"),
        call_count=lead.get("call_count", 0),
        last_contacted=lead.get("last_contacted"),
        created_at=lead["created_at"]
    )

@api_router.put("/leads/{lead_id}", response_model=LeadResponse)
async def update_lead(lead_id: str, lead_data: LeadCreate, current_user: dict = Depends(get_current_user)):
    update_data = {
        "name": lead_data.name,
        "email": lead_data.email or "",
        "phone": lead_data.phone,
        "company": lead_data.company or "",
        "status": lead_data.status,
        "notes": lead_data.notes or ""
    }
    
    await db.leads.update_one({"id": lead_id}, {"$set": update_data})
    
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    
    return LeadResponse(
        id=lead["id"],
        name=lead["name"],
        email=lead.get("email", ""),
        phone=lead["phone"],
        company=lead.get("company", ""),
        status=lead["status"],
        notes=lead.get("notes", ""),
        assigned_to=lead.get("assigned_to"),
        call_count=lead.get("call_count", 0),
        last_contacted=lead.get("last_contacted"),
        created_at=lead["created_at"]
    )

@api_router.delete("/leads/{lead_id}")
async def delete_lead(lead_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.leads.delete_one({"id": lead_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Lead not found")
    return {"message": "Lead deleted"}

@api_router.get("/leads/{lead_id}/calls", response_model=List[CallResponse])
async def get_lead_calls(lead_id: str, current_user: dict = Depends(get_current_user)):
    calls = await db.calls.find({"lead_id": lead_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    return [CallResponse(
        id=c["id"],
        user_id=c["user_id"],
        user_name=c["user_name"],
        contact_name=c["contact_name"],
        contact_number=c["contact_number"],
        call_type=c["call_type"],
        duration=c["duration"],
        notes=c.get("notes", ""),
        lead_id=c.get("lead_id"),
        created_at=c["created_at"]
    ) for c in calls]

# ============== ANALYTICS ROUTES ==============

@api_router.get("/analytics/dashboard", response_model=DashboardStats)
async def get_dashboard_stats(
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    
    if current_user["role"] == "admin" and current_user.get("team_id"):
        query["team_id"] = current_user["team_id"]
    else:
        query["user_id"] = current_user["id"]
    
    if date_from:
        query["created_at"] = {"$gte": date_from}
    if date_to:
        if "created_at" in query:
            query["created_at"]["$lte"] = date_to
        else:
            query["created_at"] = {"$lte": date_to}
    
    calls = await db.calls.find(query, {"_id": 0}).to_list(10000)
    
    total_calls = len(calls)
    incoming = sum(1 for c in calls if c["call_type"] == "incoming")
    outgoing = sum(1 for c in calls if c["call_type"] == "outgoing")
    missed = sum(1 for c in calls if c["call_type"] == "missed")
    rejected = sum(1 for c in calls if c["call_type"] == "rejected")
    
    total_duration = sum(c.get("duration", 0) for c in calls)
    avg_duration = total_duration / total_calls if total_calls > 0 else 0
    
    unique_contacts = len(set(c["contact_number"] for c in calls))
    
    lead_query = {}
    if current_user["role"] == "admin" and current_user.get("team_id"):
        lead_query["team_id"] = current_user["team_id"]
    else:
        lead_query["assigned_to"] = current_user["id"]
    
    total_leads = await db.leads.count_documents(lead_query)
    
    connected = incoming + outgoing
    connected_rate = (connected / total_calls * 100) if total_calls > 0 else 0
    
    return DashboardStats(
        total_calls=total_calls,
        incoming_calls=incoming,
        outgoing_calls=outgoing,
        missed_calls=missed,
        rejected_calls=rejected,
        total_duration=total_duration,
        avg_duration=round(avg_duration, 2),
        unique_contacts=unique_contacts,
        total_leads=total_leads,
        connected_rate=round(connected_rate, 2)
    )

@api_router.get("/analytics/chart", response_model=List[CallAnalytics])
async def get_chart_data(
    days: int = 7,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    
    if current_user["role"] == "admin" and current_user.get("team_id"):
        query["team_id"] = current_user["team_id"]
    else:
        query["user_id"] = current_user["id"]
    
    # Get calls from last N days
    start_date = datetime.now(timezone.utc) - timedelta(days=days)
    query["created_at"] = {"$gte": start_date.isoformat()}
    
    calls = await db.calls.find(query, {"_id": 0}).to_list(10000)
    
    # Group by date
    daily_data = {}
    for i in range(days):
        date = (datetime.now(timezone.utc) - timedelta(days=days-1-i)).strftime("%Y-%m-%d")
        daily_data[date] = {"incoming": 0, "outgoing": 0, "missed": 0, "rejected": 0, "total_duration": 0}
    
    for call in calls:
        date = call["created_at"][:10]
        if date in daily_data:
            call_type = call["call_type"]
            if call_type in daily_data[date]:
                daily_data[date][call_type] += 1
            daily_data[date]["total_duration"] += call.get("duration", 0)
    
    return [CallAnalytics(
        date=date,
        incoming=data["incoming"],
        outgoing=data["outgoing"],
        missed=data["missed"],
        rejected=data["rejected"],
        total_duration=data["total_duration"]
    ) for date, data in sorted(daily_data.items())]

@api_router.get("/analytics/top-callers")
async def get_top_callers(
    limit: int = 10,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    
    if current_user["role"] == "admin" and current_user.get("team_id"):
        query["team_id"] = current_user["team_id"]
    
    pipeline = [
        {"$match": query} if query else {"$match": {}},
        {"$group": {
            "_id": "$user_id",
            "user_name": {"$first": "$user_name"},
            "total_calls": {"$sum": 1},
            "total_duration": {"$sum": "$duration"},
            "incoming": {"$sum": {"$cond": [{"$eq": ["$call_type", "incoming"]}, 1, 0]}},
            "outgoing": {"$sum": {"$cond": [{"$eq": ["$call_type", "outgoing"]}, 1, 0]}}
        }},
        {"$sort": {"total_calls": -1}},
        {"$limit": limit}
    ]
    
    results = await db.calls.aggregate(pipeline).to_list(limit)
    
    return [{
        "user_id": r["_id"],
        "user_name": r["user_name"],
        "total_calls": r["total_calls"],
        "total_duration": r["total_duration"],
        "incoming": r["incoming"],
        "outgoing": r["outgoing"]
    } for r in results]

@api_router.get("/analytics/employee-performance")
async def get_employee_performance(
    current_user: dict = Depends(require_admin)
):
    team_id = current_user.get("team_id")
    if not team_id:
        return []
    
    members = await db.users.find({"team_id": team_id}, {"_id": 0, "password": 0}).to_list(100)
    
    performance = []
    for member in members:
        calls = await db.calls.find({"user_id": member["id"]}, {"_id": 0}).to_list(10000)
        
        total_calls = len(calls)
        connected = sum(1 for c in calls if c["call_type"] in ["incoming", "outgoing"])
        total_duration = sum(c.get("duration", 0) for c in calls)
        
        performance.append({
            "user_id": member["id"],
            "user_name": member["name"],
            "email": member["email"],
            "total_calls": total_calls,
            "connected_calls": connected,
            "missed_calls": sum(1 for c in calls if c["call_type"] == "missed"),
            "rejected_calls": sum(1 for c in calls if c["call_type"] == "rejected"),
            "total_duration": total_duration,
            "avg_duration": round(total_duration / total_calls, 2) if total_calls > 0 else 0,
            "connect_rate": round(connected / total_calls * 100, 2) if total_calls > 0 else 0
        })
    
    return sorted(performance, key=lambda x: x["total_calls"], reverse=True)

# ============== EXPORT ROUTES ==============

@api_router.get("/export/calls/csv")
async def export_calls_csv(
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    
    if current_user["role"] == "admin" and current_user.get("team_id"):
        query["team_id"] = current_user["team_id"]
    else:
        query["user_id"] = current_user["id"]
    
    if date_from:
        query["created_at"] = {"$gte": date_from}
    if date_to:
        if "created_at" in query:
            query["created_at"]["$lte"] = date_to
        else:
            query["created_at"] = {"$lte": date_to}
    
    calls = await db.calls.find(query, {"_id": 0}).sort("created_at", -1).to_list(10000)
    
    output = io.StringIO()
    writer = csv.writer(output)
    
    writer.writerow(["Date", "User", "Contact Name", "Contact Number", "Type", "Duration (sec)", "Notes"])
    
    for call in calls:
        writer.writerow([
            call["created_at"],
            call["user_name"],
            call["contact_name"],
            call["contact_number"],
            call["call_type"],
            call["duration"],
            call.get("notes", "")
        ])
    
    output.seek(0)
    
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=calls_export.csv"}
    )

@api_router.get("/export/leads/csv")
async def export_leads_csv(current_user: dict = Depends(get_current_user)):
    query = {}
    
    if current_user["role"] == "admin" and current_user.get("team_id"):
        query["team_id"] = current_user["team_id"]
    else:
        query["assigned_to"] = current_user["id"]
    
    leads = await db.leads.find(query, {"_id": 0}).to_list(10000)
    
    output = io.StringIO()
    writer = csv.writer(output)
    
    writer.writerow(["Name", "Email", "Phone", "Company", "Status", "Call Count", "Last Contacted", "Notes"])
    
    for lead in leads:
        writer.writerow([
            lead["name"],
            lead.get("email", ""),
            lead["phone"],
            lead.get("company", ""),
            lead["status"],
            lead.get("call_count", 0),
            lead.get("last_contacted", ""),
            lead.get("notes", "")
        ])
    
    output.seek(0)
    
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=leads_export.csv"}
    )

# ============== ROOT ==============

@api_router.get("/")
async def root():
    return {"message": "Callyzer API", "version": "1.0.0"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
