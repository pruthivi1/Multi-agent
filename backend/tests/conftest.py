import os
import tempfile

import pytest

# Use a throwaway database and no real AI or search keys during tests.
_tmp = tempfile.mkdtemp()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp}/test.db"
os.environ["TAVILY_API_KEY"] = ""
os.environ["GROQ_API_KEY"] = ""
os.environ["GEMINI_API_KEY"] = ""
os.environ["LOCAL_AI_MODEL"] = ""
os.environ["OLLAMA_MODEL"] = ""
os.environ["FOLLOW_UP_CHECK_MINUTES"] = "0"  # no background timer during tests
os.environ["LOCAL_AI_EMBED_MODEL"] = ""  # knowledge is matched by words unless a test says otherwise

from fastapi.testclient import TestClient  # noqa: E402

from app.core.database import Base, engine  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture()
def client():
    Base.metadata.drop_all(bind=engine)
    with TestClient(app) as c:
        yield c
