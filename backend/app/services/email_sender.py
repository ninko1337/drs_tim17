import os
import smtplib
import ssl
from email.message import EmailMessage
from multiprocessing import Process

from dotenv import load_dotenv

# Dijete-proces na Windowsu ("spawn") ponovo uvozi modul, pa učitavamo .env
load_dotenv()


def send_email(to, subject, body):
    """Blokirajuće slanje. Rute ga ne zovu direktno, nego preko send_email_async."""
    host = os.getenv("MAIL_HOST", "smtp.gmail.com")
    port = int(os.getenv("MAIL_PORT", "587"))
    username = os.getenv("MAIL_USERNAME")
    password = os.getenv("MAIL_PASSWORD")
    sender = os.getenv("MAIL_FROM") or username

    msg = EmailMessage()
    msg["From"] = sender
    msg["To"] = to
    msg["Subject"] = subject
    msg.set_content(body)

    try:
        with smtplib.SMTP(host, port, timeout=15) as smtp:
            smtp.starttls(context=ssl.create_default_context())
            smtp.login(username, password)
            smtp.send_message(msg)
        print(f"[email] poslat na {to}: {subject}")
    except Exception as e:
        # Greška u procesu ne smije da obori HTTP server
        print(f"[email] GREŠKA pri slanju na {to}: {e}")


def send_email_async(to, subject, body):
    """Šalje email u zasebnom procesu, HTTP odgovor ne čeka."""
    Process(target=send_email, args=(to, subject, body), daemon=True).start()