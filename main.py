import spacy
from flask import Flask, request, jsonify, render_template, send_from_directory
from flask_cors import CORS
import os
import requests
from urllib.parse import quote
from dotenv import load_dotenv  # load variables from .env

load_dotenv()  # ensure .env values are available

# --- App and NLP Model Initialization ---
# static_url_path='' allows serving static files (like SignFiles) from the root URL
app = Flask(__name__, static_folder='static', static_url_path='')
CORS(app) # Enable Cross-Origin Resource Sharing for the Flask app

# Load the spaCy English model
try:
    nlp = spacy.load("en_core_web_sm")
except OSError:
    print("Spacy 'en_core_web_sm' model not found.")
    print("Please run: python -m spacy download en_core_web_sm")
    nlp = None

# --- Trie Implementation ---
class TrieNode:
    def __init__(self):
        self.children = {}
        self.is_end = False

class Trie:
    def __init__(self):
        self.root = TrieNode()

    def insert(self, word):
        node = self.root
        for char in word.lower():
            node = node.children.setdefault(char, TrieNode())
        node.is_end = True

    def search(self, word):
        node = self.root
        for char in word.lower():
            if char not in node.children:
                return False
            node = node.children[char]
        return node.is_end

# --- Load words into Trie ---
def load_words_into_trie(filepath="words.txt"):
    trie = Trie()
    try:
        with open(filepath, "r", encoding="utf-8") as file:
            for line in file:
                word = line.strip()
                if word:
                    trie.insert(word)
        print(f"✅ Loaded ISL words from {filepath}")
    except FileNotFoundError:
        print(f"⚠️ Warning: {filepath} not found.")
    return trie

trie = load_words_into_trie()

# --- Fetch Images from Pexels API ---
PEXELS_API_KEY = os.getenv("PEXELS_API_KEY")
PEXELS_URL = "https://api.pexels.com/v1/search"

def fetch_image(word, num_images=1):
    if not PEXELS_API_KEY:
        print("⚠️ Missing PEXELS_API_KEY. Please set it as an environment variable.")
        return []

    headers = {"Authorization": PEXELS_API_KEY}
    params = {"query": word, "per_page": num_images}

    try:
        res = requests.get(PEXELS_URL, headers=headers, params=params, timeout=10)
        res.raise_for_status()
        data = res.json()

        image_urls = [photo["src"]["medium"] for photo in data.get("photos", [])[:num_images]]
        return image_urls
    except Exception as e:
        print(f"⚠️ Error fetching image for '{word}': {e}")
        return []

# --- Check Word and Fetch Resource ---
def check_word_and_get_resource(word, trie):
    if trie.search(word.lower()):
        return {"word": word, "type": "ISL"}
    else:
        images = fetch_image(word)
        if images:
            return {"word": word, "type": "image", "url": images[0]}
        else:
            return {"word": word, "type": "none"}

def convert_to_isl_format(sentence: str, nlp):
    """
    Converts an English sentence to an ISL-friendly format.
    Handles:
      - SVO to SOV structure
      - WH questions
      - Imperatives and short phrases
      - Preserves meaningful words like adjectives/adverbs
    """
    sentence = sentence.strip().lower()
    if not sentence:
        return "Empty input."

    doc = nlp(sentence)
    
    subject, verb, dobject, iobject, prep_object, question_word = "", "", "", "", "", ""

    # --- Root Verb Detection ---
    for token in doc:
        if token.dep_ == "ROOT" and token.pos_ == "VERB":
            verb = token.lemma_
            break

    # --- Component Extraction ---
    for token in doc:
        # WH words (who, what, where, etc.)
        if token.tag_ in ['WDT', 'WP', 'WP$', 'WRB']:
            question_word = token.text
            continue

        if "subj" in token.dep_:
            subject = token.text
        elif "dobj" in token.dep_:
            dobject = token.text
        elif "pobj" in token.dep_:
            prep_object = token.text
        elif "dative" in token.dep_:
            iobject = token.text

    final_object = dobject or iobject or prep_object

    # --- Case 1: Simple SVO structure ---
    if subject and verb and final_object:
        isl_sentence = f"{subject.upper()} {final_object.upper()} {verb.upper()}"
    
    # --- Case 2: Question sentences (Commented out to handle complex sentences better) ---
    # elif question_word:
    #     # E.g., "Who are you?" → "YOU WHO"
    #     if subject:
    #         isl_sentence = f"{subject.upper()} {question_word.upper()}"
    #     else:
    #         isl_sentence = f"{question_word.upper()} {verb.upper()}"

    # --- Case 3: Imperative / short expressions (e.g., "Have a nice day") ---
    else:
        important_pos = {"NOUN", "VERB", "ADJ", "ADV", "PRON", "INTJ"}
        words_to_skip = {'a', 'an', 'the', 'is', 'am', 'are', 'was', 'were'}
        meaningful_words = [
            token.text.upper()
            for token in doc
            if token.pos_ in important_pos and token.text not in words_to_skip
        ]
        isl_sentence = " ".join(meaningful_words) if meaningful_words else sentence.upper()

    return isl_sentence.split()

# --- Flask Routes ---
@app.route('/')
def index():
    return render_template('index.html')

# --- NEW: Teaching Page Route ---
@app.route('/teaching')
def teaching():
    return render_template('teaching.html')
@app.route('/speech')
def speech():
    return render_template('speech.html')
@app.route('/process_text', methods=['POST'])
def process_text():
    data = request.get_json()
    if not data or 'text' not in data:
        return jsonify({"error": "Invalid input"}), 400

    sentence = data['text']
    print(f"Received sentence: {sentence}")
    
    isl_ordered_words = convert_to_isl_format(sentence, nlp)
    print(f"Processed ISL order: {isl_ordered_words}")
    
    results = []
    for word in isl_ordered_words:
        result = check_word_and_get_resource(word, trie)
        results.append(result)
    print (results)
    
    return jsonify({"results": results})

# Serve static files (for the web UI and extension resources)
@app.route('/static/<path:path>')
def serve_static(path):
    return send_from_directory('static', path)

if __name__ == "__main__":
    app.run(host='0.0.0.0', port=5000)