const SERVER_URL = 'http://localhost:11567';

async function checkServerHealth() {
  try {
    const response = await fetch(`${SERVER_URL}/health`);
    return response.ok;
  } catch {
    return false;
  }
}

chrome.runtime.onInstalled.addListener(() => {
  console.log('React Grab Global extension installed');
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'CHECK_SERVER') {
    checkServerHealth().then(sendResponse);
    return true;
  }
});
