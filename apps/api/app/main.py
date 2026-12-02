"""FastAPI application factory."""

from fastapi import FastAPI


def create_app() -> FastAPI:
    """Build and configure the PlantPulse FastAPI application."""
    app = FastAPI(title="PlantPulse API")

    @app.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    return app
