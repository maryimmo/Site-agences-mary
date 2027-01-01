// Génère les pages du site dans public/ à partir de config.mjs et lib/offres.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import C from '../config.mjs';
import O, { OPTIONS, CONDITIONS, MODES } from '../lib/offres.mjs';

const P = fileURLToPath(new URL('../public/', import.meta.url));
const h = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = n => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: n % 1 ? 2 : 0, minimumFractionDigits: n % 1 ? 2 : 0 }).format(n) + '\u00a0€';
const telLien = 'tel:+33' + C.telephone.replace(/\D/g, '').slice(1);
const promo = C.offreDecouverte, une = C.miseEnAvant, base = C.urlSite.replace(/\/$/, '');
const legal = (k, l) => C[k] ? h(C[k]) : `<mark>[à compléter : ${l}]</mark>`;
const complet = ['urlSite', 'statut', 'siret', 'adresse', 'hebergeurInfos'].every(k => C[k]);

function taille(n) { // dimensions d'un fichier WebP
  const b = fs.readFileSync(P + `assets/img/${n}.webp`), t = b.toString('ascii', 12, 16);
  if (t === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (t === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
  return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
}
function image(n, alt, prioritaire = false) {
  const [l, ht] = taille(n), [ls] = taille(n + '-s');
  return `<img src="/assets/img/${n}.webp" srcset="/assets/img/${n}-s.webp ${ls}w, /assets/img/${n}.webp ${l}w" sizes="(max-width:760px) 100vw, 50vw" width="${l}" height="${ht}" alt="${h(alt)}" ${prioritaire ? 'fetchpriority="high"' : 'loading="lazy"'}>`;
}
const zoom = (n, alt, legende, etiquette = '') => `<figure><button type="button" class="zoom" data-grand="/assets/img/${n}.webp" data-legende="${h(legende)}">${image(n, alt)}${etiquette ? `<span class="etiquette">${etiquette}</span>` : ''}</button><figcaption>${h(legende)}</figcaption></figure>`;

function carte(id) {
  const o = O[id], abo = o.type === 'abonnement', top = id === une, mois = abo ? '<small> HT/mois</small>' : '<small> HT</small>';
  const prix = promo
    ? `<p class="prix">${eur(o.decouverte)}${mois}</p><p class="decouverte">Tarif découverte</p><p class="normal">Tarif habituel : ${eur(o.prix)} HT${abo ? ' / mois' : ''}</p>`
    : `<p class="prix">${eur(o.prix)}${mois}</p>`;
  const p = promo ? o.decouverte : o.prix;
  const unite = !abo ? '' : `<p class="unite">${o.biens === 4 ? `Prix moyen de ${eur(p / 4)} HT par bien si les quatre places sont utilisées` : `Prix moyen de ${eur(p / 10)} HT par bien si les 10 places sont utilisées`}${promo ? ' (tarif découverte)' : ''}</p>`;
  return `<article class="carte${top ? ' une' : ''}" id="formule-${id}">${top && C.badge ? `<p class="badge">${h(C.badge)}</p>` : ''}<h4>${h(o.nom)}</h4><p class="pour">${h(o.pour)}</p>${prix}${unite}${o.texte ? `<p class="pour">${h(o.texte)}</p>` : ''}<ul>${o.inclus.map(i => `<li>${h(i)}</li>`).join('')}</ul><p class="note">${h(o.note)}</p><a class="btn ${top ? 'clair' : 'contour'}" href="/collaboration?formule=${id}#formulaire">${abo ? 'Souscrire à cette formule' : 'Choisir cette formule'}</a></article>`;
}
function calcul() {
  if (une !== 'essentiel') return '';
  const k = promo ? 'decouverte' : 'prix';
  return `<div class="calcul"><h3>Pourquoi l’Essentiel ? Le calcul pour 4 biens dans le mois</h3><table><tbody>
  <tr><th scope="row">4 Starter Pack à l’unité</th><td>${eur(4 * O.starter[k])}</td></tr>
  <tr><th scope="row">2 Starter et 2 Complet à l’unité</th><td>${eur(2 * O.starter[k] + 2 * O.complet[k])}</td></tr>
  <tr class="total"><th scope="row">Abonnement Essentiel</th><td>${eur(O.essentiel[k])}</td></tr>
  </tbody></table><p>Montants HT${promo ? ', au tarif découverte' : ''}. L’abonnement ajoute la livraison prioritaire et 15 % de remise sur les options.</p></div>`;
}
const liste = (titre, id, lignes) => `<div class="calcul reglement" id="${id}"><h3>${titre}</h3><table><tbody>${lignes.map(([a, b]) => `<tr><th scope="row">${h(a)}</th><td>${h(b)}</td></tr>`).join('')}</tbody></table></div>`;
const deplacement = `<div class="calcul transparence" id="deplacement"><h3>Des tarifs transparents, sans surprise</h3><p>Les tarifs indiqués comprennent une réalisation à distance, sur la base des photos et d’un plan coté transmis par l’agence.</p><p>Vous ne disposez pas de plan ou souhaitez que je réalise moi-même les relevés sur place ? Une intervention avec déplacement est possible :</p><ul class="carres"><li><strong>+30 € HT</strong> sur Clermont-Ferrand.</li><li><strong>Sur devis</strong> en dehors de Clermont-Ferrand, selon la distance, communiqué avant confirmation de l’intervention.</li></ul><p>Le forfait comprend la visite du bien, la prise de photos et les relevés de dimensions nécessaires à la réalisation du projet.</p></div>`;
const surMesure = `<div class="bloc-quiz" id="sur-mesure"><h2>Aucune formule ne vous correspond ?</h2><p>Créons un abonnement sur mesure, adapté au volume de biens et aux valorisations nécessaires à votre agence, et plus avantageux que de fonctionner à la mission.</p><a class="btn clair" href="/collaboration?formule=surmesure#formulaire">Demander un abonnement sur mesure</a></div>`;

const icone = d => `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const RUBRIQUES = [
  ['qui-suis-je', 'À propos', 'À propos', 'Mon approche et mon parcours', icone('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>')],
  ['professionnelle-ou-ia', 'Mon expertise', 'Mon expertise', 'Comprendre la différence', icone('<path d="M4 20l11-11 3 3L7 23zM13 11l3 3M18 2v4M16 4h4M7 3v4M5 5h4"/>')],
  ['processus', 'Comment ça marche ?', 'Comment ça marche ?', 'Comment ça fonctionne', icone('<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/><path d="M6.5 10v5.5a2 2 0 0 0 2 2H14"/>')],
  ['biens', 'Pour quels biens ?', 'Pour quels biens ?', 'Les biens concernés', icone('<path d="M3 11l9-8 9 8M5 10v11h14V10M10 21v-6h4v6"/>')],
  ['realisations', 'Réalisations', 'Réalisations', 'Avant / après et projections', icone('<rect x="3" y="7" width="14" height="14" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12M3 17l4-4 6 6"/><circle cx="12" cy="11" r="1"/>')],
  ['formules', 'Tarifs', 'Formules et tarifs', 'Les offres disponibles', icone('<path d="M3 4v7l10 10 8-8L11 3H4z"/><circle cx="7.5" cy="7.5" r="1"/>')],
  ['abonnements', 'Abonnements', 'Fonctionnement des abonnements', 'Quota, facturation, engagement', icone('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>')],
];
const entete = (sur, titre, chapo) => `<div class="titre-page"><p class="surtitre">${sur}</p><h1>${titre}</h1>${chapo ? `<p class="chapo">${chapo}</p>` : ''}</div>`;
const suite = (href, texte) => `<section class="bloc suite-page"><a class="btn" href="${href}">${texte} →</a> <a class="btn contour" href="/">Retour à l’accueil</a></section>`;
const blocQuiz = `<div class="bloc-quiz"><h2>Quelle formule est faite pour vous ?</h2><p>Trois questions suffisent pour identifier la solution adaptée à votre agence.</p><button type="button" class="btn clair" data-quiz>Comparer les formules →</button></div>`;

const accueil = `
<section class="hero">
  <div class="hero-texte">
    <p class="surtitre">Pour les agences immobilières</p>
    <h1>Valorisez vos mandats. <em>Faites la différence.</em></h1>
    <p class="chapo">J’accompagne les agences immobilières dans la valorisation de leurs mandats grâce à des projections 3D réalistes, qui permettent aux acquéreurs de mieux se projeter et aux annonces de gagner en attractivité.</p>
    <p class="actions"><a class="btn" href="/realisations">Découvrir les réalisations</a> <a class="btn contour" href="/formules">Découvrir les formules</a></p>
  </div>
  <div class="hero-visuel"><figure>${image('sejour-ouvert', 'Projection d’un séjour ouvert sur cuisine, mur terracotta et canapé clair', true)}</figure><span class="forme f1" aria-hidden="true"></span><span class="forme f2" aria-hidden="true"></span></div>
</section>
<section class="bloc apercu-av">
  <h2>Avant / après</h2>
  <div class="paire"><figure>${image('cuisine-avant', 'Cuisine d’origine en bois')}<span class="etiquette">Avant</span></figure><figure>${image('cuisine-apres', 'Projection : cuisine blanche ouverte avec îlot')}<span class="etiquette">Après</span></figure></div>
  <div class="paire"><figure>${image('chambre-avant', 'Pièce vide avec sol usé')}<span class="etiquette">Avant</span></figure><figure>${image('chambre-apres', 'Projection : chambre avec espace dressing')}<span class="etiquette">Après</span></figure></div>
  <p class="mentions">Les visuels « après » sont des projections 3D, et non des photographies de travaux réalisés.</p>
  <p class="actions centre"><a class="btn" href="/realisations">Découvrir les réalisations</a></p>
</section>
<section class="bloc fonce service">
  <h2>Plus qu’une image : un service</h2>
  <p class="grand">Votre agence travaille main dans la main avec une décoratrice d’intérieur.</p>
  <p>Un accompagnement humain et personnalisé à mettre en avant auprès de vos vendeurs : un levier supplémentaire pour vos prises de mandat en exclusivité.</p>
  <ul class="carres"><li>Un accompagnement possible sur place</li><li>Des projections réajustées selon les goûts de l’acquéreur, pour l’aider à se décider</li><li>Un relais jusqu’après la remise des clés, que je gère directement</li></ul>
  <p class="actions"><a class="btn clair" href="/processus#apres">Voir mon accompagnement</a></p>
</section>
<section class="bloc benefices">
  <h2>Ce que votre agence y gagne</h2>
  <ul class="carres"><li>Valoriser les biens vides ou difficiles à vendre</li><li>Aider les acquéreurs à se projeter</li><li>Rendre vos annonces plus attractives</li><li>Vous différencier des autres agences</li><li>Appuyer vos prises de mandat en exclusivité</li><li>Gagner du temps grâce à une prestation externalisée</li></ul>
  <p class="actions"><a class="btn" href="/formules">Découvrir les formules</a></p>
</section>
<section class="bloc rubriques">
  <h2>Explorez mes rubriques</h2>
  <div class="tuiles">${RUBRIQUES.map(([u, , t, d, i]) => `<a class="tuile" href="/${u}">${i}<strong>${t}</strong><span>${d}</span></a>`).join('')}</div>
  ${blocQuiz}
  <a class="tuile large-tuile" href="/collaboration"><strong>Débutons notre collaboration</strong><span>Un projet, une question ou une envie de partenariat ?</span><em>Me contacter / Souscrire →</em></a>
</section>`;

const qui = `${entete('À propos', C.nom, 'Conseillère en immobilier et décoratrice d’intérieur à Clermont-Ferrand.')}
<section class="bloc apropos">
  <img src="/assets/img/mary.webp" width="972" height="1215" alt="Portrait de ${h(C.nom)}">
  <div>
    <h3>Mon parcours</h3><p>Conseillère en immobilier et diplômée en décoration d’intérieur, j’ai naturellement associé mes deux domaines de prédilection pour proposer des projections 3D adaptées aux biens immobiliers.</p><p>Aujourd’hui, je mets cette double compétence au service des agences pour les aider à révéler le potentiel de leurs mandats.</p>
    <h3>Mon activité</h3><p>Mon objectif est simple : aider les professionnels de l’immobilier à mieux valoriser leurs biens, faciliter la projection des acquéreurs et donner davantage d’impact à leurs annonces.</p>
    <h3>Ma vision</h3><p>Une belle image, c’est bien. Une projection réfléchie, cohérente et adaptée au bien, c’est encore mieux.</p><p>C’est cette attention aux détails et cet accompagnement personnalisé que je souhaite apporter à chaque projet.</p>
  </div>
</section>
<section class="bloc"><h2>Mon approche</h2><div class="grille deux-cartes">${[
  'Révéler le potentiel des espaces grâce à des aménagements réfléchis.',
  'Faciliter la projection des acquéreurs avec des visuels réalistes et attractifs.',
  'Proposer un accompagnement personnalisé adapté aux particularités de chaque bien.',
  'Aller plus loin que le simple visuel avec des conseils, des références et des alternatives adaptées au budget.',
].map((t, i) => `<div class="argument"><b>${i + 1}.</b><p>${t}</p></div>`).join('')}</div>
</section>
<section class="bloc fonce conclusion"><p>Au plaisir de collaborer avec vous et de donner une nouvelle dimension à vos mandats !</p></section>${suite('/professionnelle-ou-ia', 'Découvrir mon expertise')}`;

const ia = `${entete('Mon expertise', 'Pourquoi faire appel à une professionnelle plutôt qu’à une simple génération IA ?', 'L’intelligence artificielle produit rapidement des images. Je vous propose une véritable réflexion sur l’aménagement et la valorisation du bien.')}
<section class="bloc">
  <h2>Ce que j’apporte</h2>
  <div class="grille trois">${[
    ['Les volumes', 'Des visuels qui respectent l’architecture du bien.'],
    ['La cohérence', 'Un aménagement réfléchi pour l’espace réel.'],
    ['Les circulations', 'Des passages qui fonctionnent au quotidien.'],
    ['Le bien existant', 'Ses caractéristiques, ses contraintes et son potentiel.'],
    ['La cible d’acquéreurs', 'Une décoration adaptée au marché immobilier.'],
    ['La personnalisation', 'Des conseils et des ajustements selon votre cahier des charges.'],
  ].map(([t, d], i) => `<div class="argument"><b>${i + 1}.</b><h3>${t}</h3><p>${d}</p></div>`).join('')}</div>
</section>
<section class="bloc fonce"><p class="grand">Seul, en quelques minutes, vous obtenez une image. Ensemble, on s’occupe de ce qu’il y a après.</p></section>${suite('/processus', 'Comment ça marche ?')}`;

const processus = `${entete('Comment ça marche ?', 'Simple et rapide pour votre agence', 'Vous transmettez les photos, le plan coté et les informations nécessaires. Je prends ensuite en charge la conception et la réalisation de vos projections 3D.')}
<section class="bloc"><ol class="frise">${[
  ['Prise de contact', 'Nous définissons vos besoins et la formule adaptée.'],
  ['Transmission du bien', 'À distance : vous me transmettez photos, plan coté et informations utiles. Sur place : je réalise les photos et les relevés, en supplément.'],
  ['Stratégie de valorisation', 'Je propose un aménagement et une décoration optimisés pour chaque espace.'],
  ['Mise en scène digitale', 'Je produis des images réalistes HD.'],
  ['Livraison', 'Vous recevez des visuels prêts à diffuser : sous 4 jours ouvrés (Starter), sous 7 jours ouvrés (Complet), sous 5 jours ouvrés avec un abonnement.'],
].map(([t, d]) => `<li><h3>${t}</h3><p>${d}</p></li>`).join('')}</ol>
<div class="calcul" id="apres"><h3>Et après la projection ?</h3><p>Ma prestation est une valorisation, mais aussi un service. Je peux accompagner l’acquéreur plus loin :</p><ul class="carres"><li><strong>Sur place</strong>, pour un échange humain et personnalisé.</li><li><strong>S’il hésite</strong>, je réagence la projection selon ses goûts pour l’aider à se décider.</li><li><strong>Si la projection lui plaît</strong>, je le suis même après la remise des clés : plan d’aménagement, références de mobilier, de matériaux et de couleurs, alternatives selon le budget et conseils personnalisés.</li></ul><p><strong>Je prends le relais</strong> : votre agence n’a pas ce suivi à gérer.</p></div>${deplacement}</section>${suite('/biens', 'Pour quels biens ?')}`;

const TYPES = [
  ['chambre-avant', 'Appartement ou maison vide', 'Donner des repères de volume et d’usage.'],
  ['cuisine-avant', 'Appartement ou maison à rénover', 'Montrer le potentiel avant les travaux.'],
  ['salon-cheminee', 'Décoration vieillissante', 'Proposer une ambiance actuelle.'],
  ['chambre-apres', 'Mauvaise distribution', 'Repenser les espaces et les circulations.'],
  ['salon-ocre', 'Logement difficile à valoriser', 'Renouveler sa présentation.'],
];
const biens = `${entete('Pour quels biens ?', 'Des biens à révéler', 'Pour la vente comme pour la location.')}
<section class="bloc"><div class="grille trois">${TYPES.map(([, t, d]) => `<article class="argument"><h3>${t}</h3><p>${d}</p></article>`).join('')}</div>
<div class="bloc-quiz"><h2>Un doute sur le potentiel d’un bien ?</h2><p>Envoyez-moi quelques photos et nous verrons ensemble ce qu’il est possible de faire.</p><a class="btn clair" href="mailto:${h(C.email)}?subject=${encodeURIComponent('Photos d’un bien à étudier')}">Envoyer mes photos par e-mail</a></div></section>

${suite('/realisations', 'Voir les réalisations')}`;

const realisations = `${entete('Réalisations', 'Avant / après', 'Projets et projections.')}
<section id="realisations" class="bloc">
  
  <p>Touchez une image pour l’agrandir.</p>
  <article class="projet">
    <h3>Maison familiale de 78 m² : de « à vendre » à une offre acceptée</h3>
    <ol class="recit">
      <li><b>Le problème initial</b> Gros besoin de rénovation.</li>
      <li><b>La projection proposée</b> En accord avec le client : un îlot central et une pièce ouverte.</li>
      <li><b>Les choix d’aménagement</b> Une cuisine blanche ouverte avec îlot, du parquet, des espaces valorisés et délimités.</li>
      <li><b>Le bénéfice</b> Suite à cette projection, le client qui hésitait s’est positionné et a fait une offre, qui a été acceptée. Il a ensuite reçu un dossier déco complet et personnalisé.</li>
    </ol>
    <div class="paire">${zoom('cuisine-avant','Cuisine d’origine en bois avec carrelage mural','Cuisine — avant','Avant')+zoom('cuisine-apres','Projection : cuisine blanche ouverte avec îlot et parquet','Cuisine — projection','Après')}</div>
  </article>
  <article class="projet">
    <h3>Création d’une chambre avec espace dressing</h3>
    <ol class="recit">
      <li><b>Le problème initial</b> Pièce vide, froide, pas en très bon état.</li>
      <li><b>La projection proposée</b> Une chambre avec espace dressing.</li>
      <li><b>Les choix d’aménagement</b> Un claustra en bois sépare le couchage du dressing, des couleurs chaudes.</li>
      <li><b>Le bénéfice</b> L’acquéreur visualise tout de suite ce que la pièce peut devenir.</li>
    </ol>
    <div class="paire">${zoom('chambre-avant','Pièce vide avec sol usé et fenêtre','Chambre — avant','Avant')+zoom('chambre-apres','Projection : chambre avec claustra bois et dressing','Chambre avec dressing — projection','Après')}</div>
  </article>
  ${[['sam','Séjour et salle à manger'],['sdb','Salle de bains'],['bureau','Chambre avec coin bureau']].map(([n, t]) => `<article class="projet"><h3>${t}</h3><div class="paire">${zoom(n+'-avant', t+' avant', t+' — avant', 'Avant')+zoom(n+'-apres', 'Projection : '+t.toLowerCase(), t+' — projection', 'Après')}</div></article>`).join('\n  ')}
  <h3>Autres projections</h3>
  <div class="galerie">
    ${zoom('cuisine-terracotta','Cuisine avec plan en marbre, suspensions noires et niches terracotta','Cuisine avec niches terracotta')}
    ${zoom('salon-cheminee','Séjour vert pâle avec cheminée et canapés crème','Séjour avec cheminée')}
    ${zoom('salon-ocre','Salon avec canapé ocre et papier peint forêt','Salon au canapé ocre')}
    ${zoom('sejour-ouvert','Séjour ouvert avec cuisine et mur terracotta','Séjour ouvert sur la cuisine')}
  </div>
  <p class="mentions">Les visuels « après » sont des projections 3D d’aménagement, et non des photographies de travaux réalisés.</p>
</section>

<dialog id="visionneuse" aria-label="Image agrandie">
  <button type="button" data-a="fermer" aria-label="Fermer">✕</button>
  <figure><img alt=""><figcaption></figcaption></figure>
  <div><button type="button" data-a="prec">← Précédent</button><button type="button" data-a="suiv">Suivant →</button></div>
</dialog>
${suite('/formules', 'Voir les formules')}`;

const non = '<span class="non" aria-label="Non inclus">—</span>', oui = t => `<span class="oui" aria-label="Inclus">✓</span>${t ? `<small>${t}</small>` : ''}`;
function tableau() {
  const ids = ['starter', 'complet', 'essentiel', 'premium'], cls = id => id === une ? ' class="une"' : '';
  const prix = id => { const o = O[id], m = o.type === 'abonnement' ? 'HT/mois' : 'HT';
    return `<strong>${eur(promo ? o.decouverte : o.prix)}</strong><small>${m}</small>${promo ? `<small>Habituel : ${eur(o.prix)}</small>` : ''}`; };
  const ligne = (t, v) => `<tr><th scope="row">${t}</th>${v.map((x, i) => `<td${cls(ids[i])}>${x}</td>`).join('')}</tr>`;
  const large = (t, x) => `<tr><th scope="row">${t}</th><td colspan="4">${x}</td></tr>`;
  const groupe = t => `<tr class="groupe"><th colspan="5" scope="colgroup">${t}</th></tr>`;
  return `<section class="bloc" id="tableau"><h2>Tableau comparatif</h2>
  <div class="defile"><table class="comparatif">
  <thead><tr><td></td>${ids.map(id => `<th scope="col"${cls(id)}>${id === une && C.badge ? '<span class="reco" aria-label="' + h(C.badge) + '">★</span>' : ''}${h(O[id].nom.replace(/^Abonnement | Pack$|^Pack /g, ''))}</th>`).join('')}</tr></thead>
  <tbody>${ligne(promo ? 'Tarif découverte' : 'Tarif', ids.map(prix))}
  ${groupe('Contenu des prestations')}
  ${ligne('Nombre de biens', ['1', '1', '4 par mois', '10 max. par mois'])}
  ${ligne('Pièces à valoriser', ['Studio ou 2 max.', '3 et plus', 'Selon le pack', 'Selon le pack'])}
  ${ligne('Plan 3D meublé', [oui(), oui(), oui('par bien'), oui('par bien')])}
  ${ligne('Images de présentation haute définition', ['3', '5', '5 par bien', '5 par bien'])}
  ${ligne('Aménagement optimisé', [oui(), oui(), oui(), oui()])}
  ${ligne('Comparaison avant / après', ['Offerte sur demande', 'Offerte sur demande', 'Offerte sur demande', 'Offerte sur demande'])}
  ${groupe('Délais et livraison')}
  ${ligne('Livraison (jours ouvrés)', ['4 jours', '7 jours', '5 jours', '5 jours'])}
  ${large('Mode de réalisation', 'À distance : sans supplément<br>Sur place à Clermont-Ferrand : +30 € HT<br>Ailleurs : sur devis')}
  ${groupe('Avantages des abonnements')}
  ${ligne('Choix libre du type de prestation pour chaque bien', [non, non, oui(), oui()])}
  ${ligne('Pack Complet inclus', [non, non, '2 par mois', '5 par mois'])}
  ${ligne('Livraison prioritaire', [non, non, oui(), oui()])}
  ${ligne('15 % de remise sur les options', [non, non, oui(), oui()])}
  ${ligne('Engagement initial', [non, non, '3 mois', '3 mois'])}
  ${groupe('Options, en supplément (HT)')}
  ${OPTIONS.map(([t, p]) => large(t, p)).join('')}
  </tbody>
  <tfoot><tr><td></td>${ids.map(id => `<td${cls(id)}><a class="btn ${id === une ? 'clair' : 'contour'}" href="/collaboration?formule=${id}#formulaire" aria-label="Choisir ${h(O[id].nom)}">Choisir</a></td>`).join('')}</tr></tfoot>
  </table></div>
  <p class="mentions">★ ${h(C.badge)}. Tarifs HT, TVA applicable en sus si assujettie.</p>
  <p class="actions centre"><button type="button" class="btn" data-quiz>Je ne sais pas quelle formule choisir</button></p></section>`;
}

const pageFormules = `${entete('Formules et tarifs', 'Choisissez selon votre volume de biens', 'Forfaits ponctuels et abonnements mensuels.')}
<section id="formules" class="bloc">
    <p class="actions haut"><button type="button" class="btn" data-quiz>Comparer les formules</button> <a class="btn contour" href="#tableau">Voir le tableau comparatif</a></p>
  ${promo?'<p class="bandeau"><strong>Tarif découverte.</strong> Les tarifs habituels sont indiqués sur chaque formule.</p>':''}
  <h3 class="famille">Prestations ponctuelles <span>pour valoriser des biens occasionnellement</span></h3>
  <div class="grille deux-cartes">${carte('starter')+carte('complet')}</div>
  <h3 class="famille">Abonnements mensuels <span>pour intégrer la valorisation 3D à votre activité</span></h3>
  <div class="grille deux-cartes">${carte('essentiel')+carte('premium')}</div>
  <p class="mentions">Les prix moyens par bien sont calculés lorsque toutes les places mensuelles sont utilisées.</p>
  ${calcul()}
  ${deplacement}
  ${surMesure}
  <p class="mentions">Aucun paiement en ligne : la facturation est faite sur facture, après confirmation des modalités avec votre agence.</p>
</section>

${tableau()}<section class="bloc">${liste('Conditions', 'conditions', CONDITIONS)}</section>${suite('/abonnements', 'Fonctionnement des abonnements')}`;

const abonnements = `${entete('Abonnements', 'Fonctionnement des abonnements', 'Les abonnements sont établis sur une base mensuelle et donnent accès à un nombre défini de réalisations par mois, selon la formule choisie.')}
<section class="bloc regles">
  <h2>Utilisation du quota mensuel</h2>
  <ul class="carres"><li>Le quota de réalisations est renouvelé automatiquement à chaque nouvelle période de facturation.</li><li>Les réalisations non utilisées au cours d’un mois ne sont ni remboursables, ni reportables sur le mois suivant.</li><li>Le nombre de réalisations incluses constitue une capacité mensuelle réservée à l’agence, indépendamment du volume de biens effectivement transmis.</li></ul>
  <h2>Dépassement du forfait</h2>
  <p>Toute réalisation supplémentaire, au-delà du quota prévu dans l’abonnement, fera l’objet d’une facturation complémentaire selon les tarifs hors forfait en vigueur, après validation par l’agence.</p>
  <h2>Engagement de réalisation</h2>
  <p>Les biens transmis dans le cadre de l’abonnement sont pris en charge dans les délais convenus. En cas d’impossibilité imputable au prestataire de finaliser une réalisation pendant la période concernée, celle-ci fera l’objet d’un report prioritaire sur la période suivante.</p>
  <h2>Facturation</h2>
  <p>Les abonnements sont facturés mensuellement et payables en début de période, afin de garantir la disponibilité du service et la capacité de production réservée à l’agence.</p>
</section>${suite('/collaboration', 'Débutons notre collaboration')}`;

const collaboration = `${entete('Contact et souscription', 'Débutons notre collaboration', 'Choisissez une formule et transmettez-moi votre demande, sans paiement en ligne.')}
<section id="demande" class="bloc demande">
  <div>
        <h2>Comment ça se passe</h2>
    <ol class="suite"><li>Vous envoyez votre demande.</li><li>Je vous recontacte pour confirmer les modalités et le démarrage.</li><li>Je vous adresse la facture selon ce qui est convenu.</li></ol>
    <p>Envoyer ce formulaire ne déclenche aucun paiement.</p>
    <p>Réalisation à distance sans supplément. Déplacement à Clermont-Ferrand : +30 € HT ; ailleurs, sur devis.</p>
    <p>Abonnements : engagement initial de 3 mois, facturation mensuelle en début de période. <a href="/formules#conditions">Voir les conditions</a>. Tarifs HT, TVA applicable en sus si assujettie.</p>
    <p class="direct"><a href="${telLien}">${h(C.telephone)}</a><br><a href="mailto:${h(C.email)}">${h(C.email)}</a></p>
  </div>
  <form id="formulaire" method="post" action="/api/contact" accept-charset="utf-8">
    <input type="hidden" name="jeton" value="">
    <noscript><p class="large">Activez JavaScript pour utiliser ce formulaire, ou écrivez à ${h(C.email)}.</p></noscript>
    <p class="piege" aria-hidden="true"><label>Ne pas remplir <input name="site_web" tabindex="-1" autocomplete="off"></label></p>
    <p class="large choix" id="choix-formule" hidden><span></span> <button type="button" class="lien">Modifier</button></p>
    <div class="large entete-etape" hidden><progress max="3" value="1" aria-label="Progression"></progress><p class="surtitre" id="num-etape" tabindex="-1"></p></div>
    <fieldset class="large etape" data-titre="Votre formule">
      <p class="large legende">Formule souhaitée *</p>
      <div class="large puces" data-champ="formule">${[...Object.entries(O).map(([id, o]) => [id, o.type, o.nom, `${eur(promo ? o.decouverte : o.prix)} HT${o.type === 'abonnement' ? ' /mois' : ''}`]), ['surmesure', 'abonnement', 'Abonnement sur mesure', 'adapté à votre volume'], ['conseil', '', 'Je ne sais pas encore', 'ou autre demande']]
        .map(([id, type, nom, sous]) => `<label class="puce"><input type="radio" name="formule" value="${id}" data-type="${type}" required><span><b>${h(nom)}</b><i>${sous}</i></span></label>`).join('')}</div>
      <label class="large" id="champ-date">Date de démarrage souhaitée (abonnements, facultatif)<input type="date" name="demarrage"></label>
    </fieldset>
    <fieldset class="large etape" data-titre="Votre agence">
      <label>Nom et prénom *<input name="nom" required minlength="2" maxlength="100" autocomplete="name"></label>
      <label>Nom de l’agence immobilière *<input name="agence" required minlength="2" maxlength="120" autocomplete="organization"></label>
      <label>Adresse e-mail professionnelle *<input type="email" name="email" required maxlength="160" autocomplete="email"></label>
      <label>Numéro de téléphone *<input type="tel" name="telephone" required maxlength="20" autocomplete="tel" pattern="\\+?[0-9 .\\(\\)\\-]{9,20}"></label>
    </fieldset>
    <fieldset class="large etape" data-titre="Notre échange">
      <p class="large legende">Vous souhaitez *</p>
      <div class="large puces" data-champ="modeContact">${['Un rendez-vous téléphonique', 'Un rendez-vous en personne'].map(m => `<label class="puce"><input type="radio" name="modeContact" value="${m}" required><span><b>${m}</b></span></label>`).join('')}</div>
      <label>Date souhaitée (facultatif)<input type="date" name="dateRdv"></label>
      <label>Horaire souhaité (facultatif)<select name="creneau"><option value="">Choisir…</option><option>Matin</option><option>Midi</option><option>Après-midi</option><option>Fin de journée</option></select></label>
      <p class="large note-rdv">Ces choix sont vos préférences : je reviens vers vous pour confirmer le créneau ou vous en proposer un autre.</p>
      <label class="large">Informations complémentaires ou besoins spécifiques<textarea name="message" rows="4" maxlength="3000"></textarea></label>
      <label class="large coche"><input type="checkbox" name="consentement" value="oui" required><span>J’accepte la <a href="/confidentialite" target="_blank" rel="noopener">politique de confidentialité</a>. *</span></label>
    </fieldset>
    <div class="large"><div class="actions"><button type="button" class="btn contour" id="precedent" hidden>← Retour</button><button type="button" class="btn" id="continuer" hidden>Continuer</button><button class="btn" type="submit">Envoyer ma demande</button></div><p id="retour" role="status" aria-live="polite" tabindex="-1"></p></div>
  </form>
</section>

`;

const quiz = `<dialog id="quiz" aria-labelledby="quiz-titre"><button type="button" class="fermer" data-q="fermer" aria-label="Fermer">✕</button><div id="quiz-corps"></div></dialog>
<script type="application/json" id="offres">${JSON.stringify({ offres: O, promo }).replace(/</g, '\\u003c')}</script>`;

function page(fichier, titre, desc, corps, noindex = false) {
  const url = base ? base + (fichier === 'index' ? '/' : '/' + fichier) : '';
  fs.writeFileSync(P + fichier + '.html', `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${h(titre)}</title>
<meta name="description" content="${h(desc)}">
${!complet || noindex ? '<meta name="robots" content="noindex">' : ''}
${url ? `<link rel="canonical" href="${h(url)}"><meta property="og:url" content="${h(url)}"><meta property="og:image" content="${h(base)}/assets/img/partage.jpg">` : ''}
<meta property="og:type" content="website"><meta property="og:locale" content="fr_FR">
<meta property="og:title" content="${h(titre)}"><meta property="og:description" content="${h(desc)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#55692d">
<link rel="icon" href="/assets/img/icone.png">
<link rel="stylesheet" href="/assets/style.css">
<script src="/assets/reco.js" defer></script>
<script src="/assets/app.js" defer></script>
</head>
<body>
<a class="evitement" href="#contenu">Aller au contenu</a>
<header class="entete">
  <a class="marque" href="/"><strong>${h(C.nom)}</strong><span>Valorisation immobilière digitale</span></a>
  <button class="burger" aria-expanded="false" aria-controls="menu">Menu</button>
  <nav id="menu" aria-label="Navigation principale">
    ${RUBRIQUES.map(([u, c]) => `<a href="/${u}"${fichier === u ? ' aria-current="page"' : ''}>${c}</a>`).join('')}<a class="btn" href="/collaboration">Collaborer</a>
  </nav>
</header>
<main id="contenu">
${corps}
</main>
${quiz}
<footer class="pied">
  <p><strong>${h(C.nom)}</strong><br>Décoratrice d’intérieur spécialisée en valorisation digitale<br>Clermont-Ferrand</p>
  <p><a href="${telLien}">${h(C.telephone)}</a><br><a href="mailto:${h(C.email)}">${h(C.email)}</a></p>
  <p><a href="/mentions-legales">Mentions légales</a><br><a href="/confidentialite">Politique de confidentialité</a></p>
</footer>
</body>
</html>`);
}
export const PAGES = [
  ['index', `Valorisation immobilière digitale pour agences | ${C.nom}`, 'Plans 3D meublés et visuels HD pour les agences immobilières, à la mission ou par abonnement, à Clermont-Ferrand et à distance.', accueil],
  ['qui-suis-je', `Qui suis-je ? | ${C.nom}`, 'Conseillère en immobilier et décoratrice d’intérieur à Clermont-Ferrand.', qui],
  ['professionnelle-ou-ia', `Professionnelle ou IA ? | ${C.nom}`, 'La valeur d’une prestation accompagnée pour valoriser un bien immobilier.', ia],
  ['processus', `Processus de collaboration | ${C.nom}`, 'Les étapes d’une prestation de valorisation immobilière, de la transmission à la livraison.', processus],
  ['biens', `Pour quel type de bien ? | ${C.nom}`, 'Appartements, maisons, biens vides ou à rénover : les biens concernés.', biens],
  ['realisations', `Réalisations avant / après | ${C.nom}`, 'Projections 3D et comparatifs avant / après.', realisations],
  ['formules', `Formules et tarifs pour agences | ${C.nom}`, 'Forfaits ponctuels et abonnements mensuels, tableau comparatif et recommandation.', pageFormules],
  ['abonnements', `Fonctionnement des abonnements | ${C.nom}`, 'Quota mensuel, dépassement du forfait, engagement de réalisation et facturation.', abonnements],
  ['collaboration', `Débutons notre collaboration | ${C.nom}`, 'Contact et souscription pour les agences immobilières, sans paiement en ligne.', collaboration],
];
for (const p of PAGES) page(...p);
page('merci', `Demande envoyée | ${C.nom}`, 'Confirmation de votre demande.', `<div class="page"><h1>Merci, votre demande est envoyée</h1><p>Je reprends contact avec vous pour confirmer les modalités et le démarrage.</p><p><a class="btn" href="/">Retour au site</a></p></div>`, true);
page('404', `Page introuvable | ${C.nom}`, 'Page introuvable.', `<div class="page"><h1>Page introuvable</h1><p><a class="btn" href="/">Retour à l’accueil</a></p></div>`, true);
page('mentions-legales', `Mentions légales | ${C.nom}`, 'Mentions légales du site.', `<div class="page"><h1>Mentions légales</h1>
<h2>Éditrice du site</h2><p>${h(C.nom)}<br>${legal('statut', 'statut juridique')}<br>SIRET : ${legal('siret', 'SIRET')}<br>Adresse : ${legal('adresse', 'adresse professionnelle')}<br>Téléphone : ${h(C.telephone)}<br>E-mail : ${h(C.email)}<br>Directrice de la publication : ${h(C.nom)}</p>
<h2>Hébergement</h2><p>${legal('hebergeur', 'hébergeur')}<br>${legal('hebergeurInfos', 'adresse et contact de l’hébergeur')}</p>
<h2>Propriété intellectuelle</h2><p>Les textes et visuels de ce site ne peuvent être reproduits sans autorisation écrite. Les marques et logos visibles sur certains visuels appartiennent à leurs propriétaires.</p></div>`);
page('confidentialite', `Politique de confidentialité | ${C.nom}`, 'Traitement des données personnelles.', `<div class="page"><h1>Politique de confidentialité</h1>
<h2>Responsable du traitement</h2><p>${h(C.nom)}, ${legal('adresse', 'adresse professionnelle')} — ${h(C.email)}</p>
<h2>Données collectées</h2><p>Nom et prénom, agence, e-mail, téléphone, formule souhaitée, préférences de rendez-vous, date de démarrage et informations que vous saisissez. Les champs marqués * sont nécessaires pour vous répondre.</p>
<h2>Finalité et base légale</h2><p>Répondre à votre demande et préparer une collaboration (mesures précontractuelles, article 6.1.b du RGPD, et intérêt légitime à répondre aux professionnels). La protection contre les envois automatisés repose sur l’intérêt légitime.</p>
<h2>Destinataires et sous-traitants</h2><p>${h(C.nom)}, et ses prestataires techniques : Vercel (hébergement), Resend (envoi des e-mails), Supabase (registre des demandes) et son fournisseur de messagerie. Certains sont établis aux États-Unis : les transferts hors de l’Union européenne sont encadrés par les garanties contractuelles de ces fournisseurs. Vos données ne sont ni vendues ni louées.</p>
<h2>Durée de conservation</h2><p>${h(C.conservation)}. Les documents de facturation suivent les durées légales.</p>
<h2>Vos droits</h2><p>Accès, rectification, effacement, limitation, opposition et portabilité : écrivez à ${h(C.email)}. Vous pouvez aussi saisir la CNIL (cnil.fr).</p>
<h2>Cookies</h2><p>Ce site ne dépose aucun cookie et n’utilise aucun outil de mesure d’audience.</p></div>`);
fs.writeFileSync(P + 'robots.txt', 'User-agent: *\nDisallow: /api/\n' + (base ? `Sitemap: ${base}/sitemap.xml\n` : ''));
fs.writeFileSync(P + 'sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + (base ? [...PAGES.map(p => p[0] === 'index' ? '/' : '/' + p[0]), '/mentions-legales', '/confidentialite'].map(p => `<url><loc>${h(base + p)}</loc></url>`).join('') : '') + '</urlset>');
console.log('Pages générées.' + (complet ? '' : ' ATTENTION : mentions légales ou domaine à compléter (site non indexé).'));
