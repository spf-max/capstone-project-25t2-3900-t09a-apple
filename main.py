from fastapi import FastAPI, Request
from fastapi.staticfiles import StaticFiles
import uvicorn
from backend.presentation.routes import router
from backend.database.database import create_tables
from fastapi.middleware.cors import CORSMiddleware
import os

from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.encoders import jsonable_encoder

from backend.presentation.routes import router
from backend.database.database import create_tables


app = FastAPI(title="Simple API", version = "1.0.0")

@app.middleware("http")
async def log_request_body(request: Request, call_next):
    body = await request.body()
    print(f"➡️ {request.method} {request.url} Body: {body.decode('utf-8')}", flush=True)
    return await call_next(request)

# —— 2. 捕获并打印 422 验证错误 ——
@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    print(f"❌ Validation error for {request.url}")
    print("   errors:", exc.errors())
    print("   body:", exc.body, flush=True)
    return JSONResponse(
        status_code=422,
        content=jsonable_encoder({"detail": exc.errors(), "body": exc.body})
    )


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # React dev server
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router, prefix="/api")

# Mount static files for serving uploaded backgrounds
# Backend saves files to backend/uploads, so we need to serve from there
backend_uploads_path = os.path.join("backend", "uploads")
os.makedirs(backend_uploads_path, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=backend_uploads_path), name="uploads")

if __name__ == "__main__":
    create_tables()
    uvicorn.run(app, host="0.0.0.0", port=8000)