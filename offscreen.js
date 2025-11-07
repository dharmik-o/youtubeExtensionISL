const recognition = new webkitSpeechRecognition();
recognition.continuous = true;
recognition.interimResults = true;

recognition.onresult = (event) => {
  let interimTranscript = '';
  let finalTranscript = '';
  for (let i = event.resultIndex; i < event.results.length; ++i) {
    if (event.results[i].isFinal) {
      finalTranscript += event.results[i][0].transcript;
    } else {
      interimTranscript += event.results[i][0].transcript;
    }
  }
  if (finalTranscript) {
    chrome.runtime.sendMessage({
      action: 'transcribedText',
      text: finalTranscript
    });
  }
};

chrome.runtime.onMessage.addListener((request) => {
    if (request.target !== 'offscreen') {
        return false; // Not for this listener
    }

    if (request.action === 'startRecognition') {
        navigator.mediaDevices.getUserMedia({
            audio: {
                mandatory: {
                    chromeMediaSource: 'tab',
                    chromeMediaSourceId: request.streamId,
                },
            },
        }).then(media => {
            const output = new AudioContext();
            const source = output.createMediaStreamSource(media);
            source.connect(output.destination);

            recognition.lang = request.language || 'en-US';
            recognition.start();
        }).catch(err => {
            console.error("Error starting recognition:", err);
        });
    } else if (request.action === 'stopRecognition') {
        recognition.stop();
    }

    // Return false to indicate that we are not sending an asynchronous response.
    return false;
});
