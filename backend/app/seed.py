"""Load 10 sample leads so the pipeline isn't empty while you build the UI.

Run:  python -m app.seed          (adds samples only if there are no leads yet)
      python -m app.seed --force  (adds them again anyway)

These are made-up companies for testing. Delete them before adding real leads.
"""

import sys
from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select

from app.core.database import SessionLocal, init_db
from app.models import Interaction, Lead, LeadContact, LeadStage
from app.services.workspace_service import DEFAULT_WORKSPACE_ID, get_workspace

now = datetime.now(timezone.utc)

SAMPLES = [
    # company, industry, source, stage, value, days since contact, notes
    ("Sample: GreenCart Grocers", "Retail", "Referral", LeadStage.new, 250000, None, "Wants an ordering app for 12 stores."),
    ("Sample: MedLink Clinics", "Healthcare", "LinkedIn", LeadStage.new, 400000, None, "Patient booking portal; asked about data privacy."),
    ("Sample: Skyline Realty", "Real estate", "Website form", LeadStage.researched, 180000, None, "Property listing site redesign."),
    ("Sample: EduSpark Academy", "EdTech", "Tech Expo 2026", LeadStage.contacted, 300000, 5, "LMS for 2,000 students; budget approved for Q1."),
    ("Sample: FreshBite Foods", "Food delivery", "Cold outreach", LeadStage.contacted, 150000, 1, "Delivery tracking dashboard."),
    ("Sample: Nimbus Logistics", "Logistics", "Referral", LeadStage.discovery, 500000, 2, "Fleet tracking; comparing us with a larger agency."),
    ("Sample: Craftly Studios", "Design", "Instagram", LeadStage.proposal_sent, 120000, 4, "Portfolio site + booking. Said our quote is a bit high."),
    ("Sample: FinWise Advisors", "Finance", "LinkedIn", LeadStage.negotiation, 350000, 1, "Client dashboard; wants a 2-month timeline."),
    ("Sample: UrbanFit Gyms", "Fitness", "Referral", LeadStage.won, 200000, 10, "Membership app. Won on speed of proposal."),
    ("Sample: BrightPath NGO", "Non-profit", "Website form", LeadStage.lost, 90000, 20, "Chose a freelancer on price."),
]


def seed(force: bool = False) -> int:
    init_db()
    with SessionLocal() as db:
        get_workspace(db)
        existing = db.scalar(select(func.count()).select_from(Lead)) or 0
        if existing and not force:
            print(f"{existing} leads already exist; skipping. Use --force to add samples anyway.")
            return 0
        for company, industry, source, stage, value, days, notes in SAMPLES:
            contact = company.split(": ")[1].split()[0] + " Founder"
            lead = Lead(
                workspace_id=DEFAULT_WORKSPACE_ID, company_name=company, contact_name=contact,
                industry=industry, source=source, stage=stage, deal_value_inr=value, notes=notes,
                lost_reason="Price: chose a cheaper freelancer" if stage == LeadStage.lost else None,
                last_contact_at=now - timedelta(days=days) if days is not None else None,
                created_at=now - timedelta(days=(days or 0) + 3),
            )
            lead.contacts = [LeadContact(name=contact, role="Founder", is_decision_maker=True)]
            if days is not None:
                lead.interactions = [Interaction(type="call", summary=f"Intro call. {notes}",
                                                 occurred_at=now - timedelta(days=days))]
            db.add(lead)
        db.commit()
        print(f"Added {len(SAMPLES)} sample leads.")
        return len(SAMPLES)


if __name__ == "__main__":
    seed(force="--force" in sys.argv)
