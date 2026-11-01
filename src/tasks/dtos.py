
from pydantic import BaseModel
# id
# name
# username
# email
# phone
# hashed_password
# is_active
# created_at
# updated_at
class TaskSchema(BaseModel):
    title:str
    description:str
    is_completed:bool = False

class TaskResponseSchema(BaseModel):
    id:int
    title:str
    is_completed:bool = False
    user_id:int |None = 0


    # description:str
    # is_completed:bool