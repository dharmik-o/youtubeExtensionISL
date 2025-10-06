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

// Main animation loop
function playWords(wordArray) {
  let i = 0;
  const totalWords = wordArray.length;

  var int = setInterval(function () {
    if (i >= totalWords) {
      clearInterval(int);
      console.log("Finished playing all words.");
      return;
    }

    // A simple check to see if the player is ready for the next animation.
    // This is a basic approach; a more robust solution would use player events if available.
    const currentGloss = document.querySelector(".txtGloss.av0").value;
    if (currentGloss === "[none]" || currentGloss === "") {
        playerAvailableToPlay = true;
    } else {
        // A simple way to check if the animation is "stuck" or finished.
        // If the gloss doesn't change, we assume it's ready.
        setTimeout(() => {
            const newGloss = document.querySelector(".txtGloss.av0").value;
            if (newGloss === currentGloss) {
                playerAvailableToPlay = true;
            }
        }, 500); // Wait 500ms to see if gloss changes
    }


    if (playerAvailableToPlay) {
      playerAvailableToPlay = false;
      const word = wordArray[i];
      console.log("CURRENTLY PLAYING", word);
      startPlayer(word + ".sigml");
      i++;
    }
  }, 1500); // Interval between checking if player is ready
}


// Listen for messages from the content script
window.addEventListener('message', (event) => {
    // Basic security check: ensure the message is from the same origin
    if (event.source !== window.parent) {
        return;
    }

    const message = event.data;
    if (message.action === 'animate' && message.text) {
        console.log("Received text to animate:", message.text);
        // Sanitize and split the text into words
        const words = message.text.trim().split(/\s+/);
        if (words.length > 0) {
            playWords(words);
        }
    }
});
