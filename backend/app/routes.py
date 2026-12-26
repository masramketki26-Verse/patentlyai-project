from datetime import datetime
from flask import Blueprint, request, jsonify
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from app import db
from app.ml_engine import (
    compute_similarity,
    search_academic_papers,
    summarize_research_paper,
)

api_bp = Blueprint('api', __name__)
CORS(api_bp, resources={r"/*": {"origins": "*"}})


class UserAccount(db.Model):
    __tablename__ = 'user_accounts'
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(255), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


@api_bp.route('/register', methods=['POST', 'OPTIONS'])
def register():
    if request.method == 'OPTIONS':
        return '', 200

    db.create_all()
    data = request.get_json() or {}
    email = (data.get('email') or '').strip().lower()
    password = (data.get('password') or '').strip()

    if not email or not password:
        return jsonify({"status": "error", "error": "Email and password are required."}), 400

    if len(password) < 6:
        return jsonify({"status": "error", "error": "Password must be at least 6 characters."}), 400

    existing = UserAccount.query.filter_by(email=email).first()
    if existing:
        return jsonify({"status": "error", "error": "An account with this email already exists. Please sign in."}), 409

    user = UserAccount(
        email=email,
        password_hash=generate_password_hash(password)
    )
    db.session.add(user)
    db.session.commit()

    return jsonify({
        "status": "success",
        "user": {
            "id": user.id,
            "email": user.email,
            "username": email.split('@')[0]
        }
    }), 201


@api_bp.route('/login', methods=['POST', 'OPTIONS'])
def login():
    if request.method == 'OPTIONS':
        return '', 200

    db.create_all()
    data = request.get_json() or {}
    email = (data.get('email') or '').strip().lower()
    password = (data.get('password') or '').strip()

    if not email or not password:
        return jsonify({"status": "error", "error": "Email and password are required."}), 400

    user = UserAccount.query.filter_by(email=email).first()
    if not user or not check_password_hash(user.password_hash, password):
        return jsonify({"status": "error", "error": "Invalid email or password."}), 401

    return jsonify({
        "status": "success",
        "user": {
            "id": user.id,
            "email": user.email,
            "username": email.split('@')[0]
        }
    }), 200


@api_bp.route('/similarity', methods=['POST', 'OPTIONS'])
def check_similarity():
    if request.method == 'OPTIONS':
        return '', 200

    data = request.get_json() or {}
    title = data.get('title', '')
    desc = data.get('description', '')
    query = f"{title} {desc}".strip()

    results = compute_similarity(query)
    return jsonify({
        "status": "success",
        "results": results,
        "matches": results,
        "count": len(results)
    })


@api_bp.route('/papers', methods=['GET', 'POST', 'OPTIONS'])
def get_papers():
    if request.method == 'OPTIONS':
        return '', 200

    current_year = datetime.now().year
    default_from_year = current_year - 10

    if request.method == 'POST':
        data = request.get_json() or {}
        query = data.get('query', '')
        from_year = data.get('from_year', default_from_year)
        to_year = data.get('to_year', current_year)
    else:
        query = request.args.get('query', '')
        from_year = request.args.get('from_year', default_from_year)
        to_year = request.args.get('to_year', current_year)

    try:
        from_year = int(from_year)
    except (TypeError, ValueError):
        from_year = default_from_year

    try:
        to_year = int(to_year)
    except (TypeError, ValueError):
        to_year = current_year

    papers = search_academic_papers(query, from_year=from_year, to_year=to_year)
    return jsonify({
        "status": "success",
        "papers": papers,
        "results": papers,
        "count": len(papers)
    })


@api_bp.route('/plagiarism', methods=['POST', 'OPTIONS'])
def scan_plagiarism():
    if request.method == 'OPTIONS':
        return '', 200

    data = request.get_json() or {}
    text = data.get('text', '').strip()

    if not text:
        return jsonify({
            "status": "error",
            "error": "Please provide text to scan for overlap."
        }), 400

    matches = compute_similarity(text, top_k=3)
    top_score = matches[0]["score"] if matches else 0.0

    if top_score >= 65:
        verdict = "High Plagiarism Risk"
    elif top_score >= 35:
        verdict = "Moderate Overlap Detected"
    else:
        verdict = "Low Plagiarism Risk"

    matching_sources = [
        {
            "source": f"{m['patent_id']}: {m['title']}",
            "similarity": f"{m['score']}%"
        }
        for m in matches
    ]

    return jsonify({
        "status": "success",
        "similarityScore": top_score,
        "verdict": verdict,
        "matchingSources": matching_sources
    })


@api_bp.route('/summarize', methods=['POST', 'OPTIONS'])
def summarize_paper():
    if request.method == 'OPTIONS':
        return '', 200

    data = request.get_json() or {}
    text = data.get('text', '').strip()
    title = data.get('title', '').strip()
    num_sentences = int(data.get('num_sentences', 3))

    if not text:
        return jsonify({
            "status": "error",
            "error": "Please provide paper text or an abstract to summarize."
        }), 400

    result = summarize_research_paper(text, title=title, num_sentences=num_sentences)
    return jsonify({
        "status": "success",
        **result
    }), 200