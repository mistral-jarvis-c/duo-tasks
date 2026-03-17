"""Background reminder scheduler for Duo Tasks."""
from datetime import datetime
from apscheduler.schedulers.background import BackgroundScheduler
from sqlalchemy.orm import Session
from ..app.database import SessionLocal
from ..app import models
from .email_service import send_task_reminder

scheduler = BackgroundScheduler()


def check_reminders():
    """Check for due reminders and send notifications."""
    db: Session = SessionLocal()
    try:
        now = datetime.utcnow()
        due_reminders = db.query(models.Reminder).filter(
            models.Reminder.sent == False,
            models.Reminder.remind_at <= now,
        ).all()
        for reminder in due_reminders:
            task = reminder.task
            if task and task.assignee:
                if reminder.method in ("email", "both"):
                    send_task_reminder(
                        task.assignee.email,
                        task.title,
                        str(task.due_date or "soon"),
                    )
                # SMS would go here with Twilio integration
                if reminder.method in ("sms", "both"):
                    print(f"[SMS] Would send reminder for '{task.title}' to {task.assignee.phone}")
            reminder.sent = True
            db.commit()
    except Exception as e:
        print(f"[ReminderScheduler] Error: {e}")
        db.rollback()
    finally:
        db.close()


def start_scheduler():
    """Start the background reminder checker (runs every 60 seconds)."""
    scheduler.add_job(check_reminders, "interval", seconds=60, id="check_reminders", replace_existing=True)
    scheduler.start()
    print("[ReminderScheduler] Started.")


def stop_scheduler():
    scheduler.shutdown(wait=False)
