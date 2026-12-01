(function(){
  const KEY='puffleague_v2';
  const TRICKS=[
    {id:'t1',nom:"Le french inhale",lvl:'deb',pts:3,regle:"La vapeur descend en cascade de la bouche vers le nez.",etapes:["Garde la vapeur en bouche","Entrouvre et pousse avec la langue","Aspire par le nez en même temps","La cascade doit être continue"],video:"https://www.youtube.com/watch?v=MCwhfgr4ofA"},
    {id:'t2',nom:"Le ghost inhale",lvl:'deb',pts:3,regle:"Un nuage rond recraché puis réaspiré d'un coup sec.",etapes:["Remplis la bouche","Recrache un nuage rond","Réaspire immédiatement","Le nuage disparaît d'un geste"],video:"https://www.youtube.com/watch?v=_MuWULy7vK4"},
    {id:'t3',nom:"Le dragon",lvl:'deb',pts:2,regle:"La vapeur sort par la bouche et le nez en même temps.",etapes:["Garde la vapeur en bouche","Expire par le nez en ouvrant la bouche","Les deux flux sortent ensemble"],video:"https://www.youtube.com/watch?v=2p69chVc9qY"},
    {id:'t4',nom:"L'anneau",lvl:'int',pts:4,regle:"Un anneau net qui tient deux secondes.",etapes:["Lèvres en O serrées","Poussée de gorge, pas des poumons","Coup sec et court","Vapeur dense obligatoire"],video:"https://vaping360.com/learn/vape-tricks-smoke-rings-os/"},
    {id:'t5',nom:"Les doubles anneaux",lvl:'ava',pts:5,regle:"Deux anneaux successifs, sans temps mort.",etapes:["Maîtrise l'anneau simple","Deux poussées courtes","Même pression sur les deux"],video:"https://www.youtube.com/watch?v=2p69chVc9qY"},
    {id:'t6',nom:"Le snap inhale",lvl:'int',pts:3,regle:"Nuage claqué vers le haut en colonne.",etapes:["Recrache une boule","Aspire sec en levant le menton","Le nuage remonte"],video:"https://www.youtube.com/watch?v=2p69chVc9qY"},
    {id:'t7',nom:"Le bane",lvl:'ava',pts:4,regle:"La vapeur s'écoule vers le bas.",etapes:["Tête penchée, vapeur en bouche","Ouvre la bouche et laisse tomber","Pousse à peine"],video:"https://www.youtube.com/watch?v=0N9ZlV89cu8"},
    {id:'t8',nom:"Le cheerio",lvl:'ava',pts:5,regle:"Anneau minuscule qui traverse une paille.",etapes:["Trou de la taille d'une pièce","Impulsion très courte","Vise droit"],video:"https://vaping360.com/learn/vape-tricks-smoke-rings-os/"}
  ];
  const PRESETS=[
    {t:"Le record de taff",d:"Le plus de taff d'affilée, filmé en entier.",p:5},
    {t:"Le nuage",d:"Le plus gros nuage de la soirée, en une prise.",p:3},
    {t:"Sans tousser",d:"10 taff sans tousser.",p:3},
    {t:"La dégustation",d:"Faire deviner le goût à l'aveugle.",p:2},
    {t:"Le relais",d:"Passer la puff en moins de 3 secondes.",p:1},
    {t:"Le duel",d:"1 contre 1 sur un défi tiré au sort.",p:4}
  ];
  let S=load(), lvl='all', q='';

  function load(){
    let s={puffs:[],defis:[],vals:[],sessions:[],amis:[],counters:{}};
    try{const r=localStorage.getItem(KEY);if(r)s=Object.assign(s,JSON.parse(r));}catch(e){}
    if(!s.defis.length)s.defis=PRESETS.map((d,i)=>({id:'d'+i,...d,preset:true}));
    return s;
  }
  function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}
  function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function score(id){return S.vals.filter(v=>v.puff===id).reduce((a,v)=>a+(S.defis.find(d=>d.id===v.defi)?.p||0),0);}
  function toast(m){const t=document.getElementById('toast');t.textContent=m;t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('on'),2200);}

  function renderTricks(){
    const el=document.getElementById('tricks');
    const list=TRICKS.filter(t=>(lvl==='all'||t.lvl===lvl)&&(!q||(t.nom+t.regle).toLowerCase().includes(q)));
    if(!list.length){el.innerHTML='<div class="empty">Aucun trick pour cette recherche.</div>';return;}
    el.innerHTML=list.map(t=>'<article class="card"><div class="head"><h3>'+esc(t.nom)+'</h3><span class="lvl '+t.lvl+'">'+({deb:'débutant',int:'inter',ava:'avancé'}[t.lvl])+' · '+t.pts+' pts</span></div>'+
      '<p class="desc">'+esc(t.regle)+'</p><ol class="steps">'+t.etapes.map(e=>'<li>'+esc(e)+'</li>').join('')+'</ol>'+
      '<div class="links"><a class="lk" href="'+t.video+'" target="_blank" rel="noopener">Voir la démo</a><span class="spacer"></span><button class="btn" data-launch="'+t.id+'">Lancer</button></div></article>').join('');
  }
  function renderPuffs(){
    const el=document.getElementById('puffs');
    if(!S.puffs.length){el.innerHTML='<div class="empty">Aucune fiche. Ajoute la première.</div>';return;}
    const best=[...S.puffs].sort((a,b)=>score(b.id)-score(a.id))[0];
    el.innerHTML=S.puffs.map(p=>{
      const sc=score(p.id),n=S.vals.filter(v=>v.puff===p.id).length;
      return '<article class="card puff"><div class="ph">'+(p.photo?'<img src="'+p.photo+'" alt="">':'pas de photo')+'</div><div class="body"><div class="nm"><span>'+esc(p.pseudo)+'</span>'+(p.id===best.id&&sc>0?'<span class="badge">leader</span>':'')+'</div>'+
        '<div class="mini">'+esc(p.modele)+'</div><div class="mini">'+esc(p.taff||0)+' taff / session</div><div class="mini"><b class="pts">'+sc+' pts</b> · '+n+' défi'+(n>1?'s':'')+'</div>'+
        (p.sig?'<div class="mini" style="margin-top:4px">« '+esc(p.sig)+' »</div>':'')+'<div class="links"><button class="btn ghost" data-del="'+p.id+'" style="padding:5px 10px;font-size:11px">Supprimer</button></div></div></article>';
    }).join('');
  }
  function renderDefis(){
    const el=document.getElementById('defis');
    const opts=S.puffs.map(p=>'<option value="'+p.id+'">'+esc(p.pseudo)+'</option>').join('');
    if(!S.defis.length){el.innerHTML='<div class="empty">Aucun défi.</div>';return;}
    el.innerHTML=S.defis.map(d=>{
      const done=S.vals.filter(v=>v.defi===d.id);
      return '<div class="card defi"><div class="head"><div><h3>'+esc(d.t)+'</h3><p class="desc">'+esc(d.d)+'</p>'+(d.video?'<a class="lk" href="'+d.video+'" target="_blank" rel="noopener">voir la démo</a>':'')+'</div><span class="pts">'+d.p+' pts</span></div>'+
        '<div class="foot"><select data-who="'+d.id+'"'+(S.puffs.length?'':' disabled')+'>'+(S.puffs.length?opts:'<option>ajoute une puff</option>')+'</select><button class="btn" data-val="'+d.id+'"'+(S.puffs.length?'':' disabled')+'>Valider</button>'+(d.preset?'':'<button class="btn ghost" data-rmd="'+d.id+'">×</button>')+'</div>'+
        (done.length?'<div class="ok">Réussi par '+done.map(v=>esc(S.puffs.find(p=>p.id===v.puff)?.pseudo||'?')).join(', ')+'</div>':'')+'</div>';
    }).join('');
  }
  function renderRank(){
    const el=document.getElementById('rank');
    if(!S.puffs.length){el.innerHTML='<div class="empty">Rien à classer.</div>';return;}
    el.innerHTML=[...S.puffs].map(p=>({p,s:score(p.id)})).sort((a,b)=>b.s-a.s)
      .map((x,i)=>'<div class="rank"><span class="pos">'+String(i+1).padStart(2,'0')+'</span><span class="nm">'+esc(x.p.pseudo)+'</span><span class="sc">'+x.s+'</span></div>').join('');
  }
  function renderSessions(){
    const el=document.getElementById('sessions');
    if(!S.sessions.length){el.innerHTML='<div class="empty">Aucune session. Crée la première.</div>';document.getElementById('hdr-room').textContent='aucune session';return;}
    el.innerHTML=S.sessions.map(s=>'<div class="card defi"><div class="head"><div><h3>'+esc(s.titre)+'</h3><p class="desc">'+esc(s.date||'date libre')+' · '+s.tricks.length+' trick(s)</p></div></div>'+
      '<div class="mini" style="margin-top:8px">'+s.tricks.map(id=>esc(TRICKS.find(t=>t.id===id)?.nom||'?')).join(' · ')+'</div>'+
      '<div class="links"><a class="btn" href="'+s.room+'" target="_blank" rel="noopener" style="text-decoration:none">Rejoindre</a><button class="btn ghost" data-copy="'+s.room+'">Copier le lien</button><button class="btn ghost" data-rms="'+s.id+'">×</button></div></div>').join('');
    document.getElementById('hdr-room').textContent=S.sessions.length+' session(s)';
  }
  function renderAmis(){
    const el=document.getElementById('amis');
    if(!S.amis.length){el.innerHTML='<div class="empty">Personne encore.</div>';return;}
    el.innerHTML=S.amis.map(a=>'<div class="card defi"><div class="head"><h3>'+esc(a.pseudo)+'</h3><span class="lvl '+(a.ok?'deb':'int')+'">'+(a.ok?'ami':'en attente')+'</span></div>'+
      '<div class="links">'+(a.ok?'':'<button class="btn" data-acc="'+a.id+'">Accepter</button>')+'<button class="btn ghost" data-rma="'+a.id+'">×</button></div></div>').join('');
  }
  function renderStats(){
    document.getElementById('s-puffs').textContent=S.puffs.length;
    document.getElementById('s-defis').textContent=S.vals.length;
    document.getElementById('s-tricks').textContent=TRICKS.length;
  }
  function renderAll(){renderTricks();renderPuffs();renderDefis();renderRank();renderSessions();renderAmis();renderStats();save();}

  document.querySelectorAll('nav.tabs button').forEach(b=>b.onclick=()=>{
    document.querySelectorAll('nav.tabs button').forEach(x=>x.classList.toggle('on',x===b));
    ['tricks','puffs','defis','classement','sessions','amis'].forEach(t=>document.getElementById('p-'+t).classList.toggle('hide',t!==b.dataset.tab));
  });
  document.querySelectorAll('.chip').forEach(c=>c.onclick=()=>{
    document.querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x===c));lvl=c.dataset.lvl;renderTricks();
  });
  document.getElementById('q').oninput=e=>{q=e.target.value.toLowerCase();renderTricks();};

  document.getElementById('tricks').onclick=e=>{
    const b=e.target.closest('[data-launch]');if(!b)return;
    const t=TRICKS.find(x=>x.id===b.dataset.launch);
    S.defis.push({id:'d'+Date.now(),t:t.nom,d:t.regle,p:t.pts,video:t.video,fromTrick:t.id});
    S.counters[t.id]=(S.counters[t.id]||0)+1;renderAll();toast('Défi lancé : '+t.nom);
  };
  document.getElementById('defis').onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.val){
      const sel=document.querySelector('select[data-who="'+b.dataset.val+'"]');if(!sel.value)return;
      if(S.vals.some(v=>v.defi===b.dataset.val&&v.puff===sel.value)){toast('Déjà validé par ce joueur');return;}
      S.vals.push({defi:b.dataset.val,puff:sel.value,at:Date.now()});renderAll();toast('Défi validé');
    }
    if(b.dataset.rmd){S.defis=S.defis.filter(d=>d.id!==b.dataset.rmd);S.vals=S.vals.filter(v=>v.defi!==b.dataset.rmd);renderAll();}
  };
  document.getElementById('puffs').onclick=e=>{
    const b=e.target.closest('[data-del]');if(!b)return;
    S.puffs=S.puffs.filter(p=>p.id!==b.dataset.del);S.vals=S.vals.filter(v=>v.puff!==b.dataset.del);renderAll();
  };
  document.getElementById('sessions').onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.copy){navigator.clipboard?.writeText(b.dataset.copy);toast('Lien copié');}
    if(b.dataset.rms){S.sessions=S.sessions.filter(s=>s.id!==b.dataset.rms);renderAll();}
  };
  document.getElementById('amis').onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.acc){const a=S.amis.find(x=>x.id===b.dataset.acc);a.ok=true;renderAll();toast('Ami ajouté');}
    if(b.dataset.rma){S.amis=S.amis.filter(a=>a.id!==b.dataset.rma);renderAll();}
  };

  function newSession(){
    const titre=prompt('Nom de la session ?','Session du soir');if(!titre)return;
    const date=prompt('Date et heure ?','ce soir 21h')||'';
    const dispo=TRICKS.map((t,i)=>(i+1)+'. '+t.nom).join('\n');
    const choix=prompt('Numéros des tricks imposés, séparés par des virgules :\n\n'+dispo,'1,3');
    const tricks=(choix||'').split(',').map(x=>TRICKS[+x.trim()-1]).filter(Boolean).map(t=>t.id);
    const room='https://meet.jit.si/puff-league-'+Math.random().toString(36).slice(2,8);
    S.sessions.unshift({id:'s'+Date.now(),titre,date,tricks,room});
    renderAll();document.querySelector('[data-tab="sessions"]').click();toast('Session créée');
  }
  document.getElementById('new-session').onclick=newSession;
  document.getElementById('new-session-2').onclick=newSession;

  document.getElementById('add').onclick=()=>{
    const pseudo=document.getElementById('f-pseudo').value.trim();
    const modele=document.getElementById('f-modele').value.trim();
    if(!pseudo||!modele){toast('Pseudo et modèle obligatoires');return;}
    const p={id:'p'+Date.now(),pseudo,modele,taff:document.getElementById('f-taff').value||'0',sig:document.getElementById('f-sig').value.trim(),photo:''};
    const f=document.getElementById('f-photo').files[0];
    const push=()=>{S.puffs.push(p);renderAll();['f-pseudo','f-modele','f-taff','f-sig','f-photo'].forEach(i=>document.getElementById(i).value='');toast('Fiche publiée');};
    if(f){const r=new FileReader();r.onload=e=>{const img=new Image();img.onload=()=>{
      const c=document.createElement('canvas'),k=Math.min(1,420/Math.max(img.width,img.height));
      c.width=img.width*k;c.height=img.height*k;c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      p.photo=c.toDataURL('image/jpeg',.75);push();};img.src=e.target.result;};r.readAsDataURL(f);}else push();
  };
  document.getElementById('add-defi').onclick=()=>{
    const t=document.getElementById('d-titre').value.trim();if(!t)return;
    S.defis.push({id:'d'+Date.now(),t,d:document.getElementById('d-desc').value.trim()||'règle libre',p:+document.getElementById('d-pts').value});
    document.getElementById('d-titre').value='';document.getElementById('d-desc').value='';renderAll();toast('Défi créé');
  };
  document.getElementById('add-ami').onclick=()=>{
    const v=document.getElementById('f-ami').value.trim();if(!v)return;
    S.amis.push({id:'a'+Date.now(),pseudo:v,ok:false});document.getElementById('f-ami').value='';renderAll();toast('Invitation envoyée');
  };

  renderAll();
})();