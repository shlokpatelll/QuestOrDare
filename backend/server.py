import os
from datetime import datetime, timezone
from typing import Annotated, Optional
from uuid import uuid4

from bson import ObjectId
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, BeforeValidator, ConfigDict, EmailStr, Field

load_dotenv()

MONGO_URL = os.environ.get("MONGO_URL")
DB_NAME = os.environ.get("DB_NAME")
CORS_ORIGINS = os.environ.get("CORS_ORIGINS", "*")

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

app = FastAPI(title="QuestOrDare API")

origins = [o.strip() for o in CORS_ORIGINS.split(",")] if CORS_ORIGINS else ["*"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _coerce_objectid(v: object) -> object:
    if isinstance(v, ObjectId):
        return str(v)
    return v


PyObjectId = Annotated[str, BeforeValidator(_coerce_objectid)]


class WaitlistSignupIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    reason: Optional[str] = Field(default=None, max_length=500)


class WaitlistSignupOut(BaseModel):
    model_config = ConfigDict(populate_by_name=True)
    id: str = Field(alias="_id")
    name: str
    email: EmailStr
    reason: Optional[str] = None
    createdAt: str


@app.get("/api/health")
async def health() -> dict[str, str]:
    return {"status": "ok", "service": "questordare"}


@app.post("/api/waitlist", response_model=WaitlistSignupOut, status_code=status.HTTP_201_CREATED)
async def join_waitlist(payload: WaitlistSignupIn) -> dict:
    email_lower: str = payload.email.lower()
    existing = await db.waitlist_signups.find_one({"email": email_lower})
    if existing:
        raise HTTPException(status_code=409, detail="This email is already on the list.")

    doc: dict = {
        "_id": str(uuid4()),
        "name": payload.name.strip(),
        "email": email_lower,
        "reason": (payload.reason or "").strip() or None,
        "createdAt": datetime.now(timezone.utc).isoformat(),
    }
    await db.waitlist_signups.insert_one(doc)
    return doc


@app.get("/api/waitlist/count")
async def waitlist_count() -> dict[str, int]:
    n: int = await db.waitlist_signups.count_documents({})
    return {"count": n}
