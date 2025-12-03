# Software Technologies Used in the YouTube ISL Sign Language Companion

This document provides a detailed overview of the software technologies, libraries, and frameworks used in the development of the YouTube ISL Sign Language Companion browser extension.

## 1. Core Architecture

The project follows a client-server architecture, consisting of two main components:

-   **Browser Extension (Frontend)**: A Chrome Extension that runs in the user's browser, interacts with YouTube's webpage, and displays the sign language animations.
-   **Local Server (Backend)**: A Python-based server that runs on the user's local machine, responsible for Natural Language Processing (NLP) of the YouTube captions.

## 2. Frontend Technologies

The frontend is built as a **Chrome Extension (Manifest V3)**, using a combination of web technologies and Chrome-specific APIs.

### 2.1. Core Languages

-   **HTML5**: Used for structuring the popup (`popup.html`) and the player window (`player.html`).
-   **CSS3**: Used for basic styling of the popup and the player.
-   **JavaScript (ES6)**: The primary language for the extension's logic, including DOM manipulation, event handling, and communication with the backend.

### 2.2. Chrome Extension APIs

-   **`chrome.tabs`**: Used in `popup.js` to query for the active tab and get its URL to ensure the extension is running on a YouTube page.
-   **`chrome.scripting`**: Used in `popup.js` to programmatically inject the `content.js` script into the active YouTube tab.
-   **`chrome.runtime`**: Used for communication between different parts of the extension (e.g., `popup.js` to `content.js`) and for resolving URLs to local extension resources (`chrome.runtime.getURL`).

### 2.3. Key JavaScript Concepts

-   **DOM Manipulation**: The `content.js` script dynamically creates and injects an `<iframe>` into the YouTube page to serve as the player.
-   **`MutationObserver`**: A key component in `content.js` that monitors the YouTube player's caption container for any changes (i.e., new captions). This allows the extension to capture captions in real-time.
-   **`postMessage`**: Used for secure, cross-origin communication between the `content.js` script (running on `youtube.com`) and the `player.html` `<iframe>` (running on a `chrome-extension://` URL).
-   **`fetch` API**: Used in `player.js` to send the captured caption text to the backend for NLP processing and receive the results.

### 2.4. Sign Language Animation

-   **CWASA (Signing Avatars)**: A specialized JavaScript library for rendering and animating 3D signing avatars. The project uses this library to display the Indian Sign Language (ISL) animations.
-   **SiGML (Signing Gesture Markup Language)**: An XML-based format for describing sign language gestures. The extension includes a large collection of `.sigml` files, each representing a word or a character in ISL. The CWASA player interprets these files to generate the animations.

## 3. Backend Technologies

The backend is a lightweight local server built with Python and the Flask web framework.

### 3.1. Core Language

-   **Python 3.x**: The programming language for the backend logic.

### 3.2. Framework and Libraries

-   **Flask**: A micro web framework used to create the local server and expose an API endpoint (`/process_text`) for the frontend to call.
-   **Flask-Cors**: A Flask extension that handles Cross-Origin Resource Sharing (CORS). This is essential for allowing the frontend (on `youtube.com`) to make requests to the backend (on `localhost:5000`).
-   **spaCy**: A powerful open-source library for Natural Language Processing. It is used to process the raw caption text, perform tasks like tokenization (breaking text into words), and potentially lemmatization or part-of-speech tagging to identify the root form of words before looking them up in the SiGML dictionary.
-   **requests**: A standard Python library for making HTTP requests. While not explicitly shown in the frontend-backend communication, it might be used for other purposes, such as fetching data from external APIs.
-   **python-dotenv**: A library for managing environment variables. This is used to load configuration settings (e.g., API keys, database URLs) from a `.env` file, which is a good practice for keeping sensitive information out of the source code.

## 4. Data Formats

-   **JSON (JavaScript Object Notation)**: The primary data format for communication between the frontend and backend. The frontend sends the caption text as a JSON object, and the backend responds with a JSON object containing the processed words and their types (e.g., 'ISL', 'spell').
-   **SiGML (XML)**: As mentioned above, this is the format for defining the sign language animations.

## 5. Development and Tooling

-   **Visual Studio Code**: The IDE used for development, as indicated by the environment details.
-   **Git**: The version control system used for managing the source code, with the project hosted on GitHub.
