from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from .config import get_settings
from .database import Neo4jDriver
from .routers import experts, documents, graph, learning, dashboard, auth

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    print("Starting ExpertLink API...")
    yield
    # Shutdown
    Neo4jDriver.close()
    print("ExpertLink API shutdown complete.")


app = FastAPI(
    title=settings.app_name,
    description="Knowledge Cartography Platform - Expert Discovery & Learning Paths",
    version="1.0.0",
    lifespan=lifespan
)

# CORS Configuration
cors_origins = ["http://localhost:3000", "http://localhost:5173"]
cors_origin_regex = r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$" if settings.debug else None

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_origin_regex=cors_origin_regex,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(experts.router)
app.include_router(documents.router)
app.include_router(graph.router)
app.include_router(learning.router)
app.include_router(dashboard.router)
app.include_router(auth.router)


@app.get("/")
async def root():
    return {
        "message": "Welcome to ExpertLink Intelligent API",
        "docs": "/docs",
        "features": [
            "Expert Search with filters",
            "Document Search with NLP",
            "3D Graph Visualization",
            "Learning Path Generation",
            "Analytics Dashboard"
        ]
    }


@app.get("/health")
async def health_check():
    try:
        driver = Neo4jDriver.get_driver()
        with driver.session() as session:
            session.run("RETURN 1")
        return {"status": "healthy", "database": "connected"}
    except Exception as e:
        return {"status": "unhealthy", "database": "disconnected", "error": str(e)}
