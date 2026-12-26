import json
import re
import urllib.parse
import urllib.request
import numpy as np

# Multi-domain prior-art database (Keep/expand your existing entries here)
PATENT_CORPUS = [
    # 1. NLP, Semantic Search & Transformers
    {
        "patent_id": "US-11941245-B2",
        "title": "Bi-encoder transformer architecture for automated prior-art patent similarity retrieval",
        "abstract": "A contextual natural language processing engine that maps multi-section patent claims and abstracts into high-dimensional dense vector embeddings to perform semantic search, novelty assessments, and prior-art discovery against document repositories.",
        "assignee": "DeepSemantics AI Inc.",
        "filing_date": "2023-04-18"
    },
    {
        "patent_id": "US-11756012-B1",
        "title": "Dense retrieval and cross-encoder reranking for legal and technical documentation",
        "abstract": "Methods and systems executing dual-stage neural information retrieval using approximate nearest neighbors across transformer embeddings followed by attention-based cross-attention scoring.",
        "assignee": "Lexis Intelligence Systems Corp.",
        "filing_date": "2022-11-09"
    },
    # 2. EdTech & Student Academic Analytics
    {
        "patent_id": "US-11495132-B2",
        "title": "Machine learning system for predicting student academic performance and retention",
        "abstract": "An adaptive neural network system analyzing student behavioral metrics, assignment submissions, formative assessment scores, and LMS platform interaction metrics to forecast academic failure risks and trigger proactive intervention alerts.",
        "assignee": "Cognitive Learning Systems Inc.",
        "filing_date": "2022-06-14"
    },
    {
        "patent_id": "US-10984671-B1",
        "title": "Intelligent automated tutoring and student struggle-detection platform",
        "abstract": "Methods and computing infrastructure for monitoring user interaction time, error patterns, and cognitive load to dynamically adjust curriculum pace and recommend tailored learning materials.",
        "assignee": "EduTech Research Labs",
        "filing_date": "2021-03-22"
    },
    {
        "patent_id": "US-10453358-B2",
        "title": "Predictive behavioral analytics engine for educational institutions",
        "abstract": "System and method for continuous tracking of student attendance, participation velocity, and grade trends to identify students at risk of academic failure.",
        "assignee": "NextGen University Tech",
        "filing_date": "2019-10-29"
    },
    # 3. Healthcare & Clinical AI
    {
        "patent_id": "US-11568980-B2",
        "title": "Predictive diagnostic system using deep learning on multimodal patient health records",
        "abstract": "Automated clinical decision support analyzing longitudinal electronic health records, patient vitals, and laboratory indicators to assess clinical patient risk trajectories and disease progression.",
        "assignee": "HealthPulse Analytics",
        "filing_date": "2023-01-31"
    },
    {
        "patent_id": "US-11348682-B2",
        "title": "Deep learning automated retinal disease and diabetic retinopathy diagnostics",
        "abstract": "Convolutional neural network architecture configured to segment retinal fundus images, evaluate microvascular lesions, and generate diagnostic triage scores for diabetic retinopathy stages.",
        "assignee": "OcularAI MedTech Inc.",
        "filing_date": "2022-05-31"
    },
    # 4. Agriculture & Robotics
    {
        "patent_id": "US-11823412-B2",
        "title": "Machine learning based automated visual crop disease diagnostics",
        "abstract": "Deep convolutional neural networks and multi-spectral edge sensors for rapid identifying of foliar blights and automated field treatment targeting.",
        "assignee": "BioCrop Systems LLC",
        "filing_date": "2023-11-21"
    },
    {
        "patent_id": "EP-3891720-A1",
        "title": "Autonomous drone system for aerial agricultural spraying and pest monitoring",
        "abstract": "Unmanned aerial vehicle platform performing autonomous flight over crops, capturing hyperspectral image sets and executing localized chemical spraying.",
        "assignee": "AgriTech Automation Corp",
        "filing_date": "2021-10-13"
    }
]

# Local fallback demo papers (used only if OpenAlex API is unreachable)
RESEARCH_PAPERS = [
    {
        "id": "p-2026-1",
        "title": "Foundation Transformer Models for Predicting Student Performance Trajectories",
        "authors": "Dr. Maria Santos, Alex Vance, Julian K.",
        "journal": "IEEE Transactions on Learning Technologies",
        "year": 2026,
        "citations": 18,
        "abstract": "A longitudinal evaluation of predictive classification algorithms and deep self-attention architectures trained on modern educational data repositories to forecast student academic performance and graduation outcomes."
    },
    {
        "id": "p-2025-1",
        "title": "Predictive Feature Selection in Learning Management Telemetry for Student Retention",
        "authors": "Elena Rostova, Dr. Julian Chen",
        "journal": "ACM Conference on Computer-Supported Learning",
        "year": 2025,
        "citations": 54,
        "abstract": "This paper examines continuous formative metrics, engagement frequency, and automated early intervention models deployed across universities to mitigate dropout hazards."
    },
    {
        "id": "p-2024-1",
        "title": "Multimodal Student Performance Analytics via Tabular Deep Learning Pipelines",
        "authors": "Marcus Sterling, H. Tanaka",
        "journal": "Journal of Educational Data Mining",
        "year": 2024,
        "citations": 86,
        "abstract": "We present an end-to-end framework integrating continuous grading records, LMS interaction logs, and demographic parity constraints into calibrated neural classifiers."
    },
    {
        "id": "p-2023-1",
        "title": "Empirical Benchmark of Supervised Machine Learning for Higher Education Outcomes",
        "authors": "David O. Adeleke, Sarah Jenkins",
        "journal": "Computers & Education: Artificial Intelligence",
        "year": 2023,
        "citations": 110,
        "abstract": "A comparative benchmark study evaluating preprocessing routines, missing data imputation, and Gradient Boosted Trees for predicting undergraduate semester retention."
    },
    {
        "id": "p-2022-1",
        "title": "Explainable AI Decision Support Frameworks for Academic Early Warning Systems",
        "authors": "Rachel Green, Dr. Kenneth Miller",
        "journal": "Springer Lecture Notes in Artificial Intelligence",
        "year": 2022,
        "citations": 135,
        "abstract": "Applying SHAP and LIME interpretability techniques to complex student outcome prediction models to assist university academic advisers in timely interventions."
    },
    {
        "id": "p-2021-1",
        "title": "Time-Series Modeling of Formative Assessment Logs for Performance Prediction",
        "authors": "Carlos Mendez, Liam Thorne",
        "journal": "IEEE Transactions on Education",
        "year": 2021,
        "citations": 168,
        "abstract": "Analyzing sequential submissions and forum participation trajectories over 16-week courses to forecast final assessment scores prior to midterms."
    },
    {
        "id": "p-2020-1",
        "title": "Foundational Approaches to Machine Learning in Student Attrition Modeling",
        "authors": "Priya K. Patel, Dr. Ronald Weiser",
        "journal": "ACM Transactions on Intelligent Systems",
        "year": 2020,
        "citations": 215,
        "abstract": "A baseline investigation exploring classical classification algorithms, regularization strategies, and survey features for predicting college freshman persistence."
    }
]

STOP_WORDS = {
    "the", "and", "for", "that", "this", "with", "from", "into", "using",
    "based", "system", "method", "methods", "platform", "analysis", "data",
    "model", "models", "framework", "approach", "study", "paper", "present"
}

# Lazy-load optional semantic model once for speed
_EMBED_MODEL = None
_EMBED_AVAILABLE = None


def _get_embedding_model():
    global _EMBED_MODEL, _EMBED_AVAILABLE
    if _EMBED_AVAILABLE is False:
        return None
    if _EMBED_MODEL is not None:
        return _EMBED_MODEL
    try:
        from sentence_transformers import SentenceTransformer
        _EMBED_MODEL = SentenceTransformer("all-MiniLM-L6-v2")
        _EMBED_AVAILABLE = True
        return _EMBED_MODEL
    except Exception:
        _EMBED_AVAILABLE = False
        return None


def extract_keywords(text):
    """Clean and split text into normalized, meaningful tokens."""
    if not text:
        return []
    tokens = re.findall(r'[a-zA-Z]{3,}', text.lower())
    return [t for t in tokens if t not in STOP_WORDS]


def _hybrid_score(query_text, corpus_texts):
    """
    Returns an array of true similarity scores in [0.0, 1.0].
    Uses 70% Semantic Embeddings + 30% TF-IDF when sentence-transformers is installed;
    otherwise uses pure TF-IDF cosine similarity.
    """
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.metrics.pairwise import cosine_similarity

    # 1. Lexical TF-IDF score (catches exact terms & acronyms)
    try:
        vectorizer = TfidfVectorizer(
            stop_words="english",
            ngram_range=(1, 2),
            sublinear_tf=True,
            min_df=1
        )
        tfidf_matrix = vectorizer.fit_transform([query_text] + corpus_texts)
        tfidf_scores = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:]).flatten()
    except Exception:
        q_tokens = set(extract_keywords(query_text))
        tfidf_scores = np.array([
            len(q_tokens & set(extract_keywords(t))) / max(1, len(q_tokens | set(extract_keywords(t))))
            for t in corpus_texts
        ])

    # 2. Semantic Dense Embedding score (catches synonyms & meaning)
    model = _get_embedding_model()
    if model is not None:
        try:
            q_emb = model.encode([query_text], normalize_embeddings=True)
            doc_embs = model.encode(corpus_texts, normalize_embeddings=True)
            sem_scores = np.clip(np.dot(doc_embs, q_emb.T).flatten(), 0.0, 1.0)
            return (0.7 * sem_scores) + (0.3 * tfidf_scores)
        except Exception:
            pass

    return tfidf_scores


def _confidence_label(score_pct):
    if score_pct >= 65:
        return "Very High"
    elif score_pct >= 35:
        return "Moderate"
    elif score_pct >= 15:
        return "Low"
    return "Minimal"


def compute_similarity(query_text, custom_corpus=None, top_k=5):
    """
    Computes true hybrid similarity between query_text and patent corpus.
    """
    if not query_text or not query_text.strip():
        return []

    corpus = custom_corpus if custom_corpus else PATENT_CORPUS
    # Weight titles higher than abstracts by repeating the title twice
    corpus_texts = [
        f"{p.get('title', '')} {p.get('title', '')} {p.get('abstract', '')}"
        for p in corpus
    ]

    raw_scores = _hybrid_score(query_text, corpus_texts)
    ranked_indices = np.argsort(raw_scores)[::-1]
    q_tokens = set(extract_keywords(query_text))

    results = []
    for idx in ranked_indices[:top_k]:
        score_pct = round(float(raw_scores[idx]) * 100, 1)
        doc = corpus[idx]
        doc_tokens = set(extract_keywords(f"{doc.get('title', '')} {doc.get('abstract', '')}"))
        matched_terms = sorted(list(q_tokens & doc_tokens))[:8]

        results.append({
            "id": doc.get("patent_id"),
            "patent_id": doc.get("patent_id"),
            "title": doc.get("title"),
            "abstract": doc.get("abstract"),
            "assignee": doc.get("assignee", "Unknown"),
            "filing_date": doc.get("filing_date", "2023-01-01"),
            "score": score_pct,
            "similarity": score_pct,
            "confidence": _confidence_label(score_pct),
            "matched_terms": matched_terms
        })

    return results


def _reconstruct_abstract(inverted_index):
    """Converts OpenAlex abstract_inverted_index into plain readable text."""
    if not inverted_index or not isinstance(inverted_index, dict):
        return ""
    word_positions = {}
    for word, positions in inverted_index.items():
        if isinstance(positions, list):
            for pos in positions:
                word_positions[pos] = word
    return " ".join(word_positions[i] for i in sorted(word_positions.keys()))


def fetch_openalex_papers(query_text, from_year=2020, to_year=2026, per_page=10):
    """Fetches real published research papers from the free OpenAlex REST API."""
    if not query_text or not query_text.strip():
        return []

    params = {
        "search": query_text.strip(),
        "filter": f"publication_year:{int(from_year)}-{int(to_year)}",
        "per-page": per_page,
        "sort": "relevance_score:desc"
    }
    url = f"https://api.openalex.org/works?{urllib.parse.urlencode(params)}"
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "PatentlyAI-Research-Tool/1.0"}
    )

    try:
        with urllib.request.urlopen(req, timeout=8) as response:
            data = json.loads(response.read().decode("utf-8"))
    except Exception:
        return []

    papers = []
    for idx, item in enumerate(data.get("results", [])):
        title = item.get("title") or "Untitled Research Paper"
        authors_list = [
            a.get("author", {}).get("display_name", "")
            for a in (item.get("authorships") or [])[:4]
            if a.get("author", {}).get("display_name")
        ]
        authors_str = ", ".join(authors_list) if authors_list else "Unknown Authors"

        primary_loc = item.get("primary_location") or {}
        source = primary_loc.get("source") or {}
        journal = source.get("display_name") or "Academic Publication"

        abstract = _reconstruct_abstract(item.get("abstract_inverted_index"))
        if not abstract:
            abstract = f"Published work titled '{title}' indexed in OpenAlex."

        paper_id = (item.get("id") or "").split("/")[-1] or f"oa-{idx}"

        papers.append({
            "id": paper_id,
            "title": title,
            "authors": authors_str,
            "journal": journal,
            "year": item.get("publication_year", from_year),
            "citations": item.get("cited_by_count", 0),
            "abstract": abstract,
            "url": item.get("doi") or item.get("id", "")
        })

    return papers


def search_academic_papers(query_text, from_year=2020, to_year=2026):
    """
    Fetches real research papers from OpenAlex between from_year and to_year,
    then ranks them using TF-IDF (+ optional Sentence-BERT) similarity.
    Falls back to local demo RESEARCH_PAPERS only if OpenAlex is unreachable.
    """
    start_yr = int(from_year) if from_year else 2020
    end_yr = int(to_year) if to_year else 2026

    scoped_papers = fetch_openalex_papers(query_text, start_yr, end_yr, per_page=10)

    # Fallback to local sample dataset if offline or API returned nothing
    if not scoped_papers:
        scoped_papers = [
            dict(p) for p in RESEARCH_PAPERS if start_yr <= p.get("year", 0) <= end_yr
        ]

    if not scoped_papers:
        return []

    if not query_text or not query_text.strip():
        scoped_papers.sort(key=lambda x: x.get("year", 0), reverse=True)
        for p in scoped_papers:
            p["similarityScore"] = 0.0
        return scoped_papers

    corpus_texts = [
        f"{p.get('title', '')} {p.get('title', '')} {p.get('abstract', '')}"
        for p in scoped_papers
    ]
    raw_scores = _hybrid_score(query_text, corpus_texts)

    for i, paper in enumerate(scoped_papers):
        paper["similarityScore"] = round(float(raw_scores[i]) * 100, 1)

    # Sort by relevance first, then recency
    scoped_papers.sort(key=lambda x: (x["similarityScore"], x.get("year", 0)), reverse=True)
    return scoped_papers


def summarize_research_paper(text, title="", num_sentences=3):
    """
    Lightweight extractive summarizer tailored for research paper abstracts
    and full-text excerpts. Zero heavy ML model downloads required.
    """
    if not text or not text.strip():
        return {
            "summary": "",
            "key_points": [],
            "keywords": [],
            "compression_ratio": 0.0
        }

    # Split into sentences cleanly
    raw_sentences = [
        s.strip()
        for s in re.split(r'(?<=[.!?])\s+', text.strip())
        if len(s.strip()) > 20
    ]

    if not raw_sentences:
        return {
            "summary": text.strip(),
            "key_points": [text.strip()],
            "keywords": extract_keywords(text)[:6],
            "compression_ratio": 100.0
        }

    # If the text is already short, return it directly
    if len(raw_sentences) <= num_sentences:
        return {
            "summary": " ".join(raw_sentences),
            "key_points": raw_sentences,
            "keywords": extract_keywords(text)[:6],
            "compression_ratio": 100.0
        }

    # Build normalized word frequencies
    words = extract_keywords(text)
    freq = {}
    for w in words:
        freq[w] = freq.get(w, 0) + 1
    max_freq = max(freq.values()) if freq else 1
    for w in freq:
        freq[w] /= max_freq

    # Boost words that also appear in the paper title
    title_words = set(extract_keywords(title))
    total_sents = len(raw_sentences)

    scored = []
    for idx, sent in enumerate(raw_sentences):
        sent_words = extract_keywords(sent)
        if not sent_words:
            continue

        # Base TF score
        score = sum(freq.get(w, 0) for w in sent_words) / (len(sent_words) ** 0.7)

        # Boost title overlap
        if title_words:
            overlap = len(set(sent_words) & title_words)
            score += overlap * 0.25

        # Slight boost for opening (problem statement) and closing (findings/conclusion)
        if idx == 0:
            score += 0.35
        elif idx == total_sents - 1:
            score += 0.20

        scored.append((idx, sent, score))

    # Pick top sentences, then restore original reading order
    top_scored = sorted(scored, key=lambda x: x[2], reverse=True)[:num_sentences]
    top_ordered = sorted(top_scored, key=lambda x: x[0])

    summary_text = " ".join(s[1] for s in top_ordered)
    key_points = [s[1] for s in top_ordered]

    top_keywords = [
        w for w, _ in sorted(freq.items(), key=lambda item: item[1], reverse=True)[:6]
    ]

    orig_words = max(1, len(text.split()))
    sum_words = len(summary_text.split())
    compression = round((sum_words / orig_words) * 100, 1)

    return {
        "summary": summary_text,
        "key_points": key_points,
        "keywords": top_keywords,
        "compression_ratio": compression
    }