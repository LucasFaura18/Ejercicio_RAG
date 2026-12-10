const statusPill = document.getElementById('status-pill');
const statusUrl = document.getElementById('status-url');
const statusKnowledge = document.getElementById('status-knowledge');
const modelSelect = document.getElementById('model-select');
const systemPromptInput = document.getElementById('system-prompt');
const chatMessages = document.getElementById('chat-messages');
const chatForm = document.getElementById('chat-form');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');

let conversation = [];

function appendMessage(role, text, sources = []) {
  const welcome = chatMessages.querySelector('.welcome-card');
  if (welcome) welcome.remove();

  const div = document.createElement('div');
  div.className = `message ${role}`;

  const body = document.createElement('div');
  body.className = 'message-body';
  body.textContent = text;
  div.appendChild(body);

  appendSources(div, sources);

  chatMessages.appendChild(div);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  return div;
}

function appendSources(container, sources) {
  if (!Array.isArray(sources) || sources.length === 0) return;

  const names = [];
  for (const src of sources) {
    const label =
      src?.source?.name ||
      src?.metadata?.[0]?.source ||
      src?.metadata?.source ||
      src?.name ||
      (typeof src === 'string' ? src : '');
    if (label && !names.includes(label)) {
      names.push(label);
    }
  }
  if (names.length === 0) return;

  const sourcesEl = document.createElement('div');
  sourcesEl.className = 'message-sources';
  sourcesEl.textContent = `Fuentes RAG: ${names.join(', ')}`;
  container.appendChild(sourcesEl);
}

async function loadStatus() {
  statusPill.className = 'status-pill loading';
  statusPill.textContent = 'Comprobando...';

  try {
    const res = await fetch('/api/status');
    const data = await res.json();

    statusUrl.textContent = data.baseUrl || '-';
    statusKnowledge.textContent = data.knowledgeConfigured
      ? data.knowledgeId
      : 'No configurada (opcional)';

    modelSelect.innerHTML = '';
    const models = data.models || [];
    if (data.defaultModel && !models.includes(data.defaultModel)) {
      models.unshift(data.defaultModel);
    }

    if (models.length === 0) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = 'Sin modelos disponibles';
      modelSelect.appendChild(opt);
    } else {
      for (const m of models) {
        const opt = document.createElement('option');
        opt.value = m;
        opt.textContent = m;
        if (m === data.defaultModel) opt.selected = true;
        modelSelect.appendChild(opt);
      }
    }

    if (!data.apiKeyConfigured) {
      statusPill.className = 'status-pill warn';
      statusPill.textContent = 'Falta API Key en .env';
    } else if (data.openWebUIReachable) {
      statusPill.className = 'status-pill ok';
      statusPill.textContent = 'Conectado a Open WebUI';
    } else {
      statusPill.className = 'status-pill err';
      statusPill.textContent = data.error || 'Sin conexión';
    }
  } catch {
    statusPill.className = 'status-pill err';
    statusPill.textContent = 'Error al consultar el servidor';
  }
}

async function sendPrompt(promptText) {
  const text = promptText.trim();
  if (!text) return;

  appendMessage('user', text);
  conversation.push({ role: 'user', content: text });

  userInput.value = '';
  sendBtn.disabled = true;
  const thinkingEl = appendMessage('assistant', 'Consultando Open WebUI...');

  const messages = [];
  const sys = systemPromptInput.value.trim();
  if (sys) messages.push({ role: 'system', content: sys });
  messages.push(...conversation);

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: modelSelect.value,
        messages
      })
    });
    const data = await res.json();

    if (!res.ok) {
      thinkingEl.className = 'message error';
      thinkingEl.querySelector('.message-body').textContent = data.error || 'Error al obtener respuesta.';
      conversation.pop();
      return;
    }

    const reply = data.reply || '(Respuesta vacía)';
    thinkingEl.querySelector('.message-body').textContent = reply;
    appendSources(thinkingEl, data.sources);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    conversation.push({ role: 'assistant', content: reply });
  } catch (err) {
    thinkingEl.className = 'message error';
    thinkingEl.querySelector('.message-body').textContent = `Error de red: ${err.message}`;
    conversation.pop();
  } finally {
    sendBtn.disabled = false;
    userInput.focus();
  }
}

chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  sendPrompt(userInput.value);
});

userInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendPrompt(userInput.value);
  }
});

document.querySelectorAll('.chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    sendPrompt(chip.dataset.prompt || '');
  });
});

document.getElementById('refresh-status').addEventListener('click', loadStatus);

document.getElementById('clear-chat').addEventListener('click', () => {
  conversation = [];
  chatMessages.innerHTML = '';
  appendMessage('assistant', 'Conversación reiniciada. Escribe tu nueva consulta.');
});

loadStatus();
