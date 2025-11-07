# logic/dictionary_handler.py

import os
import requests
from urllib.parse import quote
from dotenv import load_dotenv  # load variables from .env

load_dotenv()  # ensure .env values are available

# -----------------------------
# Trie Implementation
# -----------------------------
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


# -----------------------------
# Load words into Trie
# -----------------------------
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


# -----------------------------
# Fetch Images from Pexels API
# -----------------------------
PEXELS_API_KEY = os.getenv("PEXELS_API_KEY")
PEXELS_URL = "https://api.pexels.com/v1/search"

def fetch_image(word, num_images=1):
    """
    Fetch relevant images using the Pexels API.
    Returns a list of URLs for the searched word.
    """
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


# -----------------------------
# Check Word and Fetch Resource
# -----------------------------
def check_word_and_get_resource(word, trie):
    """
    Checks if the word exists in ISL dictionary.
    If not, fetches an image using Pexels.
    If no image is found, it will be finger-spelled.
    """
    if trie.search(word.lower()):
        return {"word": word, "type": "ISL"}
    else:
        images = fetch_image(word)
        if images:
            return {"word": word, "type": "image", "url": images[0]}
        else:
            return {"word": word, "type": "spell"}
