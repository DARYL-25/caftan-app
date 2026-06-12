/* ============================================================
   Utilitaires : dates, formats, images, ICS, emails
   ============================================================ */

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

/* ---------- Indicatifs téléphoniques (Suisse, France, Maroc en tête) ---------- */

const INDICATIFS = [
  ['Suisse', '+41'], ['France', '+33'], ['Maroc', '+212'],
  ['Afghanistan', '+93'], ['Afrique du Sud', '+27'], ['Albanie', '+355'], ['Algérie', '+213'],
  ['Allemagne', '+49'], ['Andorre', '+376'], ['Angola', '+244'], ['Antigua-et-Barbuda', '+1268'],
  ['Arabie saoudite', '+966'], ['Argentine', '+54'], ['Arménie', '+374'], ['Australie', '+61'],
  ['Autriche', '+43'], ['Azerbaïdjan', '+994'], ['Bahamas', '+1242'], ['Bahreïn', '+973'],
  ['Bangladesh', '+880'], ['Barbade', '+1246'], ['Belgique', '+32'], ['Belize', '+501'],
  ['Bénin', '+229'], ['Bhoutan', '+975'], ['Biélorussie', '+375'], ['Birmanie (Myanmar)', '+95'],
  ['Bolivie', '+591'], ['Bosnie-Herzégovine', '+387'], ['Botswana', '+267'], ['Brésil', '+55'],
  ['Brunei', '+673'], ['Bulgarie', '+359'], ['Burkina Faso', '+226'], ['Burundi', '+257'],
  ['Cambodge', '+855'], ['Cameroun', '+237'], ['Canada', '+1'], ['Cap-Vert', '+238'],
  ['Chili', '+56'], ['Chine', '+86'], ['Chypre', '+357'], ['Colombie', '+57'],
  ['Comores', '+269'], ['Congo (Brazzaville)', '+242'], ['Congo (RDC)', '+243'],
  ['Corée du Nord', '+850'], ['Corée du Sud', '+82'], ['Costa Rica', '+506'],
  ["Côte d'Ivoire", '+225'], ['Croatie', '+385'], ['Cuba', '+53'], ['Danemark', '+45'],
  ['Djibouti', '+253'], ['Dominique', '+1767'], ['Égypte', '+20'], ['Émirats arabes unis', '+971'],
  ['Équateur', '+593'], ['Érythrée', '+291'], ['Espagne', '+34'], ['Estonie', '+372'],
  ['Eswatini', '+268'], ['États-Unis', '+1'], ['Éthiopie', '+251'], ['Fidji', '+679'],
  ['Finlande', '+358'], ['Gabon', '+241'], ['Gambie', '+220'], ['Géorgie', '+995'],
  ['Ghana', '+233'], ['Grèce', '+30'], ['Grenade', '+1473'], ['Guatemala', '+502'],
  ['Guinée', '+224'], ['Guinée équatoriale', '+240'], ['Guinée-Bissau', '+245'],
  ['Guyana', '+592'], ['Haïti', '+509'], ['Honduras', '+504'], ['Hong Kong', '+852'],
  ['Hongrie', '+36'], ['Îles Marshall', '+692'], ['Îles Salomon', '+677'], ['Inde', '+91'],
  ['Indonésie', '+62'], ['Irak', '+964'], ['Iran', '+98'], ['Irlande', '+353'],
  ['Islande', '+354'], ['Israël', '+972'], ['Italie', '+39'], ['Jamaïque', '+1876'],
  ['Japon', '+81'], ['Jordanie', '+962'], ['Kazakhstan', '+7'], ['Kenya', '+254'],
  ['Kirghizistan', '+996'], ['Kiribati', '+686'], ['Kosovo', '+383'], ['Koweït', '+965'],
  ['Laos', '+856'], ['Lesotho', '+266'], ['Lettonie', '+371'], ['Liban', '+961'],
  ['Liberia', '+231'], ['Libye', '+218'], ['Liechtenstein', '+423'], ['Lituanie', '+370'],
  ['Luxembourg', '+352'], ['Macao', '+853'], ['Macédoine du Nord', '+389'],
  ['Madagascar', '+261'], ['Malaisie', '+60'], ['Malawi', '+265'], ['Maldives', '+960'],
  ['Mali', '+223'], ['Malte', '+356'], ['Maurice', '+230'], ['Mauritanie', '+222'],
  ['Mexique', '+52'], ['Micronésie', '+691'], ['Moldavie', '+373'], ['Monaco', '+377'],
  ['Mongolie', '+976'], ['Monténégro', '+382'], ['Mozambique', '+258'], ['Namibie', '+264'],
  ['Nauru', '+674'], ['Népal', '+977'], ['Nicaragua', '+505'], ['Niger', '+227'],
  ['Nigeria', '+234'], ['Norvège', '+47'], ['Nouvelle-Zélande', '+64'], ['Oman', '+968'],
  ['Ouganda', '+256'], ['Ouzbékistan', '+998'], ['Pakistan', '+92'], ['Palaos', '+680'],
  ['Palestine', '+970'], ['Panama', '+507'], ['Papouasie-Nouvelle-Guinée', '+675'],
  ['Paraguay', '+595'], ['Pays-Bas', '+31'], ['Pérou', '+51'], ['Philippines', '+63'],
  ['Pologne', '+48'], ['Portugal', '+351'], ['Qatar', '+974'],
  ['République centrafricaine', '+236'], ['République dominicaine', '+1809'],
  ['République tchèque', '+420'], ['Roumanie', '+40'], ['Royaume-Uni', '+44'],
  ['Russie', '+7'], ['Rwanda', '+250'], ['Saint-Kitts-et-Nevis', '+1869'],
  ['Saint-Marin', '+378'], ['Saint-Vincent-et-les-Grenadines', '+1784'],
  ['Sainte-Lucie', '+1758'], ['Salvador', '+503'], ['Samoa', '+685'],
  ['São Tomé-et-Príncipe', '+239'], ['Sénégal', '+221'], ['Serbie', '+381'],
  ['Seychelles', '+248'], ['Sierra Leone', '+232'], ['Singapour', '+65'],
  ['Slovaquie', '+421'], ['Slovénie', '+386'], ['Somalie', '+252'], ['Soudan', '+249'],
  ['Soudan du Sud', '+211'], ['Sri Lanka', '+94'], ['Suède', '+46'], ['Suriname', '+597'],
  ['Syrie', '+963'], ['Tadjikistan', '+992'], ['Taïwan', '+886'], ['Tanzanie', '+255'],
  ['Tchad', '+235'], ['Thaïlande', '+66'], ['Timor oriental', '+670'], ['Togo', '+228'],
  ['Tonga', '+676'], ['Trinité-et-Tobago', '+1868'], ['Tunisie', '+216'],
  ['Turkménistan', '+993'], ['Turquie', '+90'], ['Tuvalu', '+688'], ['Ukraine', '+380'],
  ['Uruguay', '+598'], ['Vanuatu', '+678'], ['Vatican', '+379'], ['Venezuela', '+58'],
  ['Vietnam', '+84'], ['Yémen', '+967'], ['Zambie', '+260'], ['Zimbabwe', '+263']
];

function telComplet(c) {
  if (!c.telephone) return '';
  return (c.indicatif ? c.indicatif + ' ' : '') + c.telephone;
}

function telHref(c) {
  return ((c.indicatif || '') + (c.telephone || '')).replace(/[\s.-]/g, '');
}

function todayISO() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function dateFromISO(iso) {
  return new Date(iso + 'T00:00:00');
}

function fmtDate(iso, opts) {
  if (!iso) return '—';
  return dateFromISO(iso).toLocaleDateString('fr-FR', opts || { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

function fmtDateShort(iso) {
  if (!iso) return '—';
  return dateFromISO(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

function daysUntil(iso) {
  if (!iso) return null;
  const a = dateFromISO(todayISO()).getTime();
  const b = dateFromISO(iso).getTime();
  return Math.round((b - a) / 86400000);
}

function fmtMoney(n, devise) {
  const v = Number(n) || 0;
  try {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: devise || 'EUR', maximumFractionDigits: 2 }).format(v);
  } catch (e) {
    return v.toFixed(2) + ' ' + (devise || '');
  }
}

function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function escapeAttr(s) { return escapeHtml(s); }

/* ---------- Statut d'une réservation (dérivé des dates) ---------- */

function resaStatut(r) {
  if (r.annulee) return { code: 'annulee', label: 'Annulée', cls: 'grey' };
  const d = daysUntil(r.dateRecuperation);
  const dr = daysUntil(r.dateRetour || r.dateRecuperation);
  if (d === null) return { code: 'avenir', label: 'À venir', cls: 'gold' };
  if (d > 0) return { code: 'avenir', label: 'À venir', cls: 'gold' };
  if (dr >= 0) return { code: 'encours', label: 'En cours', cls: 'blue' };
  return { code: 'terminee', label: 'Terminée', cls: 'green' };
}

/* La caution ne compte jamais dans le "déjà payé" ni le "reste à payer" */
function totalPaye(r) {
  return (r.paiements || [])
    .filter(p => p.motif !== 'Caution')
    .filter(p => (p.devise || r.devise) === r.devise)
    .reduce((s, p) => s + (Number(p.montant) || 0), 0);
}

function resteAPayer(r) {
  return Math.max(0, (Number(r.montantTotal) || 0) - totalPaye(r));
}

/* ---------- Compression d'images (caméra / galerie) ---------- */

function compressImage(file, maxDim = 1500, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const k = maxDim / Math.max(width, height);
        width = Math.round(width * k);
        height = Math.round(height * k);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d').drawImage(img, 0, 0, width, height);
      canvas.toBlob(b => b ? resolve(b) : reject(new Error('compression échouée')), 'image/jpeg', quality);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image illisible')); };
    img.src = url;
  });
}

/* ---------- Export ICS (calendrier iPhone) ---------- */

function icsEscape(s) {
  return String(s == null ? '' : s)
    .replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

function icsDate(iso) {
  return iso.replace(/-/g, '');
}

function icsAlarms(jours) {
  return (jours || []).map(j =>
    'BEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:Rappel\r\nTRIGGER:-P' + j + 'D\r\nEND:VALARM\r\n'
  ).join('');
}

function buildICS(events, rappelsJours) {
  let out = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//CaftanLocation//FR\r\nCALSCALE:GREGORIAN\r\nMETHOD:PUBLISH\r\n';
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  for (const ev of events) {
    out += 'BEGIN:VEVENT\r\n';
    out += 'UID:' + ev.uid + '@caftan-location\r\n';
    out += 'DTSTAMP:' + stamp + '\r\n';
    if (ev.heure) {
      out += 'DTSTART:' + icsDate(ev.date) + 'T' + ev.heure.replace(':', '') + '00\r\n';
    } else {
      out += 'DTSTART;VALUE=DATE:' + icsDate(ev.date) + '\r\n';
    }
    out += 'SUMMARY:' + icsEscape(ev.titre) + '\r\n';
    if (ev.description) out += 'DESCRIPTION:' + icsEscape(ev.description) + '\r\n';
    if (ev.alarmes) out += icsAlarms(rappelsJours);
    out += 'END:VEVENT\r\n';
  }
  out += 'END:VCALENDAR\r\n';
  return out;
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime || 'text/plain' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}

/* ---------- Modèles d'emails ---------- */

function fillTemplate(tpl, vars) {
  let out = String(tpl || '');
  for (const k of Object.keys(vars)) {
    out = out.split('{' + k + '}').join(vars[k]);
  }
  return out;
}

function emailVars(client, resa, settings) {
  const acompte = resa.acompte || {};
  let acompteTxt = '—';
  if (acompte.montant) {
    acompteTxt = fmtMoney(acompte.montant, resa.devise) + (acompte.fait ? ' (versé)' : ' (à verser)');
  }
  const caution = resa.caution || {};
  let cautionTxt = '—';
  if (caution.montant) {
    cautionTxt = fmtMoney(caution.montant, resa.devise) +
      (caution.rendue ? ' (rendue)' : (caution.payee ? ' (payée)' : ' (à payer à la récupération)'));
  }
  return {
    prenom: client.prenom || '',
    nom: client.nom || '',
    caftan: resa.caftan || 'caftan',
    date_recuperation: fmtDate(resa.dateRecuperation),
    date_retour: fmtDate(resa.dateRetour),
    montant_total: fmtMoney(resa.montantTotal, resa.devise),
    reste_a_payer: fmtMoney(resteAPayer(resa), resa.devise),
    acompte: acompteTxt,
    caution: cautionTxt,
    boutique: settings.boutique.nom || ''
  };
}

function buildMailto(to, sujet, corps) {
  return 'mailto:' + encodeURIComponent(to) +
    '?subject=' + encodeURIComponent(sujet) +
    '&body=' + encodeURIComponent(corps);
}

/* ---------- Calcul des emails à envoyer ---------- */

function computeDueEmails(clients, reservations, settings) {
  const due = [];
  const byId = {};
  clients.forEach(c => byId[c.id] = c);

  for (const r of reservations) {
    if (r.annulee) continue;
    const c = byId[r.clientId];
    if (!c || !c.email) continue;
    const vars = emailVars(c, r, settings);
    const sent = r.emailsEnvoyes || {};

    // Confirmation : due dès la création de la réservation
    if (settings.emails.confirmation.actif && !sent.confirmation) {
      due.push({
        type: 'confirmation', label: 'Confirmation',
        resaId: r.id, clientId: c.id, to: c.email,
        clientNom: (c.prenom + ' ' + c.nom).trim(),
        sujet: fillTemplate(settings.emails.confirmation.sujet, vars),
        corps: fillTemplate(settings.emails.confirmation.corps, vars)
      });
    }

    // Rappels : à J-offset de la date de récupération
    if (settings.emails.rappel.actif && r.dateRecuperation) {
      const d = daysUntil(r.dateRecuperation);
      if (d !== null && d >= 0) {
        for (const off of (settings.emails.rappel.offsets || [])) {
          const rappels = sent.rappels || {};
          if (d <= off && !rappels[String(off)]) {
            due.push({
              type: 'rappel', label: 'Rappel J-' + off, offset: off,
              resaId: r.id, clientId: c.id, to: c.email,
              clientNom: (c.prenom + ' ' + c.nom).trim(),
              sujet: fillTemplate(settings.emails.rappel.sujet, vars),
              corps: fillTemplate(settings.emails.rappel.corps, vars)
            });
            break; // un seul rappel à la fois (le plus proche)
          }
        }
      }
    }
  }
  return due;
}

/* ---------- Semaine (récapitulatif) ---------- */

function weekKey(d) {
  const date = new Date(d.getTime());
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + 3 - ((date.getDay() + 6) % 7));
  const week1 = new Date(date.getFullYear(), 0, 4);
  const num = 1 + Math.round(((date - week1) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7);
  return date.getFullYear() + '-S' + String(num).padStart(2, '0');
}

function weekRange(d) {
  const date = new Date(d.getTime());
  const day = (date.getDay() + 6) % 7; // 0 = lundi
  const lundi = new Date(date.getTime());
  lundi.setDate(date.getDate() - day);
  const dimanche = new Date(lundi.getTime());
  dimanche.setDate(lundi.getDate() + 6);
  const toISO = x => x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  return { debut: toISO(lundi), fin: toISO(dimanche) };
}

function buildRecap(clients, reservations, essayages, settings) {
  const range = weekRange(new Date());
  const byId = {};
  clients.forEach(c => byId[c.id] = c);
  const inRange = iso => iso && iso >= range.debut && iso <= range.fin;

  const recups = reservations.filter(r => !r.annulee && inRange(r.dateRecuperation));
  const retours = reservations.filter(r => !r.annulee && inRange(r.dateRetour));
  const essais = essayages.filter(e => e.statut !== 'annule' && inRange(e.date));

  const nomDe = r => { const c = byId[r.clientId]; return c ? (c.prenom + ' ' + c.nom).trim() : '?'; };
  const nomEssai = e => {
    if (e.clientId && byId[e.clientId]) { const c = byId[e.clientId]; return (c.prenom + ' ' + c.nom).trim(); }
    if (e.prospect) return ((e.prospect.prenom || '') + ' ' + (e.prospect.nom || '')).trim() + ' (prospect)';
    return '?';
  };

  let corps = 'Semaine du ' + fmtDate(range.debut) + ' au ' + fmtDate(range.fin) + '\n\n';

  corps += '👗 RÉCUPÉRATIONS (' + recups.length + ')\n';
  corps += recups.length
    ? recups.sort((a, b) => a.dateRecuperation.localeCompare(b.dateRecuperation))
        .map(r => '• ' + fmtDate(r.dateRecuperation) + ' — ' + nomDe(r) + ' — ' + (r.caftan || 'caftan') + ' — reste à payer : ' + fmtMoney(resteAPayer(r), r.devise)).join('\n')
    : '• Aucune';
  corps += '\n\n↩️ RETOURS (' + retours.length + ')\n';
  corps += retours.length
    ? retours.sort((a, b) => a.dateRetour.localeCompare(b.dateRetour))
        .map(r => '• ' + fmtDate(r.dateRetour) + ' — ' + nomDe(r) + ' — ' + (r.caftan || 'caftan')).join('\n')
    : '• Aucun';
  corps += '\n\n✨ ESSAYAGES (' + essais.length + ')\n';
  corps += essais.length
    ? essais.sort((a, b) => (a.date + (a.heure || '')).localeCompare(b.date + (b.heure || '')))
        .map(e => '• ' + fmtDate(e.date) + (e.heure ? ' à ' + e.heure : '') + ' — ' + nomEssai(e) + (e.caftans ? ' — ' + e.caftans : '')).join('\n')
    : '• Aucun';
  corps += '\n\nBonne semaine !\n' + (settings.boutique.nom || '');

  const sujet = fillTemplate(settings.recap.sujet, { semaine: 'du ' + fmtDateShort(range.debut) + ' au ' + fmtDateShort(range.fin), boutique: settings.boutique.nom || '' });
  return { sujet, corps, range };
}

/* ---------- Sauvegarde cloud (dépôt GitHub privé, gratuit) ---------- */

const CLOUD_BACKUP_PATH = 'sauvegarde-caftans.json';

function _ghHeaders(cfg) {
  return {
    'Authorization': 'Bearer ' + cfg.token,
    'Accept': 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28'
  };
}

function _ghUrl(cfg) {
  return 'https://api.github.com/repos/' + cfg.repo.trim() + '/contents/' + CLOUD_BACKUP_PATH;
}

function _ghError(status) {
  if (status === 401) return 'Jeton (token) invalide ou expiré — vérifiez Réglages → Sauvegarde cloud.';
  if (status === 404) return 'Dépôt introuvable — vérifiez le nom (format : pseudo/nom-du-depot) et que le jeton a accès à ce dépôt.';
  if (status === 403) return 'Accès refusé par GitHub (jeton sans permission "Contents" ?).';
  return 'Erreur GitHub (code ' + status + ').';
}

function textToBase64(text) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(String(fr.result).split(',')[1]);
    fr.onerror = rej;
    fr.readAsDataURL(new Blob([text], { type: 'application/json' }));
  });
}

async function cloudBackupSave(cfg, jsonText) {
  // récupère le sha du fichier existant (nécessaire pour le mettre à jour)
  let sha = null;
  const get = await fetch(_ghUrl(cfg), { headers: _ghHeaders(cfg) });
  if (get.status === 200) sha = (await get.json()).sha;
  else if (get.status !== 404) throw new Error(_ghError(get.status));

  const body = {
    message: 'Sauvegarde du ' + new Date().toLocaleString('fr-FR'),
    content: await textToBase64(jsonText)
  };
  if (sha) body.sha = sha;
  const put = await fetch(_ghUrl(cfg), {
    method: 'PUT', headers: _ghHeaders(cfg), body: JSON.stringify(body)
  });
  if (!put.ok) throw new Error(_ghError(put.status));
}

async function cloudBackupLoad(cfg) {
  const get = await fetch(_ghUrl(cfg), {
    headers: { ..._ghHeaders(cfg), 'Accept': 'application/vnd.github.raw+json' }
  });
  if (get.status === 404) throw new Error('Aucune sauvegarde trouvée dans ce dépôt.');
  if (!get.ok) throw new Error(_ghError(get.status));
  return JSON.parse(await get.text());
}

function cloudConfigured(settings) {
  const g = (settings.sauvegarde || {}).github || {};
  return !!(g.token && g.repo && g.repo.includes('/'));
}

/* ---------- Envoi automatique via EmailJS (optionnel, gratuit) ---------- */

let _emailjsLoaded = false;

function loadEmailJS() {
  return new Promise((resolve, reject) => {
    if (_emailjsLoaded && window.emailjs) return resolve();
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js';
    s.onload = () => { _emailjsLoaded = true; resolve(); };
    s.onerror = () => reject(new Error('Impossible de charger EmailJS (connexion internet ?)'));
    document.head.appendChild(s);
  });
}

async function sendViaEmailJS(settings, to, sujet, corps) {
  const cfg = settings.emailjs;
  if (!cfg.publicKey || !cfg.serviceId || !cfg.templateId) {
    throw new Error("EmailJS n'est pas configuré (voir Réglages → Envoi automatique).");
  }
  await loadEmailJS();
  emailjs.init({ publicKey: cfg.publicKey });
  await emailjs.send(cfg.serviceId, cfg.templateId, {
    to_email: to,
    subject: sujet,
    message: corps,
    from_name: settings.boutique.nom || 'Caftan Location'
  });
}
