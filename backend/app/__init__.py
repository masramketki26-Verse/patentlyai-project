import os
from flask import Flask
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from dotenv import load_dotenv

load_dotenv()

db = SQLAlchemy()


def create_app():
    app = Flask(__name__)

    # Database configuration (uses SQLite locally if DATABASE_URL is not set)
    app.config["SQLALCHEMY_DATABASE_URI"] = os.getenv(
        "DATABASE_URL", "sqlite:///patentlyai.db"
    )
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

    # Enable CORS across the entire Flask app (handles all routes and preflight OPTIONS)
    CORS(
        app,
        resources={r"/*": {"origins": "*"}},
        supports_credentials=False,
        allow_headers=["Content-Type", "Authorization"],
        methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    )

    db.init_app(app)

    # Register API blueprint
    from app.routes import api_bp
    app.register_blueprint(api_bp, url_prefix="/api")

    # Simple health check route for Render
    @app.route("/", methods=["GET"])
    def health():
        return {"status": "ok", "service": "PatentlyAI Backend"}, 200

    with app.app_context():
        db.create_all()

    return app