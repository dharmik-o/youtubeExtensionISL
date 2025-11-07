// Initialize the CWASA player
document.addEventListener('DOMContentLoaded', (event) => {
    const initCfg = {
        // Override the default resource paths to point to the extension's local files.
        "jasBase": chrome.runtime.getURL("static/jas/loc2021/"),
        "avJARBase": "avatars", // This is relative to jasBase
        
        "avsbsl": ["luna", "siggi", "anna", "marc", "francoise"],
        "avSettings": { "avList": "avsbsl", "initAv": "marc" }
    };
    CWASA.init(initCfg);
});

var playerAvailableToPlay = true;

// This function is now adapted for the extension
function startPlayer(sigmlFileName) {
    // Use chrome.runtime.getURL to get the correct path to the bundled sigml file
    const sigmlURL = chrome.runtime.getURL('static/SignFiles/' + sigmlFileName);
    console.log("Playing SiGML URL: " + sigmlURL);
    
    // Set the URL in the hidden input field for the player
    document.getElementById("URLText").value = sigmlURL;
    
    // Use a small timeout to ensure the value is set before clicking
    setTimeout(() => {
        // The player reads from the input field and plays the animation
        document.querySelector(".bttnPlaySiGMLURL.av0").click();
    }, 100);
}

// --- Animation Queue System ---
let wordQueue = [];
let isPlayerProcessing = false;

// A more robust function that waits for the player to be ready for the next animation.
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

            // If the gloss hasn't changed for 5 checks (500ms), assume it's finished.
            if (stableCount >= 5) {
                clearInterval(interval);
                resolve();
            }
        }, 100); // Check every 100ms
    });
}

// --- New function to display an image ---
function displayImage(url) {
    const imageContainer = document.getElementById('image-display');
    if (!imageContainer) {
        console.error("Image display container not found.");
        return;
    }
    
    // Set the image and make the container visible
    imageContainer.innerHTML = `<img src="${url}" style="max-width: 90%; max-height: 90%; object-fit: contain;">`;
    imageContainer.style.visibility = 'visible';
}

// --- New function to hide the image ---
function hideImage() {
    const imageContainer = document.getElementById('image-display');
    if (imageContainer) {
        imageContainer.style.visibility = 'hidden';
    }
}

async function playWord(word) {
    hideImage(); // Ensure image is hidden before playing a sign
    const wordFileName = word.toLowerCase() + ".sigml";
    startPlayer(wordFileName);
}

async function spellWord(word) {
    hideImage(); // Ensure image is hidden before spelling
    console.log(`Spelling word: "${word}"`);
    const chars = word.toLowerCase().split('');
    for (const char of chars) {
        await waitForPlayerReady();
        const charFileName = char + ".sigml";
        const charSigmlUrl = chrome.runtime.getURL('static/SignFiles/' + charFileName);
        try {
            const charResponse = await fetch(charSigmlUrl);
            if (!charResponse.ok) throw new Error('Char not found');
            
            console.log("...spelling character:", char);
            startPlayer(charFileName);
            await new Promise(resolve => setTimeout(resolve, 400)); // Shorter delay for letters
        } catch (charError) {
            console.log(`...could not find SiGML for character "${char}". Skipping.`);
        }
    }
}

// Processes the word queue one word at a time.
async function processQueue() {
    if (isPlayerProcessing) return;
    isPlayerProcessing = true;

    while (wordQueue.length > 0) {
        const item = wordQueue.shift();
        await waitForPlayerReady();

        if (item.type === 'ISL') {
            await playWord(item.word);
        } else if (item.type === 'image') {
            displayImage(item.url);
            // Wait for a bit to show the image
            await new Promise(resolve => setTimeout(resolve, 2000));
            hideImage();
        } else if (item.type === 'spell') {
            await spellWord(item.word);
        }
        // If type is 'none', we just skip it.
    }

    isPlayerProcessing = false;
    console.log("Word queue is empty.");
}

// Listen for messages from the content script
window.addEventListener('message', (event) => {
    if (event.source !== window.parent) return;

    const message = event.data;
    if (message.action === 'animate' && message.text) {
        const sanitizedText = message.text.trim().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g,"");
        
        if (sanitizedText.length > 0) {
            // Send the sanitized text to the backend for NLP processing.
            fetch('http://localhost:5000/process_text', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ text: sanitizedText }),
            })
            .then(response => response.json())
            .then(data => {
                if (data.results && data.results.length > 0) {
                    console.log("Received processed words:", data.results);
                    wordQueue.push(...data.results);
                    processQueue(); // Trigger the queue processor
                }
            })
            .catch(error => {
                console.error('Error processing text with backend:', error);
            });
        }
    }
});
