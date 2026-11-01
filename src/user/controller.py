from fastapi import HTTPException,status,Request,BackgroundTasks
from src.user.dtos import UserSchema,LoginSchema
from sqlalchemy.orm import Session
from src.user.models import UserModel
from pwdlib import PasswordHash
from src.utils.settings import settings
from datetime import datetime,timedelta
import jwt
from src.utils.mail import send_mail


password_hash = PasswordHash.recommended()


def get_password_hash(password):
    return password_hash.hash(password)

def verify_password(plain_password, hashed_password):
    return password_hash.verify(plain_password, hashed_password)

async def register_user(body:UserSchema,db:Session,bg_task:BackgroundTasks):
    ## User name validation 
    ## Email validation 

    is_user = db.query(UserModel).filter(UserModel.username == body.username).first()
    if is_user:
        raise HTTPException(400,detail = "User already exist .. ")

    
    is_user = db.query(UserModel).filter(UserModel.email == body.email).first()
    if is_user:
        raise HTTPException(400,detail = "Email id already exist .. ")

    hash_password = get_password_hash(body.password)

    new_user = UserModel(
        name = body.name,
        username =  body.username,
        hash_password =  hash_password,
        email =  body.email,
        phone =  body.phone
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    ## sent email confirmation
    #res = await send_mail([new_user.email])
    bg_task(send_mail,[new_user.email])
    #print(res)
    
    return new_user

def login_user(body:LoginSchema,db:Session):
    user = db.query(UserModel).filter(UserModel.username == body.username).first()
    if not user:
        return HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,detail="You enter wrong user name !")
    
    
    if not verify_password(body.password,user.hash_password):
        return HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,detail="You enter wrong password name !")

    exp_time = datetime.now() + timedelta(minutes = settings.EXP_TIME)
    #exp_time = datetime.now() + timedelta(seconds= 40)
    # print(exp_time)
    token = jwt.encode({"_id":user.id,"exp":exp_time.timestamp()},settings.SECRET_KEY,settings.ALGORITHM)


    return {"token":token}


def is_authenticated(request:Request,db:Session):
    token = request.headers.get("authorization")
    #token = token.split(" ")[-1]
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail = "unauthorized access")
    token = token.split(" ")
    token = token[-1]

    data = jwt.decode(token,settings.SECRET_KEY,settings.ALGORITHM)

    user_id  = data.get("_id")
    exp_time = data.get("exp")


    current_time = datetime.now().timestamp()
    print(exp_time - current_time)
    if current_time > exp_time:
        raise HTTPException(status_code = status.HTTP_401_UNAUTHORIZED,detail="session expired")


    user = db.query(UserModel).filter(UserModel.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,detail="unauthrized access")

    
    return user