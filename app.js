// Reiseseite Thessaloniki: Reiter, Abstimmung, Chat und gemeinsamer Kostenrechner.
(() => {
  const $ = s => document.querySelector(s);
  const NAMES = window.NAMES;
  const FAVS = window.FAVS.slice();
  const API = (window.API_URL || '').trim();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  /* ---------- Kopf: Flugzeug, Countdown ---------- */
  if (reduce) {
    const pl = $('.plane');
    pl.querySelector('animateMotion').remove();
    pl.setAttribute('transform', 'translate(560 62) rotate(8)');
  }
  for (const tb of document.querySelectorAll('table.stack')) {
    const heads = [...tb.rows[0].cells].map(c => c.textContent);
    for (const r of tb.tBodies[0].rows) [...r.cells].forEach((c, i) => c.dataset.l = heads[i] || '');
  }
  {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const d = Math.round((new Date(2027, 4, 3) - today) / 86400000);
    $('#countdown').textContent = d > 1 ? 'noch ' + d + ' Tage' : d === 1 ? 'noch 1 Tag' : d === 0 ? 'Heute geht es los' : '';
  }

  /* ---------- Reiter ---------- */
  const TABS = ['flug', 'unterkunft', 'kosten', 'spiel'];
  const showTab = () => {
    const h = location.hash.slice(1);
    const t = TABS.includes(h) ? h : 'unterkunft';
    TABS.forEach(id => { $('#' + id).hidden = id !== t; });
    document.querySelectorAll('.tabs a').forEach(a => {
      if (a.getAttribute('href') === '#' + t) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  };
  addEventListener('hashchange', () => { showTab(); scrollTo({top: $('.tabs').offsetTop - 8, behavior: 'auto'}); });
  showTab();

  /* ---------- Wer bin ich? ---------- */
  let me = null;
  const params = new URLSearchParams(location.search);
  const pick = params.get('ich');
  const GUESTS = window.GUESTS || [];
  const PEOPLE = NAMES.concat(GUESTS);
  const isGuest = () => GUESTS.includes(me);
  const findName = n => PEOPLE.find(x => x.toLowerCase() === String(n || '').trim().toLowerCase()) || null;
  try { me = findName(localStorage.getItem('skg-me')); } catch (e) {}
  if (findName(pick)) { me = findName(pick); try { localStorage.setItem('skg-me', me); } catch (e) {} }

  const dlg = $('#who');
  const whoBtns = $('#who-btns');
  PEOPLE.forEach(n => {
    const b = el('button', GUESTS.includes(n) ? 'ghost' : '', n);
    if (GUESTS.includes(n)) b.append(el('span', 'who-sub', ' · nur ansehen und chatten'));
    b.type = 'button';
    b.addEventListener('click', () => { setMe(n); dlg.close(); });
    whoBtns.appendChild(b);
  });
  const setMe = n => {
    me = n;
    try { localStorage.setItem('skg-me', n); } catch (e) {}
    $('#me-name').textContent = n;
    render();
  };
  const askWho = () => { if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', ''); };
  $('#me-change').addEventListener('click', askWho);
  $('#me-name').textContent = me || 'noch niemand';
  if (!me) askWho();

  /* ---------- Daten (Google-Tabelle oder Testmodus) ---------- */
  // Jede Zeile: [Zeit in ms, Typ, Wohnung, Person, Wert]
  let rows = [];
  let pending = [];   // eigene Zeilen, die noch nicht zurückgelesen wurden
  const LOCAL = 'skg-rows-test';
  const status = $('#sync');
  const setStatus = (t, bad) => { status.textContent = t; status.classList.toggle('bad', !!bad); };
  const hhmm = d => d.toLocaleTimeString('de-DE', {hour: '2-digit', minute: '2-digit'});

  const load = async () => {
    if (!API) {
      try { rows = JSON.parse(localStorage.getItem(LOCAL) || '[]'); } catch (e) { rows = []; }
      setStatus('Testmodus: Stimmen, Chat und Kosten bleiben nur in diesem Browser.');
      render();
      return;
    }
    try {
      const r = await fetch(API, {cache: 'no-store'});
      const d = await r.json();
      if (!d.ok) throw new Error(d.error || 'Fehler');
      rows = d.rows;
      const seen = new Set(rows.map(x => x[1] + '|' + x[2] + '|' + x[3] + '|' + x[4]));
      pending = pending.filter(p => !seen.has(p[1] + '|' + p[2] + '|' + p[3] + '|' + p[4]) && Date.now() - p[0] < 60000);
      setStatus('Aktualisiert ' + hhmm(new Date()));
      render();
    } catch (e) {
      setStatus('Keine Verbindung zur Tabelle. Neuer Versuch in 20 Sekunden.', true);
    }
  };

  const send = async (type, apt, value) => {
    if (!me) { askWho(); return false; }
    if (isGuest() && (type !== 'chat' || (String(apt).startsWith('_') && apt !== '_bier'))) return false;  // Gäste dürfen nur chatten
    const row = [Date.now(), type, apt, me, value];
    if (!API) {
      rows.push(row);
      try { localStorage.setItem(LOCAL, JSON.stringify(rows)); } catch (e) {}
      render();
      return true;
    }
    pending.push(row);
    render();
    try {
      // text/plain vermeidet die CORS-Vorabfrage, die Apps Script nicht beantwortet
      const r = await fetch(API, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify({type, apt, user: me, value})});
      const d = await r.json();
      if (!d.ok) throw new Error(d.error);
      load();
      return true;
    } catch (e) {
      pending = pending.filter(p => p !== row);
      setStatus('Speichern hat nicht geklappt. Bitte nochmal versuchen.', true);
      render();
      return false;
    }
  };

  const allRows = () => rows.concat(pending);
  const votesFor = () => {
    const v = {};
    for (const [, type, apt, user, val] of allRows()) {
      if (type !== 'vote') continue;
      (v[apt] = v[apt] || {})[user] = val;
    }
    return v;
  };
  const GROUPS = {neu: 'Neu', offen: 'Ausstehend', einig: 'Einig', unent: 'Unentschlossen', raus: 'Abgelehnt'};
  // Neu und Ausstehend hängen davon ab, wer schaut: Neu = du hast noch nicht abgestimmt.
  // Gäste (und wer noch keinen Namen gewählt hat) sehen unter Neu, wozu noch niemand abgestimmt hat.
  const groupOf = (vv = {}) => {
    const given = NAMES.map(n => vv[n]).filter(Boolean);
    if (NAMES.includes(me) ? !vv[me] : !given.length) return 'neu';
    if (given.length < NAMES.length) return 'offen';
    if (given.every(x => x === 'ja')) return 'einig';
    if (given.filter(x => x === 'nein').length >= 2) return 'raus';
    return 'unent';
  };

  /* ---------- Wohnungskarten ---------- */
  const MARK = ['✕', '~', '✓'];
  const CLS = ['no', 'mid', 'ok'];
  const VOTE = {ja: ['Ja', '✓'], vielleicht: ['Vielleicht', '?'], nein: ['Nein', '✕']};
  const fe = new Intl.NumberFormat('de-DE', {maximumFractionDigits: 0});
  const favsEl = $('#favs');
  const cards = {};

  const addCard = f => {
    const a = el('article', 'fav' + (f.top ? ' top' : ''));
    a.dataset.id = f.id;
    const n = f.imgs.length;
    const crit = [['Distanz Ladadika', f.dist], ['Balkon / Terrasse', f.terr], ['Aussicht', f.view], ['Zimmer / Betten', f.rooms]]
      .map(([l, [r, t]]) => '<li class="' + CLS[r] + '"><span class="mk" aria-hidden="true">' + MARK[r] + '</span><span><b>' + l + ':</b> ' + t + '</span></li>').join('');
    a.innerHTML =
      '<div class="gal"><div class="slides" tabindex="0" aria-label="Fotos ' + f.name + '">' +
      f.imgs.map(([src, cap], k) => '<figure><img src="img/' + src + '.jpg" alt="' + cap + '" loading="lazy"><figcaption>' + cap + (n > 1 ? ' · ' + (k + 1) + '/' + n : '') + '</figcaption></figure>').join('') +
      '</div>' + (n > 1 ? '<button type="button" class="nav prev" aria-label="Vorheriges Foto">‹</button><button type="button" class="nav next" aria-label="Nächstes Foto">›</button>' : '') + '</div>' +
      '<div class="fh"><div><h4>' + f.name + '</h4><div class="area">' + f.area + ' · Bewertung ' + f.score + '</div></div>' +
      (f.top ? '<span class="tag hot">Favorit</span>' : '') + '</div>' +
      '<div class="dbar"><div class="dtrack"><div class="dfill" style="width:' + Math.min(100, f.km / 1.5 * 100) + '%"></div></div><span><b>' + f.walk + '</b> zu Fuß nach Ladadika</span></div>' +
      '<ul class="crits">' + crit + '</ul>' +
      '<div class="price"><div><div class="lbl">7 Nächte gesamt</div><b class="pt">' + fe.format(f.total) + ' €</b></div>' +
      '<div><div class="lbl">pro Nacht</div><b>' + fe.format(f.total / 7) + ' €</b></div>' +
      '<div><div class="lbl">pro Person (3)</div><b>' + fe.format(f.total / 3) + ' €</b></div></div>' +
      '<p class="verdict">' + f.verdict + '</p>' +
      '<a class="btn" href="' + f.url + '" target="_blank" rel="noopener">Bei ' + (f.src || 'Booking') + ' ansehen <span>3.–10. Mai</span></a>' +
      '<div class="vote" role="group" aria-label="Deine Stimme für ' + f.name + '">' +
      Object.entries(VOTE).map(([k, [l, m]]) => '<button type="button" class="vb v-' + k + '" data-v="' + k + '" aria-pressed="false"><span aria-hidden="true">' + m + '</span> ' + l + '</button>').join('') +
      '</div><ul class="who-voted"></ul>' +
      '<details class="chat"><summary>Chat <span class="cc"></span></summary><ol class="msgs"></ol>' +
      '<form class="say"><label class="sr" for="say-' + f.id + '">Nachricht zu ' + f.name + '</label>' +
      '<input id="say-' + f.id + '" maxlength="500" autocomplete="off" placeholder="Nachricht schreiben"><button type="submit">Senden</button></form></details>';
    favsEl.appendChild(a);
    cards[f.id] = {
      el: a,
      btns: [...a.querySelectorAll('.vb')],
      who: a.querySelector('.who-voted'),
      cc: a.querySelector('.cc'),
      msgs: a.querySelector('.msgs'),
      chat: a.querySelector('.chat')
    };
  };
  FAVS.forEach(addCard);

  const slide = (box, dir) => {
    const w = box.clientWidth, max = box.scrollWidth - w;
    let x = box.scrollLeft + dir * w;
    if (x > max + 5) x = 0; else if (x < -5) x = max;
    box.scrollTo({left: x, behavior: reduce ? 'auto' : 'smooth'});
  };
  favsEl.addEventListener('click', e => {
    const nav = e.target.closest('.nav');
    if (nav) slide(nav.parentElement.querySelector('.slides'), nav.classList.contains('next') ? 1 : -1);
    const vb = e.target.closest('.vb');
    if (vb) send('vote', vb.closest('.fav').dataset.id, vb.dataset.v);
  });
  favsEl.addEventListener('keydown', e => {
    if (!e.target.classList.contains('slides')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); slide(e.target, 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); slide(e.target, -1); }
  });
  favsEl.addEventListener('submit', async e => {
    e.preventDefault();
    const inp = e.target.querySelector('input');
    const t = inp.value.trim();
    if (!t) return;
    inp.value = '';
    if (!await send('chat', e.target.closest('.fav').dataset.id, t)) inp.value = t;
  });
  favsEl.addEventListener('toggle', e => {
    if (e.target.open) { const m = e.target.querySelector('.msgs'); m.scrollTop = m.scrollHeight; markRead(e.target.closest('.fav').dataset.id); }
  }, true);

  // Ungelesen-Zähler: merkt sich pro Wohnung, wie viele Nachrichten man gesehen hat
  let readCount = {};
  try { readCount = JSON.parse(localStorage.getItem('skg-read') || '{}'); } catch (e) {}
  let chatCount = {};
  const markRead = id => {
    readCount[id] = chatCount[id] || 0;
    try { localStorage.setItem('skg-read', JSON.stringify(readCount)); } catch (e) {}
    renderChats();
  };

  /* ---------- Unter-Reiter der Wohnungen ---------- */
  let group = 'neu';
  try { group = sessionStorage.getItem('skg-group') || 'neu'; } catch (e) {}
  const sub = $('#subtabs');
  sub.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    group = b.dataset.g;
    try { sessionStorage.setItem('skg-group', group); } catch (e) {}
    render();
  });

  const fmtTime = ms => {
    const d = new Date(ms);
    const today = new Date().toDateString() === d.toDateString();
    return today ? hhmm(d) : d.toLocaleDateString('de-DE', {day: 'numeric', month: 'numeric'}) + ' ' + hhmm(d);
  };

  const renderChats = () => {
    const by = {};
    for (const r of allRows()) if (r[1] === 'chat') (by[r[2]] = by[r[2]] || []).push(r);
    for (const f of FAVS) {
      const c = cards[f.id];
      const list = (by[f.id] || []).sort((a, b) => a[0] - b[0]);
      chatCount[f.id] = list.length;
      if (c.chat.open && readCount[f.id] !== list.length) { readCount[f.id] = list.length; try { localStorage.setItem('skg-read', JSON.stringify(readCount)); } catch (e) {} }
      const unread = Math.max(0, list.length - (readCount[f.id] || 0));
      c.cc.textContent = list.length ? '(' + list.length + (unread ? ', ' + unread + ' neu' : '') + ')' : '';
      c.cc.classList.toggle('new', unread > 0);
      if (c.msgs.childElementCount === list.length && c.msgs.dataset.last === String(list.length && list[list.length - 1][0])) continue;
      const atBottom = c.msgs.scrollHeight - c.msgs.scrollTop - c.msgs.clientHeight < 30;
      c.msgs.replaceChildren(...list.map(([t, , , u, v]) => {
        const li = el('li', u === me ? 'mine' : '');
        const head = el('div', 'mh');
        head.append(el('b', '', u), el('span', '', fmtTime(t)));
        li.append(head, el('p', '', v));
        return li;
      }));
      if (!list.length) c.msgs.replaceChildren(el('li', 'none', 'Noch keine Nachrichten.'));
      c.msgs.dataset.last = String(list.length && list[list.length - 1][0]);
      if (atBottom) c.msgs.scrollTop = c.msgs.scrollHeight;
    }
  };

  const render = () => {
    const v = votesFor();
    const counts = {neu: 0, offen: 0, einig: 0, unent: 0, raus: 0};
    for (const f of FAVS) {
      const vv = v[f.id] || {};
      const g = groupOf(vv);
      counts[g]++;
      const c = cards[f.id];
      c.el.hidden = g !== group;
      c.btns.forEach(b => b.setAttribute('aria-pressed', String(!!me && vv[me] === b.dataset.v)));
      c.who.replaceChildren(...NAMES.map(n => {
        const x = vv[n];
        const li = el('li', 'wv ' + (x ? 'v-' + x : 'v-none'));
        li.append(el('span', 'wm', x ? VOTE[x][1] : '·'), document.createTextNode(' ' + n + (n === me ? ' (du)' : '') + ': ' + (x ? VOTE[x][0] : 'noch offen')));
        return li;
      }));
    }
    sub.querySelectorAll('button').forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.g === group));
      b.querySelector('.n').textContent = counts[b.dataset.g];
    });
    const empty = $('#favs-empty');
    empty.hidden = counts[group] > 0;
    empty.textContent = {
      neu: NAMES.includes(me) ? 'Du hast überall abgestimmt. Schau unter „Ausstehend“, wer noch fehlt.' : 'Zu jeder Wohnung hat schon jemand abgestimmt.',
      offen: 'Hier landen Wohnungen, bei denen du schon abgestimmt hast, aber noch jemand fehlt.',
      einig: 'Noch keine Wohnung, bei der alle drei Ja gesagt haben.',
      unent: 'Hier landen Wohnungen, bei denen alle abgestimmt haben, aber ohne klares Ergebnis.',
      raus: 'Noch keine Wohnung mit mindestens zwei Nein.'
    }[group];
    $('#me-name').textContent = me || 'noch niemand';
    lockGuest();
    renderChats();
    renderSuggest();
    applyCosts();
    document.dispatchEvent(new Event('skg:rows'));
  };

  /* ---------- Gemeinsamer Kostenrechner ---------- */
  const UNITS = {pp: 'p. P. einmalig', grp: 'Gruppe einmalig', night: 'pro Nacht (Gruppe)', ppday: 'p. P. pro Tag'};
  const SAMPLE = [
    {n: 'Flug hin & zurück', a: 500, u: 'pp'},
    {n: 'Ferienwohnung', a: 160, u: 'night'},
    {n: 'Essen & Trinken', a: 35, u: 'ppday'},
    {n: 'Taxi Flughafen hin & zurück', a: 60, u: 'grp'},
    {n: 'Ausflüge & Eintritte', a: 60, u: 'pp'},
    {n: 'Nahverkehr & Kleinkram', a: 20, u: 'pp'}
  ];
  const COLORS = ['#0d5ea6', '#f5b700', '#1683d8', '#e0663a', '#3aa17e', '#8a6fd1', '#5b7a91'];
  const ppl = $('#ppl'), nights = $('#nights'), rowsEl = $('#rows'), costPanel = $('#cost-panel');
  const eur = v => fe.format(v) + ' €';
  let items = SAMPLE.map(x => ({...x}));
  let costsTs = -1;       // Zeitstempel des zuletzt übernommenen Standes
  let saveTimer = null;

  const applyCosts = () => {
    if (saveTimer || costPanel.contains(document.activeElement)) return;  // nicht überschreiben, während jemand tippt
    let last = null;
    for (const r of allRows()) if (r[1] === 'costs' && (!last || r[0] >= last[0])) last = r;
    if (!last || last[0] === costsTs) return;
    try {
      const s = JSON.parse(last[4]);
      if (!Array.isArray(s.items)) return;
      items = s.items; ppl.value = s.p || 3; nights.value = s.n || 7;
      costsTs = last[0];
      $('#cost-who').textContent = 'Zuletzt geändert von ' + last[3] + ', ' + fmtTime(last[0]) + '.';
      renderRows(false);
    } catch (e) {}
  };

  // Gastansicht: Abstimmknöpfe ausblenden, Kostenrechner und Vorschlagsfeld sperren
  const lockGuest = () => {
    const g = isGuest();
    document.body.classList.toggle('guest', g);
    costPanel.querySelectorAll('input,select,button').forEach(x => { x.disabled = g; });
    const sf = $('#sg-form');
    if (sf) sf.querySelectorAll('input,button').forEach(x => { x.disabled = g; });
  };

  const queueSave = () => {
    clearTimeout(saveTimer);
    $('#cost-who').textContent = 'Wird gespeichert …';
    saveTimer = setTimeout(async () => {
      const ok = await send('costs', '', JSON.stringify({items, p: ppl.value, n: nights.value}));
      saveTimer = null;
      if (ok) {
        let last = null;
        for (const r of allRows()) if (r[1] === 'costs' && (!last || r[0] >= last[0])) last = r;
        if (last) costsTs = last[0];
        $('#cost-who').textContent = 'Gespeichert, für alle sichtbar.';
      } else {
        $('#cost-who').textContent = me ? 'Nicht gespeichert.' : 'Wähle oben erst deinen Namen, dann wird gespeichert.';
      }
    }, 1200);
  };

  const cost = (it, p, n) => {
    const a = Math.max(0, parseFloat(it.a) || 0);
    return it.u === 'pp' ? a * p : it.u === 'grp' ? a : it.u === 'night' ? a * n : a * p * (n + 1);
  };

  const renderRows = save => {
    rowsEl.innerHTML = items.map((it, i) =>
      '<tr><td data-l="Posten"><input class="nm" data-i="' + i + '" aria-label="Posten"></td>' +
      '<td data-l="Betrag (€)"><input class="am" data-i="' + i + '" type="number" min="0" step="5" inputmode="decimal" aria-label="Betrag in Euro"></td>' +
      '<td data-l="Gilt für"><select class="un" data-i="' + i + '" aria-label="Gilt für">' +
      Object.entries(UNITS).map(([k, v]) => '<option value="' + k + '">' + v + '</option>').join('') +
      '</select></td><td class="num" data-l="Summe" id="s' + i + '"></td>' +
      '<td><button type="button" class="del" data-i="' + i + '" aria-label="Posten löschen">×</button></td></tr>').join('');
    rowsEl.querySelectorAll('tr').forEach((tr, i) => {
      tr.querySelector('.nm').value = items[i].n;
      tr.querySelector('.am').value = items[i].a;
      tr.querySelector('.un').value = UNITS[items[i].u] ? items[i].u : 'pp';
    });
    lockGuest();
    calc(save);
  };

  const calc = save => {
    const p = Math.max(1, parseInt(ppl.value) || 1);
    const n = Math.max(1, parseInt(nights.value) || 1);
    $('#dcount').textContent = n + 1;
    const vals = items.map(it => cost(it, p, n));
    const total = vals.reduce((a, b) => a + b, 0);
    vals.forEach((v, i) => { const c = document.getElementById('s' + i); if (c) c.textContent = eur(v); });
    $('#sum').textContent = eur(total);
    $('#per').textContent = eur(total / p);
    const bars = $('#bars');
    bars.replaceChildren();
    items.forEach((it, i) => {
      const row = el('div', 'bar');
      row.innerHTML = '<div class="bl"><span class="bn"></span><span class="bv"></span></div><div class="bt"><div class="bf"></div></div>';
      row.querySelector('.bn').textContent = it.n || 'Ohne Namen';
      row.querySelector('.bv').textContent = eur(vals[i] / p) + ' p. P.';
      const fb = row.querySelector('.bf');
      fb.style.width = (total ? vals[i] / total * 100 : 0).toFixed(1) + '%';
      fb.style.background = COLORS[i % COLORS.length];
      bars.appendChild(row);
    });
    if (!items.length) bars.replaceChildren(el('p', 'empty', 'Noch keine Posten.'));
    updateLinks(p);
    if (save) queueSave();
  };

  const updateLinks = p => {
    document.querySelectorAll('.pcount').forEach(e => e.textContent = p);
    const a = 'checkin=2027-05-03&checkout=2027-05-10';
    $('#l-airbnb').href = 'https://www.airbnb.de/s/Thessaloniki/homes?' + a + '&adults=' + p;
    $('#l-booking').href = 'https://www.booking.com/searchresults.de.html?ss=Thessaloniki&' + a + '&group_adults=' + p + '&no_rooms=1&group_children=0&nflt=ht_id%3D201';
    $('#l-vrbo').href = 'https://www.fewo-direkt.de/search?destination=Thessaloniki&startDate=2027-05-03&endDate=2027-05-10&adults=' + p;
  };

  rowsEl.addEventListener('input', e => {
    const i = +e.target.dataset.i;
    if (!items[i]) return;
    if (e.target.classList.contains('nm')) items[i].n = e.target.value;
    if (e.target.classList.contains('am')) items[i].a = e.target.value;
    if (e.target.classList.contains('un')) items[i].u = e.target.value;
    calc(true);
  });
  rowsEl.addEventListener('change', e => { if (e.target.classList.contains('un')) { items[+e.target.dataset.i].u = e.target.value; calc(true); } });
  rowsEl.addEventListener('click', e => {
    const b = e.target.closest('.del');
    if (b) { items.splice(+b.dataset.i, 1); renderRows(true); }
  });
  $('#add').addEventListener('click', () => {
    items.push({n: '', a: 0, u: 'pp'});
    renderRows(true);
    const last = rowsEl.querySelector('tr:last-child .nm');
    if (last) last.focus();
  });
  $('#reset').addEventListener('click', () => {
    if (!confirm('Alle Posten durch die Beispielwerte ersetzen? Das gilt für alle drei.')) return;
    items = SAMPLE.map(x => ({...x})); ppl.value = 3; nights.value = 7; renderRows(true);
  });
  ppl.addEventListener('input', () => calc(true));
  nights.addEventListener('input', () => calc(true));
  costPanel.addEventListener('focusout', () => setTimeout(() => { if (!costPanel.contains(document.activeElement)) applyCosts(); }, 0));

  /* ---------- Neue Wohnungen (neu.json, schreibt der Auftrag auf Puccinis Rechner) ---------- */
  let newAt = 0;
  const loadNew = async force => {
    if (!force && Date.now() - newAt < 60000) return;
    newAt = Date.now();
    try {
      const r = await fetch('neu.json?t=' + Date.now(), {cache: 'no-store'});
      if (!r.ok) return;
      const list = await r.json();
      let added = false;
      for (const f of Array.isArray(list) ? list : []) {
        if (!f || !f.id || cards[f.id] || !Array.isArray(f.imgs)) continue;
        try { addCard(f); FAVS.push(f); added = true; } catch (e) {}
      }
      if (added) render();
    } catch (e) {}
  };

  /* ---------- Wohnung vorschlagen ---------- */
  // Vorschlag:  Zeile Typ "chat", Wohnung "_vorschlag", Wert = Link
  // Rückmeldung: Zeile Typ "chat", Wohnung "_status", Person "Claude", Wert = {"url","state":"arbeit|fertig|fehler","id","name","msg"}
  const keyOf = u => {
    try {
      const x = new URL(String(u).trim());
      const h = x.hostname.replace(/^www\./, '');
      let m;
      if (/(^|\.)booking\.com$/.test(h) && (m = x.pathname.match(/\/hotel\/[a-z]{2}\/([^/.]+)/i))) return 'bk:' + m[1].toLowerCase();
      if (/(^|\.)airbnb\.[a-z.]+$/.test(h) && (m = x.pathname.match(/\/rooms\/(?:plus\/)?(\d+)/))) return 'ab:' + m[1];
      return 'url:' + h + x.pathname.replace(/\/$/, '');
    } catch (e) { return null; }
  };
  const okHost = u => { try { return /(^|\.)(booking\.com|airbnb\.[a-z.]+|abnb\.me)$/.test(new URL(u).hostname); } catch (e) { return false; } };
  const sgMsg = (t, bad) => { const m = $('#sg-msg'); m.textContent = t; m.classList.toggle('bad', !!bad); };
  const sgList = $('#sg-list');

  const renderSuggest = () => {
    const sug = [], seen = new Set(), stat = {};
    for (const [t, type, apt, user, val] of allRows()) {
      if (type !== 'chat') continue;
      if (apt === '_status') {
        try { const s = JSON.parse(val); const k = keyOf(s.url); if (k && (!stat[k] || t >= stat[k].t)) stat[k] = {...s, t}; } catch (e) {}
      } else if (apt === '_vorschlag') {
        const k = keyOf(val);
        if (k && !seen.has(k)) { seen.add(k); sug.push({t, user, url: val, k}); }
      }
    }
    sug.sort((a, b) => b.t - a.t);
    const v = votesFor();
    sgList.replaceChildren(...sug.slice(0, 8).map(s => {
      const st = stat[s.k] || {};
      const li = el('li');
      const a = el('a', '', st.name || s.url);
      a.href = s.url; a.target = '_blank'; a.rel = 'noopener';
      let cls = 'wait', txt = 'wartet auf Claude';
      if (st.state === 'arbeit') txt = 'wird gerade bewertet';
      if (st.state === 'fehler') { cls = 'err'; txt = 'hat nicht geklappt' + (st.msg ? ': ' + st.msg : ''); }
      if (st.state === 'fertig') {
        cls = 'ok';
        if (st.id && cards[st.id]) {
          const g = groupOf(v[st.id] || {});
          txt = 'fertig, steht unter „' + GROUPS[g] + '“';
          const go = el('button', 'ghost', 'Ansehen');
          go.type = 'button';
          go.addEventListener('click', () => {
            group = g; try { sessionStorage.setItem('skg-group', g); } catch (e) {}
            render(); cards[st.id].el.scrollIntoView({behavior: reduce ? 'auto' : 'smooth', block: 'start'});
          });
          li.append(a, el('span', 'sg-st ' + cls, txt), go, el('span', 'sg-by', 'von ' + s.user));
          return li;
        }
        txt = 'fertig, erscheint gleich';
        loadNew();
      }
      li.append(a, el('span', 'sg-st ' + cls, txt), el('span', 'sg-by', 'von ' + s.user + ', ' + fmtTime(s.t)));
      return li;
    }));
    return seen;
  };

  $('#sg-form').addEventListener('submit', async e => {
    e.preventDefault();
    const inp = $('#sg-url');
    let u = inp.value.trim();
    if (!u) return;
    if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
    if (!okHost(u)) { sgMsg('Bitte einen Link von Booking.com oder Airbnb einfügen.', true); return; }
    const k = keyOf(u);
    if (FAVS.some(f => keyOf(f.url) === k)) { sgMsg('Diese Wohnung steht schon auf der Seite.', true); return; }
    if (renderSuggest().has(k)) { sgMsg('Diese Wohnung wurde schon vorgeschlagen.', true); return; }
    // Nur Adresse ohne Such- und Trackingangaben speichern; die Reisedaten ergänzt Claude.
    try { const x = new URL(u); if (!/abnb\.me$/.test(x.hostname)) u = x.origin + x.pathname; } catch (e) {}
    if (!me) { askWho(); sgMsg('Wähle erst deinen Namen, dann nochmal „Vorschlagen“.', true); return; }
    inp.value = '';
    if (await send('chat', '_vorschlag', u.slice(0, 500))) sgMsg('Danke! Claude schaut sich die Wohnung in den nächsten Minuten an, sobald der Rechner von Puccini an ist.');
    else { inp.value = u; sgMsg('Speichern hat nicht geklappt. Bitte nochmal versuchen.', true); }
  });

  // Schnittstelle für das Spiel (game.js): Zeilen lesen, Highscore speichern
  window.SKG = {rows: allRows, me: () => me, send: v => send('chat', '_bier', v)};

  /* ---------- Start ---------- */
  renderRows(false);
  render();
  load();
  loadNew(true);
  setInterval(() => { if (!document.hidden && API) load(); loadNew(); }, 20000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && API) load(); });
})();
