// The CRO agent conversation. It lives outside React so that a slow reply keeps arriving while
// you look at other pages. Kept in this browser tab only.
import api from './api';

const KEY = 'cro-chat';
const HISTORY_SENT = 10;
const listeners = new Set();
let controller = null;
let nextId = Date.now();

function load() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY)) ?? [];
    // A reload ends any reply that was still arriving.
    return saved.map((m) => (m.pending ? { ...m, pending: false, error: 'Stopped when the page reloaded.' } : m));
  } catch {
    return [];
  }
}

let state = { messages: load(), busy: false };

function set(next) {
  state = next;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(state.messages.slice(-60)));
  } catch {
    // Without storage the chat lasts until the page is reloaded.
  }
  listeners.forEach((listener) => listener());
}

const patch = (id, change) =>
  set({ ...state, messages: state.messages.map((m) => (m.id === id ? { ...m, ...change(m) } : m)) });

function apply(id, event) {
  if (event.type === 'text') patch(id, (m) => ({ text: m.text + event.delta, thinking: false }));
  else if (event.type === 'thinking') patch(id, () => ({ thinking: true }));
  else if (event.type === 'tool') {
    patch(id, (m) => ({ tools: [...m.tools, { name: event.name, summary: event.summary, ok: event.ok }] }));
  } else if (event.type === 'error') patch(id, () => ({ error: event.message }));
}

// axios can't read a reply as it arrives in the browser, so this uses fetch.
async function stream(body, signal, onEvent) {
  let response;
  try {
    response = await fetch(`${api.defaults.baseURL}/sales/agent/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    });
  } catch (e) {
    if (signal.aborted) throw e;
    throw new Error("Can't reach the backend. Check that it is running on port 8000.", { cause: e });
  }
  if (!response.ok) {
    const detail = await response.json().then((d) => d.detail, () => null);
    throw new Error(typeof detail === 'string' ? detail : `The backend answered ${response.status}.`);
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let finished = false;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split('\n\n');
    buffer = parts.pop();
    for (const part of parts) {
      if (!part.startsWith('data: ')) continue;
      const event = JSON.parse(part.slice(6));
      finished = finished || event.type === 'done';
      onEvent(event);
    }
  }
  if (!finished) throw new Error('The connection closed before the reply was finished.');
}

export const chatStore = {
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot: () => state,

  send(text) {
    const message = text.trim();
    if (!message || state.busy) return;
    const history = state.messages
      .filter((m) => m.text)
      .slice(-HISTORY_SENT)
      .map((m) => ({ role: m.role, content: m.text.slice(0, 12000) }));
    const question = { id: (nextId += 1), role: 'user', text: message };
    const reply = { id: (nextId += 1), role: 'assistant', text: '', tools: [], pending: true, startedAt: Date.now() };
    set({ messages: [...state.messages, question, reply], busy: true });
    controller = new AbortController();
    const { signal } = controller;
    stream({ message, history }, signal, (event) => apply(reply.id, event))
      .catch((e) => patch(reply.id, () => ({ error: signal.aborted ? 'Stopped.' : e.message })))
      .finally(() => {
        patch(reply.id, () => ({ pending: false, thinking: false }));
        set({ ...state, busy: false });
      });
  },

  stop() {
    controller?.abort();
  },

  reset() {
    controller?.abort();
    set({ ...state, messages: [] });
  },
};
