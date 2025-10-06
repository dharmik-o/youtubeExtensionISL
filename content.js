// Use a guard clause to prevent the script from being injected and run multiple times.
if (typeof window.isIslPlayerInjected === 'undefined') {
  window.isIslPlayerInjected = true;

  let playerFrame = null;
  let isPlayerVisible = false;

  function togglePlayer() {
    if (!playerFrame) {
      playerFrame = document.createElement('iframe');
      playerFrame.src = chrome.runtime.getURL('player.html');
      playerFrame.style.position = 'fixed';
      playerFrame.style.bottom = '10px';
      playerFrame.style.right = '10px';
      playerFrame.style.width = '400px';
      playerFrame.style.height = '500px';
      playerFrame.style.border = '1px solid #ccc';
      playerFrame.style.zIndex = '9999';
      document.body.appendChild(playerFrame);
      isPlayerVisible = true;
    } else {
      playerFrame.style.display = isPlayerVisible ? 'none' : 'block';
      isPlayerVisible = !isPlayerVisible;
    }
  }

  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'toggle') {
      togglePlayer();
      // Once the player is visible, start observing for captions
      if (isPlayerVisible) {
        startCaptionObserver();
      }
    }
  });

  function startCaptionObserver() {
    const targetNode = document.querySelector('ytd-player');
    if (!targetNode) {
      console.log("YouTube player not found. Retrying...");
      setTimeout(startCaptionObserver, 2000);
      return;
    }

    const config = { childList: true, subtree: true };

    const callback = function(mutationsList, observer) {
      for(const mutation of mutationsList) {
        if (mutation.type === 'childList') {
          mutation.addedNodes.forEach(node => {
            // YouTube uses a specific class for caption segments. This may change.
            if (node.className === 'ytp-caption-segment') {
              const captionText = node.textContent;
              console.log('Caption found:', captionText);
              if (playerFrame && isPlayerVisible) {
                playerFrame.contentWindow.postMessage({
                  action: 'animate',
                  text: captionText
                }, '*');
              }
            }
          });
        }
      }
    };

    const observer = new MutationObserver(callback);
    observer.observe(targetNode, config);
    console.log("Caption observer started.");
  }
}
