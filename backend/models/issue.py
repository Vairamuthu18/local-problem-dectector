from sqlalchemy import Column, Integer, String, Float, DateTime, Text, Enum
from sqlalchemy.sql import func
import enum
from ..database import Base


class IssueStatus(str, enum.Enum):
    open = "open"
    in_progress = "in_progress"
    resolved = "resolved"


class IssueSeverity(str, enum.Enum):
    low = "low"
    medium = "medium"
    high = "high"
    critical = "critical"


class Issue(Base):
    __tablename__ = "issues"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    category = Column(String(100), nullable=False)
    severity = Column(String(20), default=IssueSeverity.medium)
    status = Column(String(20), default=IssueStatus.open)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    location_name = Column(String(500), nullable=True)
    image_path = Column(String(500), nullable=True)
    image_url = Column(String(500), nullable=True)
    ai_detected = Column(String(255), nullable=True)
    ai_confidence = Column(Float, nullable=True)
    ai_labels = Column(Text, nullable=True)  # JSON string of all labels
    reporter_name = Column(String(100), nullable=True)
    reporter_email = Column(String(200), nullable=True)
    upvotes = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    resolved_at = Column(DateTime(timezone=True), nullable=True)
