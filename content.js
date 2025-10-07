// Prevent script from running multiple times
if (typeof window.isIslPlayerInjected === 'undefined') {
  window.isIslPlayerInjected = true;

  let playerFrame = null;
  let isPlayerVisible = false;
  let observer = null;
  const extensionOrigin = chrome.runtime.getURL('').slice(0, -1);

  // --- Player toggle ---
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

    if (isPlayerVisible) {
      startCaptionObserver();
    } else if (observer) {
      observer.disconnect();
    }
  }

  // --- Listen for toggle message from background ---
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'toggle') {
      togglePlayer();
    }
  });

  // --- Observe captions in YouTube player ---
  function startCaptionObserver() {
    // Clear any previous observer
    if (observer) observer.disconnect();

    const targetNode = document.querySelector('.ytp-caption-window-container');
    if (!targetNode) {
      console.log("Caption container not found. Retrying...");
      setTimeout(startCaptionObserver, 2000);
      return;
    }

    console.log("Caption observer started.");

    const config = { childList: true, subtree: true };

    const callback = (mutationsList) => {
      for (const mutation of mutationsList) {
        if (mutation.type === 'childList') {
          mutation.addedNodes.forEach(node => {
            if (node.nodeType === Node.ELEMENT_NODE && node.textContent.trim() !== "") {
              const captionText = node.textContent.trim();
              console.log('Caption found:', captionText);
              if (playerFrame && isPlayerVisible) {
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

    // Handle captions already visible when observer starts
    const existingCaptions = document.querySelectorAll('.ytp-caption-segment');
    existingCaptions.forEach(seg => {
      const captionText = seg.textContent.trim();
      if (captionText !== "") {
        console.log('Existing caption:', captionText);
        if (playerFrame && isPlayerVisible) {
          playerFrame.contentWindow.postMessage(
            { action: 'animate', text: captionText },
            playerFrame.src
          );
        }
      }
    });
  }

  // --- Reattach observer when the user switches videos ---
  const reattachInterval = setInterval(() => {
    const currentVideoId = new URLSearchParams(window.location.search).get('v');
    if (currentVideoId !== window.lastVideoId) {
      window.lastVideoId = currentVideoId;
      if (isPlayerVisible) {
        console.log("Video changed. Restarting caption observer...");
        startCaptionObserver();
      }
    }
  }, 3000);
}
