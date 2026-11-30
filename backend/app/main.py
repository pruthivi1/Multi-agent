import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse

from app.agent.runs import fail_interrupted_tasks
from app.api import chat, health, knowledge, proposals, sales, workspace
from app.core.config import get_settings
from app.core.database import SessionLocal, init_db
from app.services import follow_up_check
from app.services.workspace_service import get_workspace

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    with SessionLocal() as db:
        get_workspace(db)  # make sure the default workspace exists
        fail_interrupted_tasks(db)
    stop = follow_up_check.start_scheduler()
    yield
    if stop:
        stop.set()


app = FastAPI(
    title="FounderOS API",
    version="0.1.0",
    description="Backend for FounderOS: leads, pipeline, and the CRO agent (research, call prep, proposals, "
                "follow-ups, chat, deal reviews and the company brain).",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_settings().cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/", include_in_schema=False)
def root():
    return RedirectResponse(url="/docs")


API_PREFIX = "/api/v1"
app.include_router(health.router, prefix=API_PREFIX)
app.include_router(workspace.router, prefix=API_PREFIX)
app.include_router(sales.router, prefix=API_PREFIX)
app.include_router(chat.router, prefix=API_PREFIX)
app.include_router(proposals.proposals, prefix=API_PREFIX)
app.include_router(proposals.emails, prefix=API_PREFIX)
app.include_router(proposals.reviews, prefix=API_PREFIX)
app.include_router(proposals.approvals, prefix=API_PREFIX)
app.include_router(proposals.templates, prefix=API_PREFIX)  # /knowledge/proposals, before /knowledge/{id}
app.include_router(knowledge.router, prefix=API_PREFIX)
