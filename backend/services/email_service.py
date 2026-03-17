"""Email notification service for Duo Tasks."""
import os
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.utils import formatdate, make_msgid

SMTP_HOST = os.getenv("SMTP_HOST", "")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER = os.getenv("SMTP_USER", "")
SMTP_PASS = os.getenv("SMTP_PASS", "")
FROM_EMAIL = os.getenv("FROM_EMAIL", "duo-tasks@nexus-agent.local")


def send_email(to_email: str, subject: str, body: str) -> bool:
    """Send an email notification. Returns True on success."""
    if not SMTP_HOST:
        print(f"[EmailService] SMTP not configured. Would send to {to_email}: {subject}")
        return False
    try:
        msg = MIMEMultipart()
        msg["From"] = FROM_EMAIL
        msg["To"] = to_email
        msg["Subject"] = subject
        msg["Date"] = formatdate(localtime=True)
        msg["Message-ID"] = make_msgid(domain="duo-tasks.local")
        msg.attach(MIMEText(body, "plain"))
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=15) as server:
            server.ehlo()
            server.starttls()
            server.login(SMTP_USER, SMTP_PASS)
            server.sendmail(FROM_EMAIL, [to_email], msg.as_string())
        return True
    except Exception as e:
        print(f"[EmailService] Failed to send email: {e}")
        return False


def send_task_reminder(to_email: str, task_title: str, due_date: str) -> bool:
    return send_email(to_email, f"Reminder: {task_title}", f"Your task '{task_title}' is due {due_date}. Don't forget!")


def send_task_assigned(to_email: str, task_title: str, assigned_by: str) -> bool:
    return send_email(to_email, f"New task assigned: {task_title}", f"{assigned_by} assigned you a task: '{task_title}'.")
