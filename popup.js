// This function runs when the popup is opened.
function initializePopup() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const toggleButton = document.getElementById('togglePlayer');
        const currentTab = tabs[0];

        // Check if the current tab is a YouTube page.
        if (currentTab.url && currentTab.url.startsWith("https://www.youtube.com/")) {
            toggleButton.disabled = false;
            toggleButton.textContent = 'Toggle Player';
        } else {
            // If not on YouTube, disable the button and inform the user.
            toggleButton.disabled = true;
            toggleButton.textContent = 'Only works on YouTube';
        }
    });
}

// This function is called when the button is clicked.
function handleToggleClick() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const tabId = tabs[0].id;
        if (tabId) {
            // Programmatically inject the content script to ensure it's loaded.
            chrome.scripting.executeScript({
                target: { tabId: tabId },
                files: ['content.js']
            }, () => {
                // After the script is injected, send the message.
                chrome.tabs.sendMessage(tabId, { action: 'toggle' });
            });
        }
    });
}

document.addEventListener('DOMContentLoaded', initializePopup);
document.getElementById('togglePlayer').addEventListener('click', handleToggleClick);
