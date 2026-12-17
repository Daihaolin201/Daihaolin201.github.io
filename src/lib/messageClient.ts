import { solveParallel } from '../worker/pow';
import { clearOnInput, markField } from './formErrors';
import { enforceReadOnlyDom, isReadOnlyMode } from './readOnlyClient';

// Only the real site (or a local HTTP test server) has the API; HTTPS mirrors such as GitHub Pages redirect to the canonical host.
if (location.protocol === 'https:' && location.hostname !== 'donglinli.com') {
  location.replace('https://donglinli.com' + location.pathname + location.search);
}

interface Copy {
  sending: string;
  sent: string;
  sentPublic: string;
  errors: Record<string, string>;
  anonymous: string;
  reply: string;
  wallEmpty: string;
  wallError: string;
  wallCountTpl: string;
  modAuthErr: string;
  modLoaded: string;
  modApprove: string;
  modHide: string;
  modArchive: string;
  modSpam: string;
  modDelete: string;
  modSaveReply: string;
  modReplyPlaceholder: string;
  modUndo: string;
  modRestored: string;
  modUndoErr: string;
  modDone: Record<string, string>;
  modEmpty: string;
}

interface Wall {
  id: number;
  createdAt: number;
  name: string;
  body: string;
  reply: string | null;
  repliedAt: number | null;
}

interface AdminMessage {
  id: number;
  createdAt: number;
  name: string;
  contact: string;
  body: string;
  lang: string;
  wantPublic: boolean;
  status: string;
  starred: boolean;
  approved: boolean;
  reply: string;
  repliedAt: number | null;
}

const root = document.querySelector<HTMLElement>('[data-message-board]');
if (root) setup(root);

function setup(root: HTMLElement) {
  const readOnly = isReadOnlyMode();
  const lang = root.dataset.lang === 'zh' ? 'zh' : 'en';
  const copy: Copy = JSON.parse(root.dataset.copy!);
  const form = root.querySelector<HTMLFormElement>('.msg-form')!;
  const status = form.querySelector<HTMLElement>('.status')!;
  const submit = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
  const counter = form.querySelector<HTMLElement>('[data-count]')!;
  const area = form.elements.namedItem('message') as HTMLTextAreaElement;
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
  const show = (text: string, kind?: 'ok' | 'error') => {
    status.textContent = text;
    if (kind) status.dataset.kind = kind;
    else delete status.dataset.kind;
  };
  const fieldError = (name: string, text: string) => markField(form, name, text);

  const list = root.querySelector<HTMLElement>('[data-wall]')!;
  const wallCount = root.querySelector<HTMLElement>('[data-wall-count]');
  const wallFilterBtns = [...root.querySelectorAll<HTMLButtonElement>('[data-wall-filter]')];
  let wallItems: Wall[] = [];
  let wallFilter: 'all' | 'replied' = 'all';

  const formatDate = (t: number) =>
    new Date(t).toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    });

  function showWallNote(text: string) {
    const li = document.createElement('li');
    li.className = 'wall-note';
    li.textContent = text;
    list.replaceChildren(li);
  }

  function renderWall() {
    const visible = wallFilter === 'replied' ? wallItems.filter(m => Boolean(m.reply?.trim())) : wallItems;
    if (wallCount) {
      wallCount.textContent = copy.wallCountTpl.replace('{n}', String(visible.length));
    }
    if (!visible.length) {
      showWallNote(copy.wallEmpty);
      return;
    }
    list.replaceChildren(
      ...visible.map(m => {
        const li = document.createElement('li');
        const who = document.createElement('div');
        who.className = 'who';
        const name = document.createElement('strong');
        name.textContent = m.name || copy.anonymous;
        const when = document.createElement('time');
        when.textContent = formatDate(m.createdAt);
        when.dateTime = new Date(m.createdAt).toISOString();
        who.append(name, when);
        const text = document.createElement('p');
        text.className = 'text';
        text.textContent = m.body;
        li.append(who, text);
        if (m.reply) {
          const reply = document.createElement('p');
          reply.className = 'reply';
          const label = document.createElement('b');
          label.textContent = copy.reply;
          reply.append(label, document.createTextNode(m.reply));
          li.append(reply);
        }
        return li;
      }),
    );
  }

  function loadWall(fresh = false) {
    const params = new URLSearchParams();
    if (lang === 'en') params.set('lang', 'en');
    if (readOnly) params.set('mode', 'ro');
    const qs = params.toString();
    const wallUrl = qs ? `/api/wall?${qs}` : '/api/wall';
    return fetch(wallUrl, fresh ? { cache: 'no-store' } : undefined)
      .then(r => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .then((data: { messages: Wall[] }) => {
        wallItems = Array.isArray(data.messages) ? data.messages : [];
        renderWall();
      })
      .catch(() => showWallNote(copy.wallError));
  }

  wallFilterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      wallFilter = btn.dataset.wallFilter === 'replied' ? 'replied' : 'all';
      wallFilterBtns.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      renderWall();
    });
  });

  void loadWall();

  if (readOnly) {
    enforceReadOnlyDom(document);
    return;
  }

  // ---- Public submission flow (PoW + validation + honeypot) ----
  let pending: Promise<{ challenge: string; bits: number; at: number }> | null = null;
  const challenge = () =>
    (pending ??= fetch('/api/message/challenge')
      .then(r => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .then(c => ({ ...c, at: Date.now() })));

  form.addEventListener(
    'focusin',
    () => {
      challenge().catch(() => {
        pending = null;
      });
    },
    { once: true },
  );
  area.addEventListener('input', () => {
    counter.textContent = String([...area.value].length);
  });
  clearOnInput(form);

  async function send(): Promise<Response> {
    const c = await challenge();
    const nonce = await solveParallel(c.challenge, c.bits);
    const early = 1700 - (Date.now() - c.at);
    if (early > 0) await new Promise(r => setTimeout(r, early));
    return fetch('/api/message', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: field('name').value,
        contact: field('contact').value,
        message: area.value,
        public: field('public').checked,
        website: field('website').value,
        lang,
        pow: { challenge: c.challenge, nonce },
      }),
    });
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    show('');
    const contactVal = field('contact').value.trim();
    if (contactVal && /[<>]/.test(contactVal)) {
      fieldError('contact', copy.errors['bad-contact']);
      return;
    }
    const bodyChars = [...area.value.trim()].length;
    if (bodyChars < 2) {
      fieldError('message', copy.errors.empty);
      return;
    }
    if (bodyChars > 2000) {
      fieldError('message', copy.errors['too-long']);
      return;
    }

    submit.disabled = true;
    show(copy.sending);
    try {
      let response = await send();
      let body: { error?: string; reason?: string } = await response.json().catch(() => ({}));
      if (response.status === 400 && body.error === 'challenge') {
        pending = null;
        response = await send();
        body = await response.json().catch(() => ({}));
      }
      pending = null;
      if (response.ok) {
        const wasPublic = field('public').checked;
        form.reset();
        counter.textContent = '0';
        show(wasPublic ? copy.sentPublic : copy.sent, 'ok');
        challenge().catch(() => {
          pending = null;
        });
      } else {
        const text = copy.errors[body.error ?? ''] ?? copy.errors.generic;
        const owner = (
          { empty: 'message', 'too-long': 'message', 'bad-contact': 'contact' } as Record<string, string>
        )[body.error ?? ''];
        if (owner) {
          show('');
          fieldError(owner, text);
        } else {
          show(text, 'error');
        }
      }
    } catch {
      pending = null;
      show(copy.errors.network, 'error');
    } finally {
      submit.disabled = false;
    }
  });

  // ---- Owner Moderation Panel + 5-second Real-Persistence Undo Toast ----
  const modTrigger = root.querySelector<HTMLButtonElement>('[data-moderation-trigger]');
  const modPanel = root.querySelector<HTMLElement>('[data-moderation-panel]');
  const modAuthForm = root.querySelector<HTMLFormElement>('[data-mod-auth-form]');
  const modStatus = root.querySelector<HTMLElement>('[data-mod-status]');
  const modLockBtn = root.querySelector<HTMLButtonElement>('[data-mod-lock]');
  const modWorkspace = root.querySelector<HTMLElement>('[data-mod-workspace]');
  const modList = root.querySelector<HTMLElement>('[data-mod-list]');
  const modTabs = [...root.querySelectorAll<HTMLButtonElement>('[data-mod-tab]')];

  if (!modTrigger || !modPanel || !modAuthForm || !modStatus || !modLockBtn || !modWorkspace || !modList) {
    return;
  }

  modTrigger.hidden = false;

  let adminToken = '';
  let currentTab = 'all';

  // 5-second Undo Toast (pure DOM, zero innerHTML)
  const undoToast = document.createElement('div');
  undoToast.className = 'undo-toast';
  undoToast.setAttribute('role', 'status');
  undoToast.setAttribute('aria-live', 'polite');
  undoToast.setAttribute('data-undo-toast', '');
  undoToast.hidden = true;
  const undoMsg = document.createElement('span');
  const undoBtn = document.createElement('button');
  undoBtn.type = 'button';
  undoBtn.className = 'undo-toast-btn';
  undoBtn.setAttribute('data-undo-action', '');
  undoToast.append(undoMsg, undoBtn);
  document.body.append(undoToast);

  let activeUndoToken: string | null = null;
  let undoTimer: number | undefined;
  let undoSeconds = 0;

  function clearUndoToast() {
    clearInterval(undoTimer);
    undoTimer = undefined;
    activeUndoToken = null;
    undoToast.hidden = true;
  }

  function showUndoToast(summary: string, undoToken: string) {
    clearUndoToast();
    activeUndoToken = undoToken;
    undoSeconds = 5;
    undoMsg.textContent = summary;
    undoBtn.textContent = `${copy.modUndo} (${undoSeconds}s)`;
    undoToast.hidden = false;
    undoTimer = window.setInterval(() => {
      undoSeconds -= 1;
      if (undoSeconds <= 0) {
        clearUndoToast();
      } else {
        undoBtn.textContent = `${copy.modUndo} (${undoSeconds}s)`;
      }
    }, 1000);
  }

  function setModStatus(text: string, kind?: 'ok' | 'error') {
    modStatus.textContent = text;
    if (kind) modStatus.dataset.kind = kind;
    else delete modStatus.dataset.kind;
  }

  async function apiMod(path: string, init: RequestInit = {}) {
    const headers = new Headers(init.headers);
    headers.set('authorization', `Bearer ${adminToken}`);
    if (init.body && !headers.has('content-type')) headers.set('content-type', 'application/json');
    return fetch(path, { ...init, headers });
  }

  undoBtn.addEventListener('click', async () => {
    if (!activeUndoToken || !adminToken) return;
    const token = activeUndoToken;
    undoBtn.disabled = true;
    try {
      const res = await apiMod('/api/hub-inbox/messages/undo', {
        method: 'POST',
        body: JSON.stringify({ undoToken: token }),
      });
      if (!res.ok) {
        setModStatus(copy.modUndoErr, 'error');
      } else {
        clearUndoToast();
        setModStatus(copy.modRestored, 'ok');
        await Promise.all([loadModerationQueue(), loadWall(true)]);
      }
    } catch {
      setModStatus(copy.modUndoErr, 'error');
    } finally {
      undoBtn.disabled = false;
    }
  });

  async function runModAction(
    id: number,
    actionKey: string,
    method: 'PATCH' | 'DELETE',
    payload?: Record<string, unknown>,
  ) {
    const res = await apiMod(`/api/hub-inbox/messages/${id}`, {
      method,
      body: payload ? JSON.stringify(payload) : undefined,
    });
    if (!res.ok) {
      setModStatus(copy.modAuthErr, 'error');
      return;
    }
    const data = (await res.json().catch(() => ({}))) as { undoToken?: string };
    const summary = copy.modDone[actionKey] ?? actionKey;
    setModStatus(summary, 'ok');
    if (data.undoToken) showUndoToast(summary, data.undoToken);
    await Promise.all([loadModerationQueue(), loadWall(true)]);
  }

  function renderModList(messages: AdminMessage[]) {
    if (!messages.length) {
      const li = document.createElement('li');
      li.className = 'wall-note';
      li.textContent = copy.modEmpty;
      modList.replaceChildren(li);
      return;
    }
    modList.replaceChildren(
      ...messages.map(m => {
        const li = document.createElement('li');
        li.dataset.modId = String(m.id);

        const who = document.createElement('div');
        who.className = 'who';
        const strong = document.createElement('strong');
        strong.textContent = `${m.name || copy.anonymous}${m.contact ? ` · ${m.contact}` : ''}`;
        const when = document.createElement('time');
        when.textContent = formatDate(m.createdAt);
        when.dateTime = new Date(m.createdAt).toISOString();
        who.append(strong, when);

        const badges = document.createElement('div');
        badges.className = 'mod-badges';
        const statusPill = document.createElement('span');
        statusPill.className = 'mod-pill';
        statusPill.textContent = m.status;
        badges.append(statusPill);
        if (m.approved) {
          const live = document.createElement('span');
          live.className = 'mod-pill live';
          live.textContent = copy.modDone.approve;
          badges.append(live);
        }

        const bodyEl = document.createElement('p');
        bodyEl.className = 'text';
        bodyEl.textContent = m.body;

        const replyRow = document.createElement('div');
        replyRow.className = 'mod-reply-row';
        const replyInput = document.createElement('input');
        replyInput.type = 'text';
        replyInput.className = 'mod-reply-input';
        replyInput.value = m.reply || '';
        replyInput.placeholder = copy.modReplyPlaceholder;
        replyInput.setAttribute('aria-label', copy.modReplyPlaceholder);
        const replySave = document.createElement('button');
        replySave.type = 'button';
        replySave.className = 'mod-btn';
        replySave.textContent = copy.modSaveReply;
        replySave.addEventListener('click', () => {
          void runModAction(m.id, 'reply', 'PATCH', { reply: replyInput.value });
        });
        replyRow.append(replyInput, replySave);

        const actions = document.createElement('div');
        actions.className = 'mod-actions';

        if (m.wantPublic) {
          const toggleWall = document.createElement('button');
          toggleWall.type = 'button';
          toggleWall.className = m.approved ? 'mod-btn' : 'mod-btn primary';
          toggleWall.setAttribute('data-mod-action', m.approved ? 'hide' : 'approve');
          toggleWall.textContent = m.approved ? copy.modHide : copy.modApprove;
          toggleWall.addEventListener('click', () => {
            void runModAction(m.id, m.approved ? 'hide' : 'approve', 'PATCH', { approved: !m.approved });
          });
          actions.append(toggleWall);
        }

        const archBtn = document.createElement('button');
        archBtn.type = 'button';
        archBtn.className = 'mod-btn';
        archBtn.setAttribute('data-mod-action', 'archive');
        archBtn.textContent = copy.modArchive;
        archBtn.addEventListener('click', () => {
          void runModAction(m.id, 'archive', 'PATCH', { status: 'archived' });
        });

        const spamBtn = document.createElement('button');
        spamBtn.type = 'button';
        spamBtn.className = 'mod-btn';
        spamBtn.setAttribute('data-mod-action', 'spam');
        spamBtn.textContent = copy.modSpam;
        spamBtn.addEventListener('click', () => {
          void runModAction(m.id, 'spam', 'PATCH', { status: 'spam' });
        });

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'mod-btn danger';
        delBtn.setAttribute('data-mod-action', 'delete');
        delBtn.textContent = copy.modDelete;
        delBtn.addEventListener('click', () => {
          void runModAction(m.id, 'delete', 'DELETE');
        });

        actions.append(archBtn, spamBtn, delBtn);
        li.append(who, badges, bodyEl, replyRow, actions);
        return li;
      }),
    );
  }

  async function loadModerationQueue(): Promise<boolean> {
    if (!adminToken) return false;
    const res = await apiMod(`/api/hub-inbox/messages?filter=${encodeURIComponent(currentTab)}`);
    if (!res.ok) {
      setModStatus(copy.modAuthErr, 'error');
      return false;
    }
    const data = (await res.json()) as { messages: AdminMessage[] };
    renderModList(data.messages ?? []);
    return true;
  }

  modTrigger.addEventListener('click', () => {
    const nextOpen = modPanel.hidden;
    modPanel.hidden = !nextOpen;
    modTrigger.setAttribute('aria-expanded', String(nextOpen));
    if (nextOpen) modPanel.scrollIntoView({ block: 'nearest' });
  });

  modAuthForm.addEventListener('submit', async event => {
    event.preventDefault();
    const tokenInput = modAuthForm.elements.namedItem('token') as HTMLInputElement;
    const candidate = tokenInput.value.trim();
    if (!candidate) {
      setModStatus(copy.modAuthErr, 'error');
      return;
    }
    adminToken = candidate;
    const ok = await loadModerationQueue();
    if (ok) {
      tokenInput.value = '';
      modAuthForm.hidden = true;
      modWorkspace.hidden = false;
      modLockBtn.hidden = false;
      setModStatus(copy.modLoaded, 'ok');
    } else {
      adminToken = '';
    }
  });

  modLockBtn.addEventListener('click', () => {
    adminToken = '';
    clearUndoToast();
    modWorkspace.hidden = true;
    modLockBtn.hidden = true;
    modAuthForm.hidden = false;
    setModStatus('');
  });

  modTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      currentTab = tab.dataset.modTab ?? 'all';
      modTabs.forEach(b => b.setAttribute('aria-pressed', String(b === tab)));
      void loadModerationQueue();
    });
  });
}
