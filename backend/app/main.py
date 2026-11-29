import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse

from app.api import health, sales, workspace
from app.core.config import get_settings
from app.core.database import SessionLocal, init_db
from app.services.workspace_service import get_workspace

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    with SessionLocal() as db:
        get_workspace(db)  # make sure the default workspace exists
    yield


app = FastAPI(
    title="FounderOS API",
    version="0.1.0",
    description="Backend for FounderOS. Week 1-3: leads, pipeline, and the CRO agent's research.",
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
