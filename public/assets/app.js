(()=>{
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
document.documentElement.classList.add('js');
// Menu mobile
const b=$('.burger'), nav=$('#menu');
const menu=o=>{nav.classList.toggle('ouvert',o);b.setAttribute('aria-expanded',o)};
b.addEventListener('click',()=>menu(!nav.classList.contains('ouvert')));
nav.addEventListener('click',e=>{if(e.target.closest('a'))menu(false)});
addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
// Apparition au défilement
if('IntersectionObserver' in window){
  const io=new IntersectionObserver(l=>l.forEach(e=>{if(e.isIntersecting){e.target.classList.add('vu');io.unobserve(e.target)}}),{rootMargin:'0px 0px -40px'});
  $$('.argument,.carte,.calcul,.paire,.galerie figure,.frise li,.tuile,.types article').forEach(el=>{el.classList.add('revele');io.observe(el)});
}
// Questionnaire
const Q=$('#quiz');
if(Q&&Q.showModal){
  const {offres:O,promo}=JSON.parse($('#offres').textContent), corps=$('#quiz-corps'), {QUESTIONS,recommander}=Reco;
  let rep={}, etape=0;
  const eur=n=>n.toLocaleString('fr-FR')+' €';
  const el=(t,a={},...k)=>{const n=document.createElement(t);Object.entries(a).forEach(([x,v])=>n.setAttribute(x,v));n.append(...k);return n};
  const retour=()=>{const b=el('button',{type:'button',class:'lien'},'← Modifier ma réponse précédente');b.addEventListener('click',()=>{etape--;dessiner()});return b};
  function dessiner(){
    corps.textContent='';
    if(etape<QUESTIONS.length){
      const q=QUESTIONS[etape];
      const barre=el('progress',{max:QUESTIONS.length,value:etape+1,'aria-label':'Progression'});
      corps.append(el('p',{class:'surtitre'},`Question ${etape+1} sur ${QUESTIONS.length}`),barre,el('h2',{id:'quiz-titre',tabindex:'-1'},q.q));
      for(const [v,t] of q.r){const b=el('button',{type:'button',class:'choix','data-v':v,'aria-pressed':rep[q.id]===v},t);b.addEventListener('click',()=>{rep[q.id]=v;etape++;dessiner()});corps.append(b)}
      if(etape>0)corps.append(retour());
    }else{
      const {id,raison}=recommander(rep,O), mesure=()=>el('a',{class:'btn contour',href:'/collaboration?formule=surmesure#formulaire'},'Demander un abonnement sur mesure');
      if(id==='surmesure'){corps.append(el('p',{class:'surtitre'},'Ma recommandation'),el('h2',{id:'quiz-titre',tabindex:'-1','data-resultat':id},'Un abonnement sur mesure.'),el('p',{},raison),el('p',{class:'actions'},mesure()),retour());$('#quiz-titre').focus();return}
      const o=O[id], abo=o.type==='abonnement', m=abo?' HT /mois':' HT';
      const prix=el('p',{class:'prix'},eur(promo?o.decouverte:o.prix)+m);
      corps.append(el('p',{class:'surtitre'},'Ma recommandation'),
        el('h2',{id:'quiz-titre',tabindex:'-1','data-resultat':id},`Au regard de vos besoins, je vous recommande : ${o.nom}.`),prix);
      if(promo)corps.append(el('p',{class:'decouverte'},`Tarif découverte. Tarif habituel : ${eur(o.prix)}${m}`));
      corps.append(el('p',{},raison),el('ul',{class:'carres'},...o.inclus.map(i=>el('li',{},i))),
        el('p',{class:'actions'},el('a',{class:'btn contour',href:`/formules#formule-${id}`,'data-decouvrir':id},'Découvrir cette formule'),el('a',{class:'btn',href:`/collaboration?formule=${id}#formulaire`,'data-souscrire':id},'Souscrire à cette formule')),
        el('p',{},'Aucune formule ne vous correspond ? ',el('a',{href:'/collaboration?formule=surmesure#formulaire'},'Demandez un abonnement sur mesure.')),
        retour());
      const r=el('button',{type:'button',class:'lien'},'Recommencer');r.addEventListener('click',()=>{rep={};etape=0;dessiner()});corps.append(r);
    }
    $('#quiz-titre').focus();
  }
  $$('[data-quiz]').forEach(b=>b.addEventListener('click',()=>{rep={};etape=0;Q.showModal();dessiner()}));
  Q.addEventListener('click',e=>{if(e.target===Q||e.target.closest('[data-q=fermer]')||e.target.closest('a'))Q.close()});
}
// Galerie
const d=$('#visionneuse');
if(d&&d.showModal){
  const z=$$('.zoom'); let i=0,x=null;
  const voir=n=>{i=(n+z.length)%z.length;const t=z[i];$('img',d).src=t.dataset.grand;$('img',d).alt=$('img',t).alt;$('figcaption',d).textContent=t.dataset.legende};
  z.forEach((t,n)=>t.addEventListener('click',()=>{voir(n);d.showModal()}));
  d.addEventListener('click',e=>{const a=e.target.dataset.a;if(e.target===d||a==='fermer')d.close();if(a==='prec')voir(i-1);if(a==='suiv')voir(i+1)});
  d.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')voir(i-1);if(e.key==='ArrowRight')voir(i+1)});
  d.addEventListener('touchstart',e=>x=e.touches[0].clientX,{passive:true});
  d.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-x;if(Math.abs(dx)>50)voir(i+(dx<0?1:-1))});
}
// Formulaire guidé en trois étapes
const f=$('#formulaire'); if(!f)return;
const date=$('#champ-date'), retour=$('#retour'), bouton=$('button[type=submit]',f), suivant=$('#continuer'), precedent=$('#precedent'), etapes=$$('.etape',f);
const aujourdhui=new Date().toLocaleDateString('en-CA'); f.demarrage.min=aujourdhui; f.dateRdv.min=aujourdhui;
const prendreJeton=()=>document.body.dataset.apercu!==undefined?null:fetch('/api/contact').then(r=>r.json()).then(j=>{if(j.jeton)f.jeton.value=j.jeton}).catch(()=>{});
prendreJeton();
const majDate=()=>{const abo=$('[name=formule]:checked',f)?.dataset.type==='abonnement';date.hidden=!abo;f.demarrage.disabled=!abo};
let n=0;
const aller=(i,focus=true)=>{n=i;etapes.forEach((e,k)=>e.hidden=k!==i);precedent.hidden=i===0;suivant.hidden=i===etapes.length-1;bouton.hidden=!suivant.hidden;
  $('progress',f).value=i+1;$('#num-etape').textContent=`Étape ${i+1} sur ${etapes.length} · ${etapes[i].dataset.titre}`;if(focus)$('#num-etape').focus()};
const valide=e=>{const c=$$('input,select,textarea',e).find(c=>!c.checkValidity());if(c)c.reportValidity();return !c};
f.noValidate=true; $('.entete-etape',f).hidden=false;
f.addEventListener('change',e=>{if(e.target.name==='formule')majDate()});
const choisie=new URLSearchParams(location.search).get('formule');
const pre=$$('[name=formule]',f).find(r=>r.value===choisie); if(pre)pre.checked=true;
majDate(); aller(pre?1:0,false);
const choix=$('#choix-formule'), majChoix=()=>{const c=$('[name=formule]:checked',f);choix.hidden=!c||n===0;if(c)$('span',choix).textContent='Formule choisie : '+$('b',c.parentElement).textContent+'.'};
$('button',choix).addEventListener('click',()=>{aller(0);majChoix()});
f.addEventListener('click',e=>{if(e.target===suivant||e.target===precedent)majChoix()}); majChoix();
suivant.addEventListener('click',()=>{if(valide(etapes[n])){retour.textContent='';aller(n+1)}});
precedent.addEventListener('click',()=>aller(n-1));
const effacer=()=>{$$('.erreur',f).forEach(x=>x.remove());$$('[aria-invalid]',f).forEach(x=>x.removeAttribute('aria-invalid'))};
f.addEventListener('submit',async e=>{
  e.preventDefault();
  if(n<etapes.length-1){suivant.click();return}
  const k=etapes.findIndex(x=>$$('input,select,textarea',x).some(c=>!c.checkValidity()));
  if(k>=0){aller(k,false);valide(etapes[k]);return}
  effacer(); retour.textContent=''; retour.className=''; bouton.disabled=true; bouton.textContent='Envoi en cours…';
  try{
    if(document.body.dataset.apercu!==undefined) throw new Error('Aperçu : aucun message n’est envoyé. L’envoi fonctionne une fois le site installé chez un hébergeur.');
    if(!f.jeton.value){await prendreJeton();await new Promise(r=>setTimeout(r,3200))}
    const r=await fetch(f.getAttribute('action'),{method:'POST',body:new URLSearchParams(new FormData(f))});
    const j=await r.json();
    if(j.jeton) f.jeton.value=j.jeton;
    let premiere=-1;
    for(const [cle,m] of Object.entries(j.erreurs||{})){const c=$(`[name="${cle}"]`,f);if(!c)continue;c.setAttribute('aria-invalid','true');const s=document.createElement('span');s.className='erreur';s.textContent=m;($(`[data-champ="${cle}"]`,f)||c.closest('label')).append(s);
      const i=etapes.findIndex(x=>x.contains(c));if(premiere<0||i<premiere)premiere=i}
    if(premiere>=0)aller(premiere,false);
    if(j.ok){f.reset();f.jeton.value=j.jeton||'';majDate();aller(0,false);majChoix();retour.className='ok';retour.textContent='✓ '+j.message+' Je reprends contact avec vous pour confirmer les modalités.'+(j.confirmation?' Un e-mail de confirmation vient de vous être adressé.':'')}
    else retour.textContent=j.message;
  }catch(err){retour.textContent=err.message.startsWith('Aperçu')?err.message:'L’envoi a échoué. Vérifiez votre connexion et réessayez, ou contactez-moi directement par téléphone ou e-mail.'}
  bouton.disabled=false; bouton.textContent='Envoyer ma demande'; retour.focus();
});
})();
