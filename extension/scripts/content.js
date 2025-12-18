(() => {
  if (window.__REACT_GRAB_GLOBAL_INJECTED__) return;
  window.__REACT_GRAB_GLOBAL_INJECTED__ = true;

  const SERVER_URL = 'http://localhost:11567';

  function injectScript(src, onLoad) {
    const script = document.createElement('script');
    script.src = src;
    script.onload = onLoad;
    script.onerror = () => console.error('[React Grab Global] Failed to load:', src);
    (document.head || document.documentElement).appendChild(script);
  }

  function injectInlineScript(code) {
    const script = document.createElement('script');
    script.textContent = code;
    (document.head || document.documentElement).appendChild(script);
  }

  function waitForReactGrab(callback, maxAttempts = 50) {
    let attempts = 0;
    const check = () => {
      attempts++;
      if (window.ReactGrab) {
        callback();
      } else if (attempts < maxAttempts) {
        setTimeout(check, 100);
      } else {
        console.warn('[React Grab Global] ReactGrab not available after timeout');
      }
    };
    check();
  }

  const visualEditClient = `
    window.__visualEditClient = {
      serverUrl: '${SERVER_URL}',
      
      async sendEdit(data) {
        const overlay = this.createOverlay();
        
        try {
          const response = await fetch(this.serverUrl + '/edit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
          });
          
          if (!response.ok) throw new Error('Server error: ' + response.status);
          
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\\n');
            buffer = lines.pop() || '';
            
            for (const line of lines) {
              if (line.startsWith('data: ')) {
                try {
                  const eventData = JSON.parse(line.slice(6));
                  this.handleEvent(eventData, overlay);
                } catch (e) {}
              }
            }
          }
        } catch (err) {
          this.updateOverlay(overlay, 'error', err.message);
          setTimeout(() => overlay.remove(), 3000);
        }
      },
      
      handleEvent(data, overlay) {
        if (data.message) {
          this.updateOverlay(overlay, 'status', data.message);
        }
        if (data.text) {
          console.log('[Visual Edit]', data.text);
        }
        if (data.success !== undefined) {
          this.updateOverlay(overlay, data.success ? 'success' : 'error', data.message || (data.success ? 'Done!' : 'Failed'));
          setTimeout(() => overlay.remove(), 2000);
        }
      },
      
      createOverlay() {
        const existing = document.getElementById('react-grab-overlay');
        if (existing) existing.remove();
        
        const overlay = document.createElement('div');
        overlay.id = 'react-grab-overlay';
        overlay.style.cssText = 'position:fixed;bottom:20px;right:20px;background:#1a1a2e;color:#fff;padding:16px 24px;border-radius:12px;font-family:system-ui;font-size:14px;z-index:999999;box-shadow:0 4px 20px rgba(0,0,0,0.3);max-width:400px;';
        overlay.innerHTML = '<div style="display:flex;align-items:center;gap:8px;"><span class="spinner" style="width:16px;height:16px;border:2px solid #fff;border-top-color:transparent;border-radius:50%;animation:spin 1s linear infinite;"></span><span>Connecting...</span></div>';
        
        const style = document.createElement('style');
        style.textContent = '@keyframes spin{to{transform:rotate(360deg)}}';
        overlay.appendChild(style);
        
        document.body.appendChild(overlay);
        return overlay;
      },
      
      updateOverlay(overlay, type, message) {
        const colors = { status: '#4a9eff', success: '#4ade80', error: '#f87171' };
        const icons = { status: '⚡', success: '✓', error: '✗' };
        overlay.innerHTML = '<div style="display:flex;align-items:center;gap:8px;"><span style="color:' + (colors[type] || '#fff') + '">' + (icons[type] || '') + '</span><span>' + message + '</span></div>';
      }
    };
  `;

  const setupReactGrab = `
    window.__setupReactGrab = function() {
      if (!window.ReactGrab) return;
      
      const originalGrab = window.ReactGrab.grab;
      window.ReactGrab.grab = function(options = {}) {
        return originalGrab({
          ...options,
          onGrab: (info) => {
            if (options.onGrab) options.onGrab(info);
            
            const prompt = window.prompt('What would you like to do with this component?');
            if (!prompt) return;
            
            window.__visualEditClient.sendEdit({
              filePath: info.source?.fileName,
              lineNumber: info.source?.lineNumber,
              columnNumber: info.source?.columnNumber,
              componentStack: info.componentStack?.map(c => c.name).join(' > '),
              displayName: info.displayName,
              prompt: prompt,
              agent: 'opencode'
            });
          }
        });
      };
      
      // Auto-start grab mode
      window.ReactGrab.grab();
      console.log('[React Grab Global] Active! Press Cmd+C or click to select components.');
    };
  `;

  injectInlineScript(visualEditClient);
  injectInlineScript(setupReactGrab);

  injectScript('https://unpkg.com/react-grab/dist/index.global.js', () => {
    waitForReactGrab(() => {
      injectInlineScript('window.__setupReactGrab();');
    });
  });
})();
