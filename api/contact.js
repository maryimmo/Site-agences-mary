// Fonction serveur : reçoit le formulaire. Les clés restent dans les variables d'environnement Vercel.
import crypto from 'node:crypto';
import C from '../config.mjs';
import O, { MODES } from '../lib/offres.mjs';

const memoire = new Map(); // limite de débit de secours (propre à chaque instance)
// Mêmes noms de variables que sur le site leads immo. FORM_SECRET est facultatif : à défaut, il est dérivé de la clé Resend.
const secret = () => process.env.FORM_SECRET || crypto.createHash('sha256').update('formulaire:' + process.env.RESEND_API_KEY).digest('hex');
const hmac = v => crypto.createHmac('sha256', secret()).update(String(v)).digest('hex');
const jeton = () => { const t = Date.now(); return `${t}.${hmac(t)}`; };
function jetonOk(j) {
  const [t, m = ''] = String(j).split('.'), age = Date.now() - Number(t), a = hmac(t);
  return /^\d+$/.test(t) && m.length === a.length && crypto.timingSafeEqual(Buffer.from(m), Buffer.from(a)) && age >= 3000 && age <= 86400000;
}
function tropSouvent(cle, max) {
  const min = Date.now() - 3600000, l = (memoire.get(cle) || []).filter(t => t > min);
  if (l.length >= max) return true;
  l.push(Date.now()); memoire.set(cle, l); return false;
}
function supabase(chemin, options = {}) {
  const url = process.env.SUPABASE_URL, cle = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !cle) return null;
  const headers = { apikey: cle, 'Content-Type': 'application/json', ...options.headers };
  if (cle.startsWith('eyJ')) headers.Authorization = `Bearer ${cle}`;
  return fetch(`${url.replace(/\/$/, '')}/rest/v1/${chemin}`, { ...options, headers, signal: AbortSignal.timeout(6000) });
}
async function email(to, subject, text, replyTo) {
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST', signal: AbortSignal.timeout(8000),
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], subject, text, reply_to: replyTo }),
    });
    if (!r.ok) console.error('Resend', r.status, await r.text());
    return r.ok;
  } catch (e) { console.error('Resend', e.message); return false; }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const repondre = (code, message, extra = {}) => res.status(code).json({ ok: code === 200, message, ...extra });
  const secours = `Vous pouvez me joindre au ${C.telephone} ou à ${C.email}.`;
  if (!process.env.RESEND_API_KEY || !process.env.MAIL_FROM) {
    console.error('Variables RESEND_API_KEY ou MAIL_FROM manquantes');
    return repondre(500, `Le formulaire n’est pas encore configuré. ${secours}`);
  }
  if (req.method === 'GET') return repondre(200, '', { jeton: jeton() });
  if (req.method !== 'POST') return repondre(405, 'Méthode non autorisée.');
  try { if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) return repondre(403, 'Envoi refusé.'); }
  catch { return repondre(403, 'Envoi refusé.'); }

  let b; try { b = typeof req.body === 'string' ? Object.fromEntries(new URLSearchParams(req.body)) : req.body || {}; } catch { return repondre(400, 'Demande illisible.'); }
  const v = (k, max, multi = false) => typeof b[k] === 'string'
    ? b[k].replace(/\r\n/g, '\n').replace(multi ? /[^\P{C}\n\t]/gu : /\p{C}+/gu, multi ? '' : ' ').trim().slice(0, max) : '';
  if (v('site_web', 200)) return repondre(200, 'Votre demande a bien été envoyée.'); // piège à robots
  if (!jetonOk(v('jeton', 100))) return repondre(400, 'La page a expiré ou l’envoi a été trop rapide. Réessayez dans quelques secondes.', { jeton: jeton() });

  const d = { nom: v('nom', 100), agence: v('agence', 120), email: v('email', 160), telephone: v('telephone', 30), message: v('message', 3000, true) };
  const formule = v('formule', 20), offre = Object.hasOwn(O, formule) ? O[formule] : null;
  let demarrage = offre?.type === 'abonnement' || formule === 'surmesure' ? v('demarrage', 10) : '';
  const err = {}, lien = /https?:|www\.|[<>]/i;
  if (d.nom.length < 2 || lien.test(d.nom)) err.nom = 'Indiquez votre nom et votre prénom.';
  if (d.agence.length < 2 || lien.test(d.agence)) err.agence = 'Indiquez le nom de votre agence.';
  if (!/^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[^\s@<>(),;:"]{2,}$/.test(d.email)) err.email = 'Indiquez une adresse e-mail valide.';
  if (!/^\+?[\d .()-]{9,20}$/.test(d.telephone) || d.telephone.replace(/\D/g, '').length < 9) err.telephone = 'Indiquez un numéro de téléphone valide.';
  const lieu = v('lieu', 20);
  if (!Object.hasOwn(MODES, lieu)) err.lieu = 'Précisez le mode de réalisation.';
  if (!offre && !['conseil', 'surmesure'].includes(formule)) err.formule = 'Choisissez une formule.';
  if (demarrage) {
    const date = new Date(demarrage + 'T00:00:00Z');
    const aujourdhui = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());
    if (!/^\d{4}-\d{2}-\d{2}$/.test(demarrage) || isNaN(date) || date.toISOString().slice(0, 10) !== demarrage || demarrage < aujourdhui) err.demarrage = 'Choisissez une date à partir d’aujourd’hui.';
  }
  const modeContact = v('modeContact', 40), dateRdv = v('dateRdv', 10), creneau = v('creneau', 20);
  if (!['Un rendez-vous téléphonique', 'Un rendez-vous en personne'].includes(modeContact)) err.modeContact = 'Choisissez le type de rendez-vous.';
  if (dateRdv) {
    const date = new Date(dateRdv + 'T00:00:00Z');
    const jour = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateRdv) || isNaN(date) || date.toISOString().slice(0, 10) !== dateRdv || dateRdv < jour) err.dateRdv = 'Choisissez une date à partir d’aujourd’hui.';
  }
  if (creneau && !['Matin', 'Midi', 'Après-midi', 'Fin de journée'].includes(creneau)) err.creneau = 'Choisissez un horaire dans la liste.';
  if (v('consentement', 3) !== 'oui') err.consentement = 'Vous devez accepter la politique de confidentialité.';
  if (Object.keys(err).length) return repondre(422, 'Certains champs sont à corriger.', { erreurs: err });

  // Limite de débit : mémoire + registre Supabase s'il répond
  const ip = hmac(String(req.headers['x-forwarded-for'] || '').split(',')[0].trim());
  let trop = tropSouvent('ip:' + ip, 5) || tropSouvent('mail:' + d.email.toLowerCase(), 3);
  if (!trop) try {
    const depuis = new Date(Date.now() - 3600000).toISOString();
    const r = await supabase(`demandes?select=id&ip_hash=eq.${ip}&cree_le=gte.${depuis}&limit=5`);
    if (r?.ok) trop = (await r.json()).length >= 5;
  } catch (e) { console.error('Supabase', e.message); }
  if (trop) return repondre(429, `Trop d’envois en peu de temps. ${secours}`);

  const nomFormule = offre ? offre.nom : formule === 'surmesure' ? 'Abonnement sur mesure' : 'À définir ensemble';
  const fr = x => x ? x.split('-').reverse().join('/') : '';
  const dateFr = fr(demarrage);
  const rdv = `${modeContact}${dateRdv ? ', le ' + fr(dateRdv) : ''}${creneau ? ' (' + creneau.toLowerCase() + ')' : ''}`;
  const notif = await email(process.env.NOTIFY_EMAIL || process.env.MAIL_TO || C.email, `Demande — ${d.agence} — ${nomFormule}`,
    `Nouvelle demande depuis le site\n\nNom : ${d.nom}\nAgence : ${d.agence}\nE-mail : ${d.email}\nTéléphone : ${d.telephone}\nFormule : ${nomFormule}\n${dateFr ? `Démarrage souhaité : ${dateFr}\n` : ''}Réalisation : ${MODES[lieu]}\nRendez-vous souhaité : ${rdv}\nPolitique de confidentialité : acceptée\n\nBesoins :\n${d.message || '(aucun)'}\n\nRépondez à cet e-mail pour écrire directement au contact.\n`, d.email);

  try {
    const r = await supabase('demandes', { method: 'POST', headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ ...d, formule: nomFormule, demarrage: demarrage || null, mode_realisation: MODES[lieu], mode_contact: modeContact, date_souhaitee: dateRdv || null, creneau: creneau || null, ip_hash: ip, notification_envoyee: notif }) });
    if (r && !r.ok) console.error('Supabase', r.status, await r.text());
  } catch (e) { console.error('Supabase', e.message); }

  if (!notif) return repondre(502, `Votre demande n’a pas pu m’être transmise. ${secours}`);
  // L'accusé de réception ne reprend aucun texte libre (évite qu'on s'en serve pour envoyer du spam)
  const confirmation = await email(d.email, `Votre demande a bien été reçue — ${C.nom}`,
    `Bonjour,\n\nJ’ai bien reçu votre demande concernant : ${nomFormule}.\nJe reprends contact avec vous pour confirmer les modalités de collaboration et le démarrage de la prestation.\nAucun paiement n’est demandé en ligne : la facturation se fait directement, selon les modalités convenues.\n\n${C.nom}\n${C.telephone}\n${C.email}\n\nSi vous n’êtes pas à l’origine de cette demande, ignorez ce message.\n`, C.email);
  return repondre(200, 'Votre demande a bien été envoyée.', { confirmation, jeton: jeton() });
}
