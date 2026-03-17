import os, uuid, json
from datetime import datetime
from typing import List, Optional
from fastapi import FastAPI, Depends, HTTPException, WebSocket, WebSocketDisconnect, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session, joinedload
from . import models, schemas
from .database import engine, get_db, Base
from .auth import hash_password, verify_password, create_access_token, get_current_user, decode_token

app = FastAPI(title="Duo Tasks", description="Collaborative to-do app for two", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

class ConnectionManager:
    def __init__(self):
        self.active: dict[int, WebSocket] = {}
    async def connect(self, user_id: int, ws: WebSocket):
        await ws.accept()
        self.active[user_id] = ws
    def disconnect(self, user_id: int):
        self.active.pop(user_id, None)
    async def broadcast(self, message: dict, exclude: int = None):
        for uid, ws in list(self.active.items()):
            if uid != exclude:
                try: await ws.send_text(json.dumps(message))
                except: self.disconnect(uid)

manager = ConnectionManager()

@app.on_event("startup")
def startup():
    Base.metadata.create_all(bind=engine)

@app.post("/auth/register", response_model=schemas.TokenResponse)
def register(data: schemas.UserCreate, db: Session = Depends(get_db)):
    if db.query(models.User).count() > 0:
        inviter = db.query(models.User).filter(models.User.invite_token == data.invite_token).first()
        if not inviter: raise HTTPException(400, "Invalid invite token")
    if db.query(models.User).filter(models.User.email == data.email).first():
        raise HTTPException(400, "Email already registered")
    user = models.User(email=data.email, name=data.name, phone=data.phone, hashed_password=hash_password(data.password), invite_token=str(uuid.uuid4()))
    db.add(user); db.commit(); db.refresh(user)
    return schemas.TokenResponse(access_token=create_access_token({"sub": str(user.id)}), user=schemas.UserResponse.model_validate(user))

@app.post("/auth/login", response_model=schemas.TokenResponse)
def login(data: schemas.UserLogin, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == data.email).first()
    if not user or not verify_password(data.password, user.hashed_password): raise HTTPException(401, "Invalid credentials")
    return schemas.TokenResponse(access_token=create_access_token({"sub": str(user.id)}), user=schemas.UserResponse.model_validate(user))

@app.post("/auth/invite")
def create_invite(data: schemas.InviteCreate, current_user: models.User = Depends(get_current_user)):
    return {"invite_token": current_user.invite_token, "message": f"Share with {data.name} ({data.email})"}

@app.get("/auth/me", response_model=schemas.UserResponse)
def get_me(current_user: models.User = Depends(get_current_user)): return current_user

@app.get("/auth/partner", response_model=Optional[schemas.UserResponse])
def get_partner(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(models.User).filter(models.User.id != current_user.id, models.User.is_active == True).first()

@app.get("/tasks", response_model=List[schemas.TaskResponse])
def list_tasks(status: Optional[str] = None, assigned_to: Optional[int] = None, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    q = db.query(models.Task).options(joinedload(models.Task.creator), joinedload(models.Task.assignee))
    if status: q = q.filter(models.Task.status == status)
    if assigned_to: q = q.filter(models.Task.assigned_to_id == assigned_to)
    return q.order_by(models.Task.created_at.desc()).all()

@app.post("/tasks", response_model=schemas.TaskResponse, status_code=201)
async def create_task(data: schemas.TaskCreate, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    task = models.Task(**data.model_dump(), created_by_id=current_user.id)
    db.add(task); db.commit(); db.refresh(task)
    await manager.broadcast({"type": "task_created", "task_id": task.id, "title": task.title}, exclude=current_user.id)
    return task

@app.get("/tasks/{task_id}", response_model=schemas.TaskResponse)
def get_task(task_id: int, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    task = db.query(models.Task).options(joinedload(models.Task.creator), joinedload(models.Task.assignee)).filter(models.Task.id == task_id).first()
    if not task: raise HTTPException(404, "Task not found")
    return task

@app.put("/tasks/{task_id}", response_model=schemas.TaskResponse)
async def update_task(task_id: int, data: schemas.TaskUpdate, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task: raise HTTPException(404, "Task not found")
    for k, v in data.model_dump(exclude_unset=True).items(): setattr(task, k, v)
    task.updated_at = datetime.utcnow(); db.commit(); db.refresh(task)
    await manager.broadcast({"type": "task_updated", "task_id": task.id}, exclude=current_user.id)
    return task

@app.delete("/tasks/{task_id}", status_code=204)
async def delete_task(task_id: int, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task: raise HTTPException(404, "Task not found")
    db.delete(task); db.commit()
    await manager.broadcast({"type": "task_deleted", "task_id": task_id}, exclude=current_user.id)

@app.post("/tasks/{task_id}/assign", response_model=schemas.TaskResponse)
async def assign_task(task_id: int, assigned_to_id: int = Query(...), current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task: raise HTTPException(404, "Task not found")
    task.assigned_to_id = assigned_to_id; task.updated_at = datetime.utcnow(); db.commit(); db.refresh(task)
    await manager.broadcast({"type": "task_assigned", "task_id": task.id}, exclude=current_user.id)
    return task

@app.get("/tasks/{task_id}/comments", response_model=List[schemas.CommentResponse])
def list_comments(task_id: int, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(models.Comment).options(joinedload(models.Comment.user)).filter(models.Comment.task_id == task_id).order_by(models.Comment.created_at).all()

@app.post("/tasks/{task_id}/comments", response_model=schemas.CommentResponse, status_code=201)
async def create_comment(task_id: int, data: schemas.CommentCreate, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not db.query(models.Task).filter(models.Task.id == task_id).first(): raise HTTPException(404, "Task not found")
    comment = models.Comment(task_id=task_id, user_id=current_user.id, content=data.content)
    db.add(comment); db.commit(); db.refresh(comment)
    await manager.broadcast({"type": "comment_added", "task_id": task_id}, exclude=current_user.id)
    return comment

@app.get("/tasks/{task_id}/reminders", response_model=List[schemas.ReminderResponse])
def list_reminders(task_id: int, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(models.Reminder).filter(models.Reminder.task_id == task_id).all()

@app.post("/tasks/{task_id}/reminders", response_model=schemas.ReminderResponse, status_code=201)
def create_reminder(task_id: int, data: schemas.ReminderCreate, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not db.query(models.Task).filter(models.Task.id == task_id).first(): raise HTTPException(404, "Task not found")
    reminder = models.Reminder(task_id=task_id, remind_at=data.remind_at, method=data.method)
    db.add(reminder); db.commit(); db.refresh(reminder)
    return reminder

@app.delete("/tasks/{task_id}/reminders/{reminder_id}", status_code=204)
def delete_reminder(task_id: int, reminder_id: int, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    r = db.query(models.Reminder).filter(models.Reminder.id == reminder_id, models.Reminder.task_id == task_id).first()
    if not r: raise HTTPException(404, "Reminder not found")
    db.delete(r); db.commit()

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket, token: str = Query(...)):
    try:
        payload = decode_token(token)
        user_id = int(payload["sub"])
    except: await websocket.close(code=4001); return
    await manager.connect(user_id, websocket)
    try:
        while True:
            data = await websocket.receive_text()
            msg = json.loads(data)
            await manager.broadcast(msg, exclude=user_id)
    except WebSocketDisconnect:
        manager.disconnect(user_id)
