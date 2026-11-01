from fastapi import Request,HTTPException,status,Depends
from src.utils.settings import settings
from sqlalchemy.orm import Session
from jwt.exceptions import InvalidTokenError
from src.user.models import UserModel
from datetime import datetime,timedelta
import jwt 
from src.utils.db import get_db

def is_authenticated(request: Request, db: Session = Depends(get_db)):
    token = request.headers.get("authorization")
    # token = token.split(" ")[-1]
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="unauthorized access")
    token = token.split(" ")
    token = token[-1]

    try:
        data = jwt.decode(token, settings.SECRET_KEY, settings.ALGORITHM)
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,detail="Invalid token")

    user_id = data.get("_id")
    exp_time = data.get("exp")

    current_time = datetime.now().timestamp()
    print(exp_time - current_time)
    if current_time > exp_time:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="session expired")

    user = db.query(UserModel).filter(UserModel.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="unauthrized access")

    return user