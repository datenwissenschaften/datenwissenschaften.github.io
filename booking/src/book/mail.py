import smtplib
from email.message import EmailMessage
from typing import Protocol

# Fastmail's submission server; it takes the same app password as CalDAV when that password includes SMTP.
SMTP_HOST = "smtp.fastmail.com"
SMTP_PORT = 465


class Mailer(Protocol):
    def send(self, mail: EmailMessage) -> None: ...


class SmtpMailer:
    def __init__(self, user: str, password: str):
        self.user = user
        self.password = password

    def send(self, mail: EmailMessage) -> None:
        with smtplib.SMTP_SSL(SMTP_HOST, SMTP_PORT, timeout=15) as server:
            server.login(self.user, self.password)
            server.send_message(mail)
