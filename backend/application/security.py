import os
import smtplib
from datetime import datetime, timedelta, timezone
from email.mime.text import MIMEText

from dotenv import load_dotenv
from itsdangerous import URLSafeTimedSerializer
from jose import jwt
from passlib.context import CryptContext

load_dotenv()
ACCESS_TOKEN_EXPIRE_MINUTES = 30
EMAIL_SENDER = os.getenv("EMAIL_SENDER")
EMAIL_PASSWORD = os.getenv("EMAIL_PASSWORD")
SECRET_KEY = os.getenv("SECRET_KEY")
ALGORITHM = "HS256"
serializer = URLSafeTimedSerializer(SECRET_KEY)
SALT = "reset-password-salt"

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def create_access_token(data: dict, expires_delta: timedelta = None):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (
        expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def verify_reset_token(token: str, max_age: int = 3600):
    try:
        return serializer.loads(token, salt=SALT, max_age=max_age)
    except Exception:
        return None


def generate_reset_token(email: str):
    return serializer.dumps(email, salt=SALT)


def send_password_reset_email(email: str, request_host: str = None):
    token = generate_reset_token(email)
    # Use environment variable, request host, or default to localhost
    if request_host:
        # Extract protocol and host from request, use port 3000 for frontend
        if request_host.startswith('http'):
            base_url = request_host.replace(':8000', ':3000')
        else:
            base_url = f"http://{request_host.replace(':8000', ':3000')}"
        frontend_url = base_url
    else:
        frontend_url = os.getenv("FRONTEND_URL", "http://localhost:3000")
    
    link = f"{frontend_url}/reset-password?token={token}"
    msg = MIMEText(f"Click to reset your password: {link}")
    msg["Subject"] = "Password Reset"
    msg["From"] = EMAIL_SENDER
    msg["To"] = email

    with smtplib.SMTP_SSL("smtp.gmail.com", 465) as smtp:
        smtp.login(EMAIL_SENDER, EMAIL_PASSWORD)
        smtp.send_message(msg)
