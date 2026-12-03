const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = Number(process.env.PORT) || 3001;
const BASE_URL = (process.env.OPENWEBUI_BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');
const API_KEY = process.env.OPENWEBUI_API_KEY || '';
const DEFAULT_MODEL = process.env.OPENWEBUI_MODEL || '';
const KNOWLEDGE_ID = process.env.OPENWEBUI_KNOWLEDGE_ID || '';

const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png'
};

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        reject(new Error('El cuerpo de la petición excede el límite de 1 MB'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('JSON inválido'));
      }
    });
    req.on('error', reject);
  });
}

function isConfigured(value, placeholderPrefix) {
  return Boolean(value && !value.startsWith(placeholderPrefix));
}

async function handleStatus(res) {
  const configured = isConfigured(API_KEY, 'sk-tu-api-key');
  const modelConfigured = isConfigured(DEFAULT_MODEL, 'nombre-de-tu-modelo');
  const knowledgeConfigured = isConfigured(KNOWLEDGE_ID, 'id-de-tu-coleccion');

  let openWebUIReachable = false;
  let models = [];
  let error = null;

  if (configured) {
    try {
      const response = await fetch(`${BASE_URL}/api/models`, {
        headers: { Authorization: `Bearer ${API_KEY}` }
      });
      if (response.ok) {
        openWebUIReachable = true;
        const payload = await response.json();
        const list = Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : [];
        models = list.map((m) => m.id || m.name).filter(Boolean);
      } else {
        error = `Open WebUI respondió con estado ${response.status}`;
      }
    } catch (err) {
      error = `No se pudo conectar con ${BASE_URL}: ${err.message}`;
    }
  }

  sendJson(res, 200, {
    baseUrl: BASE_URL,
    apiKeyConfigured: configured,
    modelConfigured,
    defaultModel: modelConfigured ? DEFAULT_MODEL : '',
    knowledgeConfigured,
    knowledgeId: knowledgeConfigured ? KNOWLEDGE_ID : '',
    openWebUIReachable,
    models,
    error
  });
}

async function handleChat(req, res) {
  if (!isConfigured(API_KEY, 'sk-tu-api-key')) {
    return sendJson(res, 400, {
      error: 'Falta configurar OPENWEBUI_API_KEY en el archivo .env'
    });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    return sendJson(res, 400, { error: err.message });
  }

  const messages = Array.isArray(body.messages) ? body.messages : [];
  if (messages.length === 0) {
    return sendJson(res, 400, { error: 'Debes enviar al menos un mensaje' });
  }

  const model = body.model || DEFAULT_MODEL;
  if (!isConfigured(model, 'nombre-de-tu-modelo')) {
    return sendJson(res, 400, {
      error: 'Falta configurar OPENWEBUI_MODEL en el archivo .env o seleccionar un modelo'
    });
  }

  const payload = {
    model,
    messages,
    stream: false
  };

  if (isConfigured(KNOWLEDGE_ID, 'id-de-tu-coleccion')) {
    payload.files = [{ type: 'collection', id: KNOWLEDGE_ID }];
  }

  try {
    const response = await fetch(`${BASE_URL}/api/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return sendJson(res, response.status, {
        error: data?.detail || data?.error?.message || `Error ${response.status} de Open WebUI`
      });
    }

    const reply = data?.choices?.[0]?.message?.content || '';
    const sources = data?.sources || data?.citations || [];

    return sendJson(res, 200, {
      reply,
      model: data?.model || model,
      sources
    });
  } catch (err) {
    return sendJson(res, 502, {
      error: `Error al comunicar con Open WebUI (${BASE_URL}): ${err.message}`
    });
  }
}

function serveStatic(req, res) {
  const urlPath = (req.url || '/').split('?')[0];
  const safePath = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const fullPath = path.join(PUBLIC_DIR, safePath);

  if (!fullPath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Acceso denegado');
  }

  fs.readFile(fullPath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Archivo no encontrado');
    }
    const ext = path.extname(fullPath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(content);
  });
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (req.method === 'GET' && urlPath === '/api/status') {
    return handleStatus(res);
  }
  if (req.method === 'POST' && urlPath === '/api/chat') {
    return handleChat(req, res);
  }
  if (req.method === 'GET') {
    return serveStatic(req, res);
  }

  sendJson(res, 405, { error: 'Método no permitido' });
});

server.listen(PORT, () => {
  console.log(`Servidor piloto RAG iniciado en http://localhost:${PORT}`);
  console.log(`Conectando con Open WebUI en: ${BASE_URL}`);
});
