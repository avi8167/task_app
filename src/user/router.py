
from fastapi import APIRouter, Depends,status,Request,BackgroundTasks
from sqlalchemy.orm import Session

from src.user import controller
from src.user.dtos import LoginSchema, UserResponseSchema, UserSchema
from src.utils.db import get_db

user_routes = APIRouter(prefix="/user", tags=["User"])


@user_routes.post("/register",response_model=UserResponseSchema,status_code=status.HTTP_201_CREATED)
async def register(body: UserSchema,bg_task:BackgroundTasks, db: Session = Depends(get_db)):
    return await controller.register_user(body, db,bg_task)


@user_routes.post("/login",status_code=status.HTTP_200_OK)
def login(body: LoginSchema, db: Session = Depends(get_db)):
    return controller.login_user(body, db)


@user_routes.get("/is_auth",status_code=status.HTTP_200_OK,response_model=UserResponseSchema)
def is_auth(request:Request,db: Session = Depends(get_db)):
    return controller.is_authenticated(request,db)

# @user_routes.get("/profile",status_code=status.HTTP_200_OK,response_model=UserResponseSchema)