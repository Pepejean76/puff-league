const sb = supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);
let ME = null, TRICKS = [], DEFIS = [], VAL = [], PLAYERS = [], lvl = 'all', q = '';
let stream = null, frames = [], verdict = null, currentDefi = null, lastCounts = {};

const $ = id => document.getElementById(id);
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toast = m => { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2400); };

/* halo qui suit le curseur */
(function halo() {
  const c = $('cursor');
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  let x = innerWidth / 2, y = innerHeight / 2, tx = x, ty = y, s = 1, ts = 1;
  addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; c.classList.add('on'); }, { passive: true });
  addEventListener('pointerdown', e => {
    ts = 1.55; c.classList.add('hit');
    const r = document.createElement('span');
    r.className = 'ripple'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px';
    document.body.appendChild(r); setTimeout(() => r.remove(), 700);
  });
  addEventListener('pointerup', () => { ts = 1; c.classList.remove('hit'); });
  addEventListener('pointerleave', () => c.classList.remove('on'));
  (function loop() { x += (tx - x) * .12; y += (ty - y) * .12; s += (ts - s) * .18; c.style.transform = `translate(${x}px,${y}px) scale(${s})`; requestAnimationFrame(loop); })();
})();

/* compteurs animés */
function countTo(el, to) {
  const from = +el.textContent || 0;
  if (from === to) return;
  const t0 = performance.now();
  (function step(t) {
    const k = Math.min(1, (t - t0) / 500);
    el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)));
    if (k < 1) requestAnimationFrame(step);
  })(t0);
}

const score = id => VAL.filter(v => v.joueur === id && v.verdict === 'reussi').reduce((a, v) => a + (v.defi?.points || 0), 0);

async function boot() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) await sb.auth.signInAnonymously();
  const { data: { user } } = await sb.auth.getUser();
  const { data: me } = await sb.from('players').select('*').eq('id', user.id).maybeSingle();
  if (!me) $('onboard').classList.remove('hide'); else { ME = me; $('onboard').classList.add('hide'); }
  await refresh();
  sb.channel('live')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'validations' }, refresh)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'defis' }, refresh)
    .subscribe();
}

async function refresh() {
  const [t, d, v, p] = await Promise.all([
    sb.from('tricks').select('*').order('points'),
    sb.from('defis').select('*, auteur:players!defis_auteur_fkey(pseudo), cible:players!defis_cible_fkey(pseudo)').order('created_at', { ascending: false }),
    sb.from('validations').select('*, joueur:players(pseudo), defi:defis(titre,points)').order('created_at', { ascending: false }).limit(60),
    sb.from('players').select('*')
  ]);
  TRICKS = t.data || []; DEFIS = d.data || []; VAL = v.data || []; PLAYERS = p.data || [];
  renderAll();
}

function renderAll() { renderTricks(); renderDefis(); renderRank(); renderFeed(); renderSessions(); renderAmis(); renderMoi(); renderStats(); }

function renderTricks() {
  const el = $('tricks');
  const list = TRICKS.filter(t => (lvl === 'all' || t.lvl === lvl) && (!q || (t.nom + t.regle).toLowerCase().includes(q)));
  if (!list.length) { el.innerHTML = '<div class="empty">Aucun trick pour cette recherche.</div>'; return; }
  el.innerHTML = list.map(t => `<article class="card"><div class="head"><h3>${esc(t.nom)}</h3><span class="lvl ${t.lvl}">${({ deb: 'débutant', int: 'inter', ava: 'avancé' }[t.lvl])} · ${t.points} pts</span></div>
    <p class="desc">${esc(t.regle)}</p><ol class="steps">${t.etapes.map(e => `<li>${esc(e)}</li>`).join('')}</ol>
    <div class="links"><a class="lk" href="${t.video}" target="_blank" rel="noopener">Voir la démo</a><span class="spacer"></span>
    <button class="btn" data-launch="${t.id}">Lancer</button></div></article>`).join('');
}

function renderDefis() {
  const el = $('defis');
  if (!DEFIS.length) { el.innerHTML = '<div class="empty">Aucun défi.</div>'; return; }
  el.innerHTML = DEFIS.map(d => {
    const vs = VAL.filter(v => v.defi?.id === d.id || v.defi_id === d.id);
    const ok = vs.some(v => v.verdict === 'reussi');
    return `<div class="card defi${ok ? ' done' : ''}"><div class="head"><div><h3>${esc(d.titre)}</h3><p class="desc">${esc(d.regle)}</p>
      ${d.cible?.pseudo ? `<div class="mini">pour ${esc(d.cible.pseudo)}</div>` : ''}</div><span class="pts">${d.points} pts</span></div>
      <div class="links"><button class="btn" data-judge="${d.id}">Passer devant le juge</button>
      <button class="btn ghost" data-manual="${d.id}">Validation pote</button></div>
      ${vs.map(v => `<div class="ok">${v.verdict === 'reussi' ? 'réussi' : 'raté'} par ${esc(v.joueur?.pseudo || '?')} · juge ${v.juge}${v.commentaire ? ' — ' + esc(v.commentaire) : ''}</div>`).join('')}</div>`;
  }).join('');
}

function renderRank() {
  const el = $('rank');
  if (!PLAYERS.length) { el.innerHTML = '<div class="empty">Rien à classer.</div>'; return; }
  el.innerHTML = [...PLAYERS].map(p => ({ p, s: score(p.id) })).sort((a, b) => b.s - a.s)
    .map((x, i) => `<div class="rank"><span class="pos">${String(i + 1).padStart(2, '0')}</span>
      <span class="nm">${esc(x.p.pseudo)}</span><span class="sc">${x.s}</span>
      <button class="btn ghost" data-vote="${x.p.id}">vote</button></div>`).join('');
}

function renderFeed() {
  const el = $('feed');
  if (!VAL.length) { el.innerHTML = '<div class="empty">Rien encore.</div>'; return; }
  el.innerHTML = VAL.slice(0, 40).map(v => `<div class="feed-item"><span class="v ${v.verdict === 'reussi' ? 'ok' : 'no'}">${v.verdict === 'reussi' ? 'réussi' : 'raté'}</span>
    <span><b>${esc(v.joueur?.pseudo || '?')}</b> — ${esc(v.defi?.titre || 'défi supprimé')} <span class="mini">· juge ${v.juge}</span></span></div>`).join('');
}

function renderSessions() {
  sb.from('sessions').select('*').order('created_at', { ascending: false }).then(({ data }) => {
    const el = $('sessions');
    if (!data || !data.length) { el.innerHTML = '<div class="empty">Aucune session.</div>'; return; }
    el.innerHTML = data.map(s => `<div class="card defi"><div class="head"><div><h3>${esc(s.titre)}</h3><p class="desc">${esc(s.quand || 'date libre')}</p></div></div>
      <div class="links"><a class="btn" href="${s.room}" target="_blank" rel="noopener" style="text-decoration:none">Rejoindre</a>
      <button class="btn ghost" data-copy="${s.room}">Copier</button><button class="btn ghost" data-rms="${s.id}">×</button></div></div>`).join('');
  });
}

function renderAmis() {
  sb.from('amis').select('*, de:players!amis_de_fkey(pseudo), vers:players!amis_vers_fkey(pseudo)').then(({ data }) => {
    const el = $('amis');
    if (!data || !data.length) { el.innerHTML = '<div class="empty">Personne encore.</div>'; return; }
    el.innerHTML = data.map(a => {
      const autre = a.de === ME?.id ? a.vers : a.de;
      return `<div class="card defi"><div class="head"><h3>${esc(autre?.pseudo || '?')}</h3>
        <span class="lvl ${a.statut === 'ami' ? 'deb' : 'int'}">${a.statut === 'ami' ? 'ami' : 'attente'}</span></div>
        <div class="links">${a.statut === 'attente' && a.vers === ME?.id ? `<button class="btn" data-acc="${a.id}">Accepter</button>` : ''}
        <button class="btn ghost" data-rma="${a.id}">×</button></div></div>`;
    }).join('');
  });
}

function renderMoi() {
  if (!ME) return;
  $('hdr-me').textContent = ME.pseudo;
  $('m-pseudo').value = ME.pseudo || ''; $('m-modele').value = ME.modele || '';
  $('m-taff').value = ME.taff || 0; $('m-sig').value = ME.sig || '';
  const done = VAL.filter(v => v.joueur === ME.id && v.verdict === 'reussi').length;
  const B = [['★', 'premier réussi', done >= 1], ['☁', 'cinq réussis', done >= 5], ['10', 'dix défis', done >= 10],
    ['◎', 'anneau', VAL.some(v => v.joueur === ME.id && v.verdict === 'reussi' && /anneau|cheerio/i.test(v.defi?.titre || ''))],
    ['3', 'trois potes', (PLAYERS.length - 1) >= 3]];
  $('badges').innerHTML = B.map(([i, l, on]) => `<div class="card badge-card${on ? '' : ' off'}"><div class="ic">${i}</div><div class="lb">${l}</div></div>`).join('');
}

function renderStats() {
  countTo($('s-puffs'), PLAYERS.length);
  countTo($('s-defis'), VAL.filter(v => v.verdict === 'reussi').length);
  countTo($('s-tricks'), TRICKS.length);
  $('d-cible').innerHTML = '<option value="">tout le monde</option>' +
    PLAYERS.filter(p => p.id !== ME?.id).map(p => `<option value="${p.id}">${esc(p.pseudo)}</option>`).join('');
}

document.querySelectorAll('nav.tabs button').forEach(b => b.onclick = () => {
  document.querySelectorAll('nav.tabs button').forEach(x => x.classList.toggle('on', x === b));
  ['tricks', 'defis', 'classement', 'feed', 'sessions', 'amis', 'moi'].forEach(t => $('p-' + t).classList.toggle('hide', t !== b.dataset.tab));
});
document.querySelectorAll('.chip').forEach(c => c.onclick = () => {
  document.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === c)); lvl = c.dataset.lvl; renderTricks();
});
$('q').oninput = e => { q = e.target.value.toLowerCase(); renderTricks(); };

$('o-go').onclick = async () => {
  const pseudo = $('o-pseudo').value.trim();
  if (!pseudo) return toast('Pseudo obligatoire');
  const { data: { user } } = await sb.auth.getUser();
  const { error } = await sb.from('players').insert({ id: user.id, pseudo, modele: $('o-modele').value.trim() });
  if (error) return toast(error.message.includes('duplicate') ? 'Pseudo déjà pris' : error.message);
  const { data: me } = await sb.from('players').select('*').eq('id', user.id).single();
  ME = me; $('onboard').classList.add('hide'); toast('Bienvenue ' + pseudo); refresh();
};

$('save-me').onclick = async () => {
  const patch = { pseudo: $('m-pseudo').value.trim(), modele: $('m-modele').value.trim(), taff: +$('m-taff').value || 0, sig: $('m-sig').value.trim() };
  const f = $('m-photo').files[0];
  if (f) patch.photo = await shrink(f);
  const { error } = await sb.from('players').update(patch).eq('id', ME.id);
  if (error) return toast(error.message);
  ME = { ...ME, ...patch }; toast('Fiche enregistrée'); renderAll();
};

function shrink(file) {
  return new Promise(res => {
    const r = new FileReader();
    r.onload = e => { const img = new Image(); img.onload = () => {
      const c = document.createElement('canvas'), k = Math.min(1, 420 / Math.max(img.width, img.height));
      c.width = img.width * k; c.height = img.height * k;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      res(c.toDataURL('image/jpeg', .75));
    }; img.src = e.target.result; };
    r.readAsDataURL(file);
  });
}

$('add-defi').onclick = async () => {
  const titre = $('d-titre').value.trim(); if (!titre) return;
  const { error } = await sb.from('defis').insert({
    titre, regle: $('d-desc').value.trim() || 'règle libre',
    points: +$('d-pts').value, auteur: ME.id, cible: $('d-cible').value || null
  });
  if (error) return toast(error.message);
  $('d-titre').value = ''; $('d-desc').value = ''; toast('Défi créé'); refresh();
};

document.addEventListener('click', async e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.launch) {
    const tr = TRICKS.find(x => x.id === t.dataset.launch);
    await sb.from('defis').insert({ titre: tr.nom, regle: tr.regle, points: tr.points, trick_id: tr.id, auteur: ME.id });
    toast('Défi lancé'); refresh(); document.querySelector('[data-tab="defis"]').click();
  }
  if (t.dataset.judge) openJudge(DEFIS.find(d => d.id === t.dataset.judge));
  if (t.dataset.manual) manual(DEFIS.find(d => d.id === t.dataset.manual));
  if (t.dataset.acc) { await sb.from('amis').update({ statut: 'ami' }).eq('id', t.dataset.acc); renderAmis(); }
  if (t.dataset.rma) { await sb.from('amis').delete().eq('id', t.dataset.rma); renderAmis(); }
  if (t.dataset.rms) { await sb.from('sessions').delete().eq('id', t.dataset.rms); renderSessions(); }
  if (t.dataset.copy) { navigator.clipboard?.writeText(t.dataset.copy); toast('Lien copié'); }
  if (t.dataset.vote) { await sb.from('votes').upsert({ votant: ME.id, cible: t.dataset.vote, mois: new Date().toISOString().slice(0, 7) }); toast('Vote enregistré'); }
});

$('add-ami').onclick = async () => {
  const p = $('f-ami').value.trim(); if (!p) return;
  const cible = PLAYERS.find(x => x.pseudo.toLowerCase() === p.toLowerCase());
  if (!cible) return toast('Pseudo introuvable');
  await sb.from('amis').insert({ de: ME.id, vers: cible.id });
  $('f-ami').value = ''; toast('Demande envoyée'); renderAmis();
};

$('new-session').onclick = $('new-session-2').onclick = async () => {
  const titre = prompt('Nom de la session ?', 'Session du soir'); if (!titre) return;
  const quand = prompt('Date et heure ?', 'ce soir 21h') || '';
  const room = 'https://meet.jit.si/puff-league-' + Math.random().toString(36).slice(2, 8);
  await sb.from('sessions').insert({ titre, quand, room, hote: ME.id });
  renderSessions(); document.querySelector('[data-tab="sessions"]').click();
};

const SYS = "Tu arbitres des tricks de puff. Tu vois des images d'une webcam. Tu réponds STRICTEMENT en JSON: {\"reussi\":true|false,\"confiance\":0-100,\"commentaire\":\"...\"}. Sois exigeant: si la figure n'est pas clairement visible, reussi=false. Commentaire en français, 12 mots max.";

async function openJudge(d) {
  currentDefi = d; verdict = null; frames = [];
  $('m-titre').textContent = d.titre;
  $('m-steps').innerHTML = `<li>${esc(d.regle)}</li>`;
  $('m-verdict').innerHTML = ''; $('m-save').disabled = true;
  $('modal').classList.remove('hide');
  document.body.style.overflow = 'hidden';
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640 } });
    $('cam').srcObject = stream; $('hud').textContent = 'caméra prête';
  } catch (err) { $('hud').textContent = 'caméra refusée'; }
}

function closeJudge() {
  $('modal').classList.add('hide');
  document.body.style.overflow = '';
  stream?.getTracks().forEach(t => t.stop()); stream = null;
}
$('m-close').onclick = closeJudge;

$('m-run').onclick = async () => {
  if (!stream) return toast('Pas de caméra');
  frames = []; verdict = null;
  const v = $('cam'), c = document.createElement('canvas');
  c.width = 480; c.height = 360;
  const ctx = c.getContext('2d');
  $('hud').textContent = 'analyse 0/6'; $('hud').classList.add('live');
  $('m-verdict').innerHTML = '';
  for (let i = 0; i < 6; i++) {
    ctx.drawImage(v, 0, 0, c.width, c.height);
    frames.push(c.toDataURL('image/jpeg', .6));
    $('hud').textContent = 'analyse ' + (i + 1) + '/6';
    await new Promise(r => setTimeout(r, 1800));
  }
  $('hud').textContent = 'le juge délibère...';
  try {
    const res = await fetch('https://api.venice.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + CFG.VENICE_KEY },
      body: JSON.stringify({
        model: CFG.VENICE_MODEL, temperature: .2,
        messages: [
          { role: 'system', content: SYS },
          { role: 'user', content: [
            { type: 'text', text: `Défi: ${currentDefi.titre}. Règle: ${currentDefi.regle}. Voici 6 images à 1,8 s d'intervalle, dans l'ordre.` },
            ...frames.map(f => ({ type: 'image_url', image_url: { url: f } }))
          ] }
        ]
      })
    });
    const data = await res.json();
    const j = JSON.parse((data.choices?.[0]?.message?.content || '{}').replace(/```json|```/g, '').trim());
    verdict = { reussi: !!j.reussi, confiance: j.confiance ?? 50, commentaire: j.commentaire || '' };
    $('m-verdict').innerHTML = `<div class="verdict ${verdict.reussi ? 'ok' : 'no'}"><b>${verdict.reussi ? 'Réussi' : 'Raté'}</b>${esc(verdict.commentaire)} <span class="mini">· confiance ${verdict.confiance}%</span></div>`;
    $('m-save').disabled = false;
    $('hud').textContent = 'verdict rendu'; $('hud').classList.remove('live');
    if (navigator.vibrate) navigator.vibrate(verdict.reussi ? 40 : [30, 60, 30]);
  } catch (err) {
    $('m-verdict').innerHTML = '<div class="verdict">Le juge n\'a pas répondu. Vérifie la clé API.</div>';
    $('hud').textContent = 'erreur'; $('hud').classList.remove('live');
  }
};

$('m-save').onclick = async () => {
  if (!verdict) return;
  await sb.from('validations').insert({
    defi: currentDefi.id, joueur: ME.id, juge: 'ia',
    verdict: verdict.reussi ? 'reussi' : 'rate', confiance: verdict.confiance, commentaire: verdict.commentaire
  });
  closeJudge(); toast(verdict.reussi ? 'Défi validé' : 'Défi raté'); refresh();
};

function manual(d) {
  const p = prompt('Pseudo du pote qui arbitre ?'); if (!p) return;
  const ok = confirm('Défi réussi ? OK = réussi, Annuler = raté');
  sb.from('validations').insert({ defi: d.id, joueur: ME.id, juge: 'pote', verdict: ok ? 'reussi' : 'rate', commentaire: 'arbitrage ' + p })
    .then(() => { toast('Verdict enregistré'); refresh(); });
}

boot();