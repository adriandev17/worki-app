"""
This module takes care of starting the API Server, Loading the DB and Adding the endpoints
"""
import os
from flask import Flask, jsonify, send_from_directory
from flask_jwt_extended import JWTManager
from flask_migrate import Migrate
from flask_cors import CORS

from api.utils import APIException, generate_sitemap
from api.models import db
from api.routes import api
from api.admin import setup_admin
from api.commands import setup_commands

ENV = "development" if os.getenv("FLASK_DEBUG") == "1" else "production"
static_file_dir = os.path.join(os.path.dirname(
    os.path.realpath(__file__)), '../dist/')

app = Flask(__name__)
app.url_map.strict_slashes = False

# CORS: permite el dominio definido en FRONTEND_URL (o todos si aún no se configura)
raw_origins = os.getenv("FRONTEND_URL", "")
allowed_origins = [
    origin.strip().rstrip("/")
    for origin in raw_origins.split(",")
    if origin.strip()
]
CORS(app, resources={r"/api/*": {"origins": allowed_origins or "*"}})

# Claves de seguridad y límite de archivos (5 MB)
app.config["SECRET_KEY"] = os.getenv("FLASK_APP_KEY", "worki-dev-secret-key")
app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY", "super-secreta-worki")
app.config["MAX_CONTENT_LENGTH"] = 5 * 1024 * 1024
jwt = JWTManager(app)

# Configuración de base de datos (compatible con Neon.tech / PostgreSQL)
db_url = os.getenv("DATABASE_URL")
if db_url is not None:
    app.config['SQLALCHEMY_DATABASE_URI'] = db_url.replace(
        "postgres://", "postgresql://", 1)
else:
    app.config['SQLALCHEMY_DATABASE_URI'] = "sqlite:////tmp/test.db"

app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['SQLALCHEMY_ENGINE_OPTIONS'] = {
    "pool_pre_ping": True,
    "pool_recycle": 300
}

MIGRATE = Migrate(app, db, compare_type=True)
db.init_app(app)

# Admin y comandos CLI
setup_admin(app)
setup_commands(app)

# Blueprint de la API
app.register_blueprint(api, url_prefix='/api')


@app.errorhandler(APIException)
def handle_invalid_usage(error):
    return jsonify(error.to_dict()), error.status_code


@app.route('/')
def sitemap():
    if ENV == "development":
        return generate_sitemap(app)
    index_path = os.path.join(static_file_dir, 'index.html')
    if os.path.isfile(index_path):
        return send_from_directory(static_file_dir, 'index.html')
    return jsonify({"status": "ok", "service": "Worki API"}), 200


@app.route('/<path:path>', methods=['GET'])
def serve_any_other_file(path):
    if not os.path.isfile(os.path.join(static_file_dir, path)):
        path = 'index.html'
    index_or_file = os.path.join(static_file_dir, path)
    if not os.path.isfile(index_or_file):
        return jsonify({"msg": "Recurso no encontrado"}), 404
    response = send_from_directory(static_file_dir, path)
    response.cache_control.max_age = 0
    return response


if __name__ == '__main__':
    PORT = int(os.environ.get('PORT', 3001))
    app.run(host='0.0.0.0', port=PORT, debug=(ENV == "development"))
