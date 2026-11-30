// The CRO agent conversation on screen. It lives outside React so that a slow reply keeps arriving
// while you look at other pages. Conversations are saved by the backend; this browser only
// remembers which one was open.
import api from './api';

const KEY = 'cro-chat-open';
const listeners = new Set();
let controller = null;
let nextId = -1; // messages not yet read back from the backend
let loading = null; // the conversation being fetched, if any

function remember(id) {
  try {
    if (id) localStorage.setItem(KEY, String(id));
    else localStorage.removeItem(KEY);
  } catch {
    // Without storage the next visit starts on a new chat.
  }
}

function remembered() {
  try {
    return Number(localStorage.getItem(KEY)) || null;
  } catch {
    return null;
  }
}

let state = { conversationId: null, messages: [], chats: [], busy: false, error: '' };

function set(change) {
  state = { ...state, ...change };
  listeners.forEach((listener) => listener());
}

const patch = (id, change) =>
  set({ messages: state.messages.map((m) => (m.id === id ? { ...m, ...change(m) } : m)) });

const unreachable = "Can't reach the backend. Check that it is running on port 8000.";

const fromServer = (m) => ({ id: m.id, role: m.role, text: m.content, tools: m.tools, error: m.error });

function refreshList() {
  return api.get('/sales/agent/chats').then(
    (chats) => set({ chats }),
    () => {}, // the open conversation reports an unreachable backend
  );
}

function fetchConversation(id) {
  loading = api
    .get(`/sales/agent/chats/${id}`)
    .then(
      (conversation) => {
        remember(conversation.id);
        set({ conversationId: conversation.id, messages: conversation.messages.map(fromServer), error: '' });
      },
      (e) => {
        if (e.status === 404) {
          remember(null);
          set({ conversationId: null, messages: [], error: '' });
        } else {
          set({ error: e.status ? String(e.message) : unreachable });
        }
      },
    )
    .finally(() => {
      loading = null;
    });
  return loading;
}

function apply(id, event) {
  if (event.type === 'conversation') {
    remember(event.id);
    set({ conversationId: event.id });
  } else if (event.type === 'text') patch(id, (m) => ({ text: m.text + event.delta, thinking: false }));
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
    throw new Error(unreachable, { cause: e });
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

  // Called when the chat page opens: show the last conversation and the list of earlier ones.
  start() {
    refreshList();
    const id = state.conversationId ?? remembered();
    // A reply still arriving is already on screen and newer than the saved copy.
    if (id && !state.busy && !loading) fetchConversation(id);
  },

  open(id) {
    if (state.busy) return;
    if (!id) {
      this.newChat();
      return;
    }
    fetchConversation(id);
  },

  async send(text) {
    const message = text.trim();
    if (!message || state.busy) return;
    set({ busy: true, error: '' });
    // A question sent while the page is still opening belongs after the saved messages.
    if (loading) await loading;
    else if (!state.conversationId && remembered()) await fetchConversation(remembered());
    const question = { id: (nextId -= 1), role: 'user', text: message };
    const reply = { id: (nextId -= 1), role: 'assistant', text: '', tools: [], pending: true, startedAt: Date.now() };
    set({ messages: [...state.messages, question, reply] });
    controller = new AbortController();
    const { signal } = controller;
    stream({ message, conversation_id: state.conversationId }, signal, (event) => apply(reply.id, event))
      .catch((e) => patch(reply.id, () => ({ error: signal.aborted ? 'Stopped.' : e.message })))
      .finally(() => {
        patch(reply.id, () => ({ pending: false, thinking: false }));
        set({ busy: false });
        refreshList();
      });
  },

  stop() {
    controller?.abort();
  },

  newChat() {
    if (state.busy) return;
    remember(null);
    set({ conversationId: null, messages: [], error: '' });
  },

  remove(id) {
    return api.delete(`/sales/agent/chats/${id}`).then(() => {
      if (state.conversationId === id) {
        remember(null);
        set({ conversationId: null, messages: [] });
      }
      return refreshList();
    });
  },
};
