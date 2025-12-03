# Essential Algorithms and Code Snippets

This document outlines the core algorithms and essential code snippets that power the YouTube ISL Sign Language Companion.

## 1. Backend Algorithms (`main.py`)

The backend is responsible for processing the natural language of the YouTube captions and preparing it for animation.

### 1.1. Trie-Based Dictionary Search

A **Trie** data structure is used for efficient lookup of words in the ISL dictionary. This is much faster than searching through a list, especially with a large vocabulary.

```python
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

def load_words_into_trie(filepath="words.txt"):
    trie = Trie()
    try:
        with open(filepath, "r", encoding="utf-8") as file:
            for line in file:
                word = line.strip()
                if word:
                    trie.insert(word)
    except FileNotFoundError:
        print(f"⚠️ Warning: {filepath} not found.")
    return trie

trie = load_words_into_trie()
```

### 1.2. English to ISL Sentence Conversion

This algorithm uses the **`spaCy`** library to parse English sentences (which typically follow a Subject-Verb-Object order) and reorder them into an ISL-friendly Subject-Object-Verb (SOV) structure. It also handles questions and strips out non-essential words.

```python
def convert_to_isl_format(sentence: str, nlp):
    sentence = sentence.strip().lower()
    if not sentence:
        return "Empty input."
    doc = nlp(sentence)    
    subject, verb, dobject, iobject, prep_object, question_word = "", "", "", "", "", ""
    for token in doc:
        if token.dep_ == "ROOT" and token.pos_ == "VERB":
            verb = token.lemma_
            break
    for token in doc:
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
    if subject and verb and final_object:
        isl_sentence = f"{subject.upper()} {final_object.upper()} {verb.upper()}"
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
```

### 1.3. Text Processing API Endpoint

This Flask route receives text from the frontend, orchestrates the sentence conversion and word lookup, and returns a structured JSON response that the frontend can use to populate the animation queue.

```python
@app.route('/process_text', methods=['POST'])
def process_text():
    data = request.get_json()
    sentence = data['text']
    
    isl_ordered_words = convert_to_isl_format(sentence, nlp)
    
    results = []
    for word in isl_ordered_words:
        # check_word_and_get_resource uses the Trie to find the word
        # and fetches an image if it's not in the dictionary.
        result = check_word_and_get_resource(word, trie)
        results.append(result)
    
    return jsonify({"results": results})
```

## 2. Frontend Algorithms

The frontend is responsible for detecting captions on YouTube and managing the animation player.

### 2.1. Real-time Caption Detection (`content.js`)

This algorithm uses a **`MutationObserver`** to watch the YouTube player's DOM for new caption elements. When a new caption is detected, it is extracted and sent to the player `iframe` for processing.

```javascript
function startCaptionObserver() {
    const targetNode = document.querySelector('.ytp-caption-window-container');
    if (!targetNode) {
      setTimeout(startCaptionObserver, 2000); // Retry if not found
      return;
    }

    const config = { childList: true, subtree: true };

    const callback = (mutationsList) => {
      for (const mutation of mutationsList) {
        if (mutation.type === 'childList') {
          mutation.addedNodes.forEach(node => {
            if (node.nodeType === Node.ELEMENT_NODE && node.textContent.trim() !== "") {
              const captionText = node.textContent.trim();
              if (playerFrame && isPlayerVisible) {
                // Send the caption to the player iframe
                playerFrame.contentWindow.postMessage(
                  { action: 'animate', text: captionText },
                  playerFrame.src
                );
              }
            }
          });
        }
      }
    };

    observer = new MutationObserver(callback);
    observer.observe(targetNode, config);
}
```

### 2.2. Asynchronous Animation Queue (`player.js`)

This system ensures that animations and images are displayed in the correct sequence, without overlapping. It uses an `async/await` structure to process a queue of items received from the backend.

```javascript
let wordQueue = [];
let isPlayerProcessing = false;

async function processQueue() {
    if (isPlayerProcessing) return;
    isPlayerProcessing = true;

    while (wordQueue.length > 0) {
        const item = wordQueue.shift();
        await waitForPlayerReady(); // Critical step to prevent overlap

        if (item.type === 'ISL') {
            await playWord(item.word);
        } else if (item.type === 'image') {
            displayImage(item.url);
            await new Promise(resolve => setTimeout(resolve, 2000));
            hideImage();
        } else if (item.type === 'spell') {
            await spellWord(item.word);
        }
    }

    isPlayerProcessing = false;
}
```

### 2.3. Player Readiness Check (`player.js`)

This is a crucial helper function for the animation queue. It polls the state of the CWASA animation player to determine when the current animation has finished. This allows the `processQueue` function to wait until the player is ready for the next command.

```javascript
function waitForPlayerReady() {
    return new Promise(resolve => {
        let lastGloss = null;
        let stableCount = 0;

        const interval = setInterval(() => {
            const currentGloss = document.querySelector(".txtGloss.av0").value;

            // Condition 1: Player is explicitly ready.
            if (currentGloss === "[none]" || currentGloss === "") {
                clearInterval(interval);
                resolve();
                return;
            }

            // Condition 2: Animation has finished (gloss is stable).
            if (currentGloss === lastGloss) {
                stableCount++;
            } else {
                lastGloss = currentGloss;
                stableCount = 0;
            }

            if (stableCount >= 5) { // Assume finished after 500ms of no change
                clearInterval(interval);
                resolve();
            }
        }, 100); // Check every 100ms
    });
}
