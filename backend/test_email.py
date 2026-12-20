import sys
import time

from app.services.email_sender import send_email, send_email_async

if __name__ == "__main__":  # obavezno na Windowsu zbog multiprocessing
    to = sys.argv[1]
    send_email(to, "DRS test (direktno)", "Radi direktno slanje.")
    send_email_async(to, "DRS test (proces)", "Radi slanje iz zasebnog procesa.")
    print("Ovo se ispiše odmah, ne čeka email")
    time.sleep(10)  # da glavni proces sačeka dijete