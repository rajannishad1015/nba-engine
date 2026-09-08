from fastapi import APIRouter
from app.api.v1.endpoints import auth, users, admin

api_router = APIRouter()
api_router.include_router(auth.router,  prefix="/auth",  tags=["Authentication"])
api_router.include_router(users.router, prefix="/users", tags=["Users & Banking"])
api_router.include_router(admin.router, prefix="/admin", tags=["Admin Console"])
