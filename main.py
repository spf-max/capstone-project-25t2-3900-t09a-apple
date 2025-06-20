from fastapi import FastAPI
import uvicorn
from backend.presentation.routes import router
from backend.database.database import create_tables

app = FastAPI(title="Simple API", version = "1.0.0")
app.include_router(router, prefix="/api")

if __name__ == "__main__":
    create_tables()
    uvicorn.run(app, host="0.0.0.0", port=8000)