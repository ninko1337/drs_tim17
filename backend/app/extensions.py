# Ovde se prave svi "alati" koje koristi cela aplikacija.
# Bilo koji fajl ih uvozi ovako:  from app.extensions import db, redis_client
import redis
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_migrate import Migrate
from flask_socketio import SocketIO
from flask_sqlalchemy import SQLAlchemy

from .config import Config

db = SQLAlchemy()
migrate = Migrate()
jwt = JWTManager()
cors = CORS()
socketio = SocketIO()

# Redis se ne povezuje odmah, nego tek pri prvoj komandi (npr. redis_client.get(...)).
redis_client = redis.Redis.from_url(Config.REDIS_URL, decode_responses=True)
