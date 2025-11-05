import spacy
import subprocess
import sys

def install_spacy_model(model_name="en_core_web_sm"):
    """Checks if a spaCy model is installed and installs it if not."""
    try:
        spacy.load(model_name)
        print(f"✅ Model '{model_name}' is already installed.")
    except OSError:
        print(f"Model '{model_name}' not found. Installing...")
        try:
            subprocess.check_call([sys.executable, "-m", "spacy", "download", model_name])
            print(f"✅ Successfully installed '{model_name}'.")
        except subprocess.CalledProcessError as e:
            print(f"❌ Error installing model: {e}")
            sys.exit(1)

def remove_unnecessary_words(sentence: str) -> str:
    """
    Removes words that don't have a direct sign in ISL, like determiners
    and auxiliary verbs.
    """
    words_to_remove = ['a', 'an', 'the', 'is', 'am', 'are', 'was', 'were']
    tokens = sentence.lower().split()
    filtered_tokens = [word for word in tokens if word not in words_to_remove]
    return ' '.join(filtered_tokens)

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
    
    # --- Case 2: Question sentences ---
    elif question_word:
        # E.g., "Who are you?" → "YOU WHO"
        if subject:
            isl_sentence = f"{subject.upper()} {question_word.upper()}"
        else:
            isl_sentence = f"{question_word.upper()} {verb.upper()}"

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

    return isl_sentence
