import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { findProjectRoot, getProjectInfo } from './find-project.js';

const PORT = process.env.PORT || 11567;
const DEFAULT_AGENT = process.env.REACT_GRAB_AGENT || 'opencode';

const AGENTS = {
  opencode: { cmd: 'opencode', args: ['-p'] },
  claude: { cmd: 'claude', args: ['-p'] },
  cursor: { cmd: 'cursor', args: ['--chat'] },
  aider: { cmd: 'aider', args: ['--message'] }
};

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => data += chunk);
    req.on('end', () => {
      try {
        resolve(JSON.parse(data));
      } catch (e) {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendSSE(res, event, data) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

function buildPrompt(body) {
  const { filePath, lineNumber, columnNumber, componentStack, prompt, context } = body;
  
  let fullPrompt = prompt || '';
  
  if (filePath) {
    const location = lineNumber ? `${filePath}:${lineNumber}${columnNumber ? `:${columnNumber}` : ''}` : filePath;
    fullPrompt = `File: ${location}\n\n${fullPrompt}`;
  }
  
  if (componentStack) {
    fullPrompt += `\n\nComponent Stack:\n${componentStack}`;
  }
  
  if (context) {
    fullPrompt += `\n\nContext:\n${context}`;
  }
  
  return fullPrompt;
}

async function handleEdit(req, res) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');
  
  try {
    const body = await parseBody(req);
    const { filePath, agent: requestedAgent } = body;
    
    if (!filePath) {
      sendSSE(res, 'error', { message: 'filePath is required' });
      res.end();
      return;
    }
    
    const projectResult = findProjectRoot(filePath);
    if (!projectResult) {
      sendSSE(res, 'error', { message: `Could not find project root for ${filePath}` });
      res.end();
      return;
    }
    
    const { projectRoot, packageJson } = projectResult;
    const projectInfo = getProjectInfo(packageJson);
    
    sendSSE(res, 'status', { 
      message: `Found project: ${projectInfo.name} (${projectInfo.framework})`,
      projectRoot,
      projectInfo
    });
    
    const agentName = requestedAgent || DEFAULT_AGENT;
    const agentConfig = AGENTS[agentName];
    
    if (!agentConfig) {
      sendSSE(res, 'error', { message: `Unknown agent: ${agentName}. Available: ${Object.keys(AGENTS).join(', ')}` });
      res.end();
      return;
    }
    
    const prompt = buildPrompt(body);
    
    sendSSE(res, 'status', { message: `Spawning ${agentName}...` });
    
    const child = spawn(agentConfig.cmd, [...agentConfig.args, prompt], {
      cwd: projectRoot,
      shell: true,
      env: { ...process.env, FORCE_COLOR: '0' }
    });
    
    let outputBuffer = '';
    
    child.stdout.on('data', (data) => {
      const text = data.toString();
      outputBuffer += text;
      sendSSE(res, 'output', { text });
    });
    
    child.stderr.on('data', (data) => {
      const text = data.toString();
      outputBuffer += text;
      sendSSE(res, 'output', { text, isError: true });
    });
    
    child.on('close', (code) => {
      sendSSE(res, 'complete', { 
        code,
        success: code === 0,
        message: code === 0 ? 'Edit complete' : `Agent exited with code ${code}`
      });
      res.end();
    });
    
    child.on('error', (err) => {
      sendSSE(res, 'error', { message: `Failed to spawn ${agentName}: ${err.message}` });
      res.end();
    });
    
    req.on('close', () => {
      if (!child.killed) {
        child.kill('SIGTERM');
      }
    });
    
  } catch (err) {
    sendSSE(res, 'error', { message: err.message });
    res.end();
  }
}

function handleCORS(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.writeHead(204);
  res.end();
}

function handleHealth(req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.writeHead(200);
  res.end(JSON.stringify({
    status: 'ok',
    version: '1.0.0',
    defaultAgent: DEFAULT_AGENT,
    availableAgents: Object.keys(AGENTS),
    port: PORT
  }));
}

const server = createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  
  if (req.method === 'OPTIONS') {
    return handleCORS(req, res);
  }
  
  if (url.pathname === '/health' && req.method === 'GET') {
    return handleHealth(req, res);
  }
  
  if (url.pathname === '/edit' && req.method === 'POST') {
    return handleEdit(req, res);
  }
  
  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, () => {
  console.log(`React Grab Global Server`);
  console.log(`========================`);
  console.log(`Listening on http://localhost:${PORT}`);
  console.log(`Default agent: ${DEFAULT_AGENT}`);
  console.log(`Available agents: ${Object.keys(AGENTS).join(', ')}`);
  console.log(`\nEndpoints:`);
  console.log(`  POST /edit - Receive edit requests from browser`);
  console.log(`  GET /health - Health check`);
});
