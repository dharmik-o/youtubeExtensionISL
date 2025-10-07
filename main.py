import spacy
from flask import Flask, request, jsonify, render_template, send_from_directory
from flask_cors import CORS

# --- App and NLP Model Initialization ---
app = Flask(__name__, static_folder='static', static_url_path='')
CORS(app) # Enable Cross-Origin Resource Sharing for the Flask app

# Load the spaCy English model
try:
    nlp = spacy.load("en_core_web_sm")
except OSError:
    print("Spacy 'en_core_web_sm' model not found.")
    print("Please run: python -m spacy download en_core_web_sm")
    nlp = None

# --- NLP Logic for ISL Structure ---
def text_to_isl_structure(sentence):
    if not nlp:
        return sentence.split()

    doc = nlp(sentence)
    
    # 1. Prioritize important words (NOUN, VERB, ADJ, ADV) that are not stop words.
    important_words = [token for token in doc if token.pos_ in ["NOUN", "VERB", "ADJ", "ADV"] and not token.is_stop]

    # If the strict filter yields results, use the ISL reordering logic.
    important_words = [
    token for token in doc
    if token.pos_ in ["NOUN", "VERB", "ADJ", "ADV", "INTJ", "PRON", "AUX"]
    and not token.is_punct
]

    if important_words:
        lemmas = [token.lemma_ for token in important_words]
        nouns = [t.lemma_ for t in important_words if t.pos_ == "NOUN"]
        verbs = [t.lemma_ for t in important_words if t.pos_ == "VERB" or t.pos_ == "AUX"]
        others = [t.lemma_ for t in important_words if t.pos_ not in ["NOUN", "VERB", "AUX"]]
        isl_order = nouns + others + verbs
        return isl_order

    fallback_words = [token.lemma_ for token in doc if not token.is_stop and not token.is_punct]
    if not fallback_words:
        fallback_words = [token.text for token in doc if not token.is_punct]
    return fallback_words


# --- Flask Routes ---
@app.route('/')
def index():
    return render_template('index.html')

@app.route('/process_text', methods=['POST'])
def process_text():
    data = request.get_json()
    if not data or 'text' not in data:
        return jsonify({"error": "Invalid input"}), 400

    sentence = data['text']
    print(f"Received sentence: {sentence}")
    
    isl_ordered_words = text_to_isl_structure(sentence)
    print(f"Processed ISL order: {isl_ordered_words}")
    
    return jsonify({"isl_order": isl_ordered_words})

# Serve static files (for the web UI and extension resources)
@app.route('/static/<path:path>')
def serve_static(path):
    return send_from_directory('static', path)

if __name__ == "__main__":
    app.run(host='0.0.0.0', port=5000)
