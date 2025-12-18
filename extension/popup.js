const SERVER_URL = 'http://localhost:11567';

async function checkServer() {
  const dot = document.getElementById('serverDot');
  const status = document.getElementById('serverStatus');
  
  try {
    const response = await fetch(`${SERVER_URL}/health`);
    if (response.ok) {
      const data = await response.json();
      dot.classList.add('active');
      status.textContent = `Connected (${data.defaultAgent})`;
    } else {
      throw new Error('Server error');
    }
  } catch {
    dot.classList.remove('active');
    status.textContent = 'Server not running';
  }
}

checkServer();
