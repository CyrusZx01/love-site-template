/* diary.js — Between us. A local, encrypted journal for two people.
   Change SEED before you use it, and keep it between the two of you. */
(function () {
  'use strict';

  /* ── config ─────────────────────────────────── */
  const SEED       = 'LOVE-TEMPLATE-CHANGE-ME'; // any phrase — both of you must use the same one
  const STORE      = 'love-diary-v1';
  const MOOD_EMOJI = { sunny: '☀', tender: '♡', calm: '☾', heavy: '☁', stormy: '✶' };
  const WHO_LABEL  = { s: 'Alex', c: 'Sam' };

  /* ── crypto ──────────────────────────────────── */
  let CK;
  async function getKey() {
    if (CK) return CK;
    const enc = new TextEncoder();
    const raw = await crypto.subtle.importKey('raw', enc.encode(SEED), 'PBKDF2', false, ['deriveKey']);
    CK = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: enc.encode('love-template-diary'), iterations: 120_000, hash: 'SHA-256' },
      raw, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
    );
    return CK;
  }

  async function seal(obj) {
    const key = await getKey();
    const iv  = crypto.getRandomValues(new Uint8Array(12));
    const ct  = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(obj)));
    const buf = new Uint8Array(12 + ct.byteLength);
    buf.set(iv); buf.set(new Uint8Array(ct), 12);
    return btoa(String.fromCharCode(...buf)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  }

  async function open(b64) {
    const key = await getKey();
    const bin = atob(b64.replace(/-/g, '+').replace(/_/g, '/'));
    const buf = Uint8Array.from(bin, c => c.charCodeAt(0));
    const pt  = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, key, buf.slice(12));
    return JSON.parse(new TextDecoder().decode(pt));
  }

  /* ── storage ─────────────────────────────────── */
  function rawLoad()      { try { return JSON.parse(localStorage.getItem(STORE) || '[]'); } catch { return []; } }
  function rawSave(blobs) { localStorage.setItem(STORE, JSON.stringify(blobs)); }

  async function loadEntries() {
    const blobs = rawLoad();
    const entries = [];
    for (const { id, blob } of blobs) {
      try { entries.push({ id, ...(await open(blob)) }); } catch { /* corrupted, skip */ }
    }
    return entries.sort((a, b) => (b.at || 0) - (a.at || 0));
  }

  /* ── dom ─────────────────────────────────────── */
  const $  = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const dlg      = $('#diary');
  const listEl   = $('[data-diary-list]');
  const emptyEl  = $('[data-diary-empty]');
  const textEl   = $('#diary-text');
  const noteEl   = $('[data-diary-note]');
  const codeInEl = $('[data-code-in]');

  let who = 's';
  let mood = 'sunny';

  /* ── open / close ───────────────────────────── */
  $('[data-open-diary]').addEventListener('click', () => { dlg.showModal(); render(); });

  function close() { try { dlg.close(); } catch {} }
  $('[data-close-diary]').addEventListener('click', close);
  dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });

  /* ── compose state ───────────────────────────── */
  $$('.diary__author').forEach(btn => btn.addEventListener('click', () => {
    who = btn.dataset.author;
    $$('.diary__author').forEach(b => b.classList.toggle('is-on', b === btn));
  }));

  $$('.diary__mood').forEach(btn => btn.addEventListener('click', () => {
    mood = btn.dataset.mood;
    $$('.diary__mood').forEach(b => {
      const on = b === btn;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-checked', String(on));
    });
  }));

  /* ── save ────────────────────────────────────── */
  $('[data-save-entry]').addEventListener('click', async () => {
    const body = textEl.value.trim();
    if (!body) { textEl.focus(); return; }

    const entry = { who, mood, body, at: Date.now() };
    const blob  = await seal(entry);
    const id    = 'e' + entry.at.toString(36) + Math.random().toString(36).slice(2, 6);

    const blobs = rawLoad();
    blobs.push({ id, blob });
    rawSave(blobs);

    textEl.value = '';
    await render();
    flash('Kept. It stays between us.');
  });

  /* ── share: make a code for the other one ─────── */
  async function shareEntry(id) {
    const blobs = rawLoad();
    const found = blobs.find(b => b.id === id);
    if (!found) return;
    try {
      await navigator.clipboard.writeText(found.blob);
      flash('Code copied. Send it to the other one.');
    } catch {
      prompt('Copy this code:', found.blob);
    }
  }

  /* ── add from code ───────────────────────────── */
  $('[data-code-add]').addEventListener('click', async () => {
    const code = codeInEl.value.trim();
    if (!code) { codeInEl.focus(); return; }
    try {
      const entry = await open(code);
      if (!entry || typeof entry.body !== 'string') throw 0;
      const blobs = rawLoad();
      blobs.push({ id: 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), blob: code });
      rawSave(blobs);
      codeInEl.value = '';
      await render();
      flash(`From ${WHO_LABEL[entry.who] || 'them'}. Added.`);
    } catch {
      note(true, 'That code could not be read. Is it complete?');
    }
  });

  /* ── delete ──────────────────────────────────── */
  async function deleteEntry(id) {
    rawSave(rawLoad().filter(b => b.id !== id));
    await render();
  }

  /* ── render ──────────────────────────────────── */
  async function render() {
    const entries = await loadEntries();
    $$('.diary__entry', listEl).forEach(el => el.remove());

    emptyEl.hidden = entries.length > 0;

    for (const e of entries) {
      const art = document.createElement('article');
      art.className = 'diary__entry';

      const d = new Date(e.at || Date.now());
      const date = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
      const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

      art.innerHTML =
        '<span class="diary__entry-icon" aria-hidden="true">' + (MOOD_EMOJI[e.mood] || '☾') + '</span>' +
        '<div class="diary__entry-meta">' +
          '<span class="diary__entry-author" data-who="' + (e.who || 's') + '">' + (WHO_LABEL[e.who] || 'Alex') + '</span>' +
          '<span>' + date + ' · ' + time + '</span>' +
        '</div>' +
        '<p class="diary__entry-body"></p>' +
        '<div class="diary__entry-actions">' +
          '<button class="diary__entry-share" type="button">Share</button>' +
          '<button class="diary__entry-delete" type="button" aria-label="Delete this entry">✕</button>' +
        '</div>';

      $('.diary__entry-body', art).textContent = e.body;   // textContent: never innerHTML for user text
      $('[data-diary-empty]', listEl); // keep empty note in place

      $('.diary__entry-share', art).addEventListener('click', () => shareEntry(e.id));
      $('.diary__entry-delete', art).addEventListener('click', () => deleteEntry(e.id));

      listEl.appendChild(art);
    }
  }

  /* ── notes / toast ────────────────────────────── */
  function note(isErr, msg) { noteEl.textContent = msg; noteEl.classList.toggle('is-err', !!isErr); }

  let noteTimer;
  function flash(msg) {
    note(false, msg);
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => { noteEl.textContent = ''; }, 2500);
  }

  /* first paint */
  render();
})();
