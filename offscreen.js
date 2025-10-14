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

chrome.runtime.onMessage.addListener(async (request) => {
    if (request.target !== 'offscreen') {
        return;
    }

    if (request.action === 'startRecognition') {
        const media = await navigator.mediaDevices.getUserMedia({
            audio: {
                mandatory: {
                    chromeMediaSource: 'tab',
                    chromeMediaSourceId: request.streamId,
                },
            },
        });

        const output = new AudioContext();
        const source = output.createMediaStreamSource(media);
        source.connect(output.destination);

        recognition.lang = request.language || 'en-US';
        recognition.start();
    } else if (request.action === 'stopRecognition') {
        recognition.stop();
    }
});
