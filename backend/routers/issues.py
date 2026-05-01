"""
Issues CRUD Router
"""
import json
import os
import uuid
import shutil
from datetime import datetime
from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..database import get_db
from ..models.issue import Issue
from ..services.ai_detector import detect_civic_issue

router = APIRouter(prefix="/api/issues", tags=["issues"])

UPLOAD_DIR = Path(__file__).parent.parent / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}


class IssueResponse(BaseModel):
    id: int
    title: str
    description: Optional[str]
    category: str
    severity: str
    status: str
    latitude: float
    longitude: float
    location_name: Optional[str]
    image_url: Optional[str]
    ai_detected: Optional[str]
    ai_confidence: Optional[float]
    ai_labels: Optional[str]
    reporter_name: Optional[str]
    upvotes: int
    created_at: datetime
    updated_at: Optional[datetime]
    resolved_at: Optional[datetime]

    class Config:
        from_attributes = True


class IssueStats(BaseModel):
    total: int
    open: int
    in_progress: int
    resolved: int
    critical: int
    high: int
    medium: int
    low: int
    by_category: dict


class StatusUpdate(BaseModel):
    status: str


@router.post("/", response_model=IssueResponse, status_code=status.HTTP_201_CREATED)
async def create_issue(
    title: str = Form(...),
    description: Optional[str] = Form(None),
    latitude: float = Form(...),
    longitude: float = Form(...),
    location_name: Optional[str] = Form(None),
    reporter_name: Optional[str] = Form(None),
    reporter_email: Optional[str] = Form(None),
    image: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
):
    image_path = None
    image_url = None
    ai_result = None

    # Handle image upload
    if image and image.filename:
        ext = Path(image.filename).suffix.lower()
        if ext not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail=f"File type {ext} not allowed. Use JPG, PNG, or WebP.",
            )

        unique_filename = f"{uuid.uuid4()}{ext}"
        image_path = str(UPLOAD_DIR / unique_filename)
        image_url = f"/uploads/{unique_filename}"

        with open(image_path, "wb") as f:
            content = await image.read()
            f.write(content)

        # Run AI detection
        try:
            ai_result = detect_civic_issue(image_path)
        except Exception as e:
            pass  # Don't fail if AI fails

    # Determine category and severity
    category = "General Issue"
    severity = "medium"

    if ai_result:
        category = ai_result.category
        severity = ai_result.severity

    db_issue = Issue(
        title=title,
        description=description,
        category=category,
        severity=severity,
        status="open",
        latitude=latitude,
        longitude=longitude,
        location_name=location_name,
        image_path=image_path,
        image_url=image_url,
        ai_detected=ai_result.detected_label if ai_result else None,
        ai_confidence=ai_result.confidence if ai_result else None,
        ai_labels=json.dumps(ai_result.all_labels) if ai_result else None,
        reporter_name=reporter_name,
        reporter_email=reporter_email,
    )

    db.add(db_issue)
    db.commit()
    db.refresh(db_issue)
    return db_issue


@router.get("/", response_model=List[IssueResponse])
def get_issues(
    status: Optional[str] = None,
    category: Optional[str] = None,
    severity: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
):
    query = db.query(Issue)
    if status:
        query = query.filter(Issue.status == status)
    if category:
        query = query.filter(Issue.category == category)
    if severity:
        query = query.filter(Issue.severity == severity)
    return query.order_by(Issue.created_at.desc()).offset(skip).limit(limit).all()


@router.get("/stats", response_model=IssueStats)
def get_stats(db: Session = Depends(get_db)):
    all_issues = db.query(Issue).all()
    total = len(all_issues)

    by_status = {"open": 0, "in_progress": 0, "resolved": 0}
    by_severity = {"critical": 0, "high": 0, "medium": 0, "low": 0}
    by_category: dict = {}

    for issue in all_issues:
        st = issue.status or "open"
        if st in by_status:
            by_status[st] += 1
        sv = issue.severity or "medium"
        if sv in by_severity:
            by_severity[sv] += 1
        cat = issue.category or "General"
        by_category[cat] = by_category.get(cat, 0) + 1

    return IssueStats(
        total=total,
        open=by_status["open"],
        in_progress=by_status["in_progress"],
        resolved=by_status["resolved"],
        critical=by_severity["critical"],
        high=by_severity["high"],
        medium=by_severity["medium"],
        low=by_severity["low"],
        by_category=by_category,
    )


@router.get("/{issue_id}", response_model=IssueResponse)
def get_issue(issue_id: int, db: Session = Depends(get_db)):
    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found")
    return issue


@router.patch("/{issue_id}/status", response_model=IssueResponse)
def update_status(
    issue_id: int, status_update: StatusUpdate, db: Session = Depends(get_db)
):
    valid_statuses = ["open", "in_progress", "resolved"]
    if status_update.status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Choose from {valid_statuses}")

    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found")

    issue.status = status_update.status
    if status_update.status == "resolved":
        issue.resolved_at = datetime.utcnow()
    db.commit()
    db.refresh(issue)
    return issue


@router.post("/{issue_id}/upvote", response_model=IssueResponse)
def upvote_issue(issue_id: int, db: Session = Depends(get_db)):
    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found")
    issue.upvotes = (issue.upvotes or 0) + 1
    db.commit()
    db.refresh(issue)
    return issue


@router.delete("/{issue_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_issue(issue_id: int, db: Session = Depends(get_db)):
    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found")
    if issue.image_path and os.path.exists(issue.image_path):
        os.remove(issue.image_path)
    db.delete(issue)
    db.commit()
