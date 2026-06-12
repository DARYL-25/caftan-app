/* ============================================================
   Caftan Location — application principale
   ============================================================ */

const state = {
  tab: 'clients',
  clientId: null,
  resaId: null,
  search: '',
  calMonth: null,      // Date du 1er jour du mois affiché
  calSelected: null    // jour sélectionné (ISO)
};

let SETTINGS = null;
let dueEmailsCache = [];

const A = {}; // toutes les actions accessibles depuis le HTML

/* ============================================================
   Navigation
   ============================================================ */

A.go = function (tab) {
  state.tab = tab;
  state.clientId = null;
  state.resaId = null;
  render();
};

A.openClient = function (id) {
  state.tab = 'clients';
  state.clientId = id;
  state.resaId = null;
  render();
};

A.openResa = function (id) {
  state.tab = 'clients';
  state.resaId = id;
  render();
};

async function render() {
  document.querySelectorAll('#tabbar button').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === state.tab);
  });
  const view = document.getElementById('view');
  view.innerHTML = '<div class="empty">Chargement…</div>';
  try {
    if (state.tab === 'clients') {
      if (state.resaId) await renderResaDetail(view);
      else if (state.clientId) await renderClientDetail(view);
      else await renderClients(view);
    } else if (state.tab === 'calendrier') await renderCalendar(view);
    else if (state.tab === 'essayages') await renderEssayages(view);
    else if (state.tab === 'emails') await renderEmails(view);
    else if (state.tab === 'reglages') await renderSettings(view);
  } catch (err) {
    console.error(err);
    view.innerHTML = '<div class="empty">Erreur : ' + escapeHtml(err.message) + '</div>';
  }
  window.scrollTo(0, 0);
  refreshEmailBadge();
}

/* ============================================================
   Modal (bottom sheet)
   ============================================================ */

function openModal(html) {
  const root = document.getElementById('modal-root');
  root.innerHTML = '<div class="sheet"><div class="sheet-handle"></div>' + html + '</div>';
  root.classList.remove('hidden');
  root.onclick = (e) => { if (e.target === root) closeModal(); };
}

function closeModal() {
  const root = document.getElementById('modal-root');
  root.classList.add('hidden');
  root.innerHTML = '';
}
A.closeModal = closeModal;

function val(id) {
  const el = document.getElementById(id);
  return el ? el.value.trim() : '';
}
function checked(id) {
  const el = document.getElementById(id);
  return el ? el.checked : false;
}

A.viewPhoto = async function (photoId) {
  const url = await photoURL(photoId);
  if (!url) return;
  document.getElementById('viewer-img').src = url;
  document.getElementById('viewer').classList.remove('hidden');
};
A.closeViewer = function () {
  document.getElementById('viewer').classList.add('hidden');
};

/* ============================================================
   VUE : liste des clientes
   ============================================================ */

async function renderClients(view) {
  const [clients, resas] = await Promise.all([dbAll('clients'), dbAll('reservations')]);
  clients.sort((a, b) => (a.nom + a.prenom).localeCompare(b.nom + b.prenom, 'fr'));

  const countByClient = {};
  resas.forEach(r => { countByClient[r.clientId] = (countByClient[r.clientId] || 0) + 1; });

  const q = state.search.toLowerCase();
  const filtered = q
    ? clients.filter(c => (c.prenom + ' ' + c.nom + ' ' + (c.telephone || '') + ' ' + (c.email || '')).toLowerCase().includes(q))
    : clients;

  let html = '<h1>Clientes <span class="sub">(' + clients.length + ')</span></h1>';
  html += '<input class="search-bar" type="text" placeholder="🔍 Rechercher une cliente…" value="' + escapeAttr(state.search) + '" oninput="A.searchClients(this.value)">';

  if (!filtered.length) {
    html += '<div class="empty"><span class="big-ico">👗</span>' +
      (clients.length ? 'Aucun résultat.' : 'Aucune cliente pour le moment.<br>Appuyez sur <b>+</b> pour créer la première fiche.') + '</div>';
  } else {
    for (const c of filtered) {
      const ini = ((c.prenom || ' ')[0] + (c.nom || ' ')[0]).toUpperCase();
      const n = countByClient[c.id] || 0;
      html += `<div class="card tappable" onclick="A.openClient('${c.id}')">
        <div class="row">
          <div class="avatar">${escapeHtml(ini)}</div>
          <div class="grow">
            <div class="title">${escapeHtml(c.prenom)} ${escapeHtml(c.nom)}</div>
            <div class="sub2">${escapeHtml(telComplet(c))}${c.telephone && c.email ? ' · ' : ''}${escapeHtml(c.email || '')}</div>
          </div>
          ${n ? '<span class="pill gold">' + n + ' résa' + (n > 1 ? 's' : '') + '</span>' : ''}
        </div>
      </div>`;
    }
  }
  html += '<button class="fab" onclick="A.openClientForm()">+</button>';
  view.innerHTML = html;
}

A.searchClients = function (v) {
  state.search = v;
  // re-rendu léger : on ne recharge que la liste
  renderClients(document.getElementById('view')).then(() => {
    const inp = document.querySelector('.search-bar');
    if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  });
};

/* ---------- Formulaire cliente ---------- */

A.openClientForm = async function (id) {
  const c = id ? await dbGet('clients', id) : {};
  let photoHtml = '';
  if (c.photoPieceId) {
    const url = await photoURL(c.photoPieceId);
    if (url) photoHtml = `<div class="ph-wrap" style="display:inline-block"><img class="ph" src="${url}" onclick="A.viewPhoto('${c.photoPieceId}')"></div>`;
  }
  openModal(`
    <h2>${id ? 'Modifier la fiche' : 'Nouvelle cliente'}</h2>
    <div class="field-row">
      <label class="field"><span>Prénom *</span><input type="text" id="f-prenom" value="${escapeAttr(c.prenom || '')}"></label>
      <label class="field"><span>Nom *</span><input type="text" id="f-nom" value="${escapeAttr(c.nom || '')}"></label>
    </div>
    <div class="field-row">
      <label class="field" style="flex:0 0 44%"><span>Indicatif</span>
        <select id="f-indicatif">
          ${INDICATIFS.map(([pays, code], i) =>
            `<option value="${code}" ${(c.indicatif || '+41') === code && (c.indicatif ? true : i === 0) ? 'selected' : ''}>${escapeHtml(pays)} (${code})</option>`).join('')}
        </select>
      </label>
      <label class="field"><span>Téléphone</span><input type="tel" id="f-tel" value="${escapeAttr(c.telephone || '')}"></label>
    </div>
    <label class="field"><span>Email</span><input type="email" id="f-email" value="${escapeAttr(c.email || '')}" placeholder="Pour les emails automatiques"></label>
    <label class="field"><span>Adresse</span><input type="text" id="f-adresse" value="${escapeAttr(c.adresse || '')}" placeholder="Rue et numéro"></label>
    <div class="field-row">
      <label class="field" style="flex:0 0 36%"><span>Code postal</span><input type="text" id="f-cp" value="${escapeAttr(c.codePostal || '')}"></label>
      <label class="field"><span>Ville</span><input type="text" id="f-ville" value="${escapeAttr(c.ville || '')}"></label>
    </div>
    <label class="field"><span>Pays</span><input type="text" id="f-pays" value="${escapeAttr(c.pays || '')}" placeholder="Suisse, France, Maroc…"></label>
    <div class="field-row">
      <label class="field"><span>Type de pièce</span>
        <select id="f-piece-type">
          ${['CNI', 'Passeport', 'Permis de conduire', 'Titre de séjour', 'Autre'].map(t =>
            `<option ${c.pieceType === t ? 'selected' : ''}>${t}</option>`).join('')}
        </select>
      </label>
      <label class="field"><span>N° de pièce</span><input type="text" id="f-piece-num" value="${escapeAttr(c.pieceNum || '')}"></label>
    </div>
    <label class="field"><span>Photo de la pièce d'identité</span></label>
    <div class="photo-grid" id="f-photo-preview">${photoHtml}</div>
    <div class="btn-row">
      <label class="btn secondary small">📷 Caméra<input type="file" accept="image/*" capture="environment" hidden onchange="A.pickClientPhoto(this)"></label>
      <label class="btn secondary small">🖼 Galerie<input type="file" accept="image/*" hidden onchange="A.pickClientPhoto(this)"></label>
    </div>
    <label class="field"><span>Notes</span><textarea id="f-notes">${escapeHtml(c.notes || '')}</textarea></label>
    <div class="btn-row">
      <button class="btn outline" onclick="A.closeModal()">Annuler</button>
      <button class="btn" onclick="A.saveClient('${id || ''}')">Enregistrer</button>
    </div>
  `);
  A._pendingClientPhoto = null;
};

A.pickClientPhoto = async function (input) {
  const file = input.files && input.files[0];
  if (!file) return;
  try {
    const blob = await compressImage(file);
    A._pendingClientPhoto = blob;
    const url = URL.createObjectURL(blob);
    document.getElementById('f-photo-preview').innerHTML = `<img class="ph" src="${url}">`;
  } catch (e) {
    alert('Impossible de lire cette image.');
  }
};

A.saveClient = async function (id) {
  const prenom = val('f-prenom'), nom = val('f-nom');
  if (!prenom && !nom) { alert('Indiquez au moins un prénom ou un nom.'); return; }
  const c = id ? await dbGet('clients', id) : { id: uid(), createdAt: new Date().toISOString() };
  Object.assign(c, {
    prenom, nom,
    indicatif: val('f-indicatif'),
    telephone: val('f-tel'),
    email: val('f-email'),
    adresse: val('f-adresse'),
    codePostal: val('f-cp'),
    ville: val('f-ville'),
    pays: val('f-pays'),
    pieceType: val('f-piece-type'),
    pieceNum: val('f-piece-num'),
    notes: val('f-notes')
  });
  if (A._pendingClientPhoto) {
    if (c.photoPieceId) await deletePhoto(c.photoPieceId);
    c.photoPieceId = await savePhotoBlob(A._pendingClientPhoto);
    A._pendingClientPhoto = null;
  }
  await dbPut('clients', c);
  closeModal();
  state.tab = 'clients';
  state.clientId = c.id;
  state.resaId = null;
  render();
};

A.deleteClient = async function (id) {
  const resas = (await dbAll('reservations')).filter(r => r.clientId === id);
  if (!confirm('Supprimer cette fiche cliente' + (resas.length ? ' et ses ' + resas.length + ' réservation(s)' : '') + ' ? Cette action est définitive.')) return;
  const c = await dbGet('clients', id);
  if (c && c.photoPieceId) await deletePhoto(c.photoPieceId);
  for (const r of resas) {
    for (const pid of [...(r.photosAvant || []), ...(r.photosApres || [])]) await deletePhoto(pid);
    await dbDel('reservations', r.id);
  }
  const essais = (await dbAll('essayages')).filter(e => e.clientId === id);
  for (const e of essais) await dbDel('essayages', e.id);
  await dbDel('clients', id);
  state.clientId = null;
  render();
};

/* ============================================================
   VUE : fiche cliente
   ============================================================ */

async function renderClientDetail(view) {
  const c = await dbGet('clients', state.clientId);
  if (!c) { state.clientId = null; return render(); }
  const resas = (await dbAll('reservations')).filter(r => r.clientId === c.id)
    .sort((a, b) => (b.dateRecuperation || '').localeCompare(a.dateRecuperation || ''));
  const essais = (await dbAll('essayages')).filter(e => e.clientId === c.id)
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  let pieceHtml = '<span class="sub2">Aucune photo</span>';
  if (c.photoPieceId) {
    const url = await photoURL(c.photoPieceId);
    if (url) pieceHtml = `<img class="ph" src="${url}" onclick="A.viewPhoto('${c.photoPieceId}')">`;
  }

  let html = `<button class="back-btn" onclick="A.go('clients')">‹ Clientes</button>
  <div class="card">
    <div class="row">
      <div class="avatar">${escapeHtml(((c.prenom || ' ')[0] + (c.nom || ' ')[0]).toUpperCase())}</div>
      <div class="grow">
        <div class="big">${escapeHtml(c.prenom)} ${escapeHtml(c.nom)}</div>
        <div class="sub2">Cliente depuis le ${new Date(c.createdAt).toLocaleDateString('fr-FR')}</div>
      </div>
    </div>
    <div class="divider"></div>
    ${c.telephone ? `<div class="spread"><span class="sub2">Téléphone</span><a href="tel:${escapeAttr(telHref(c))}">${escapeHtml(telComplet(c))}</a></div>` : ''}
    ${c.email ? `<div class="spread"><span class="sub2">Email</span><a href="mailto:${escapeAttr(c.email)}">${escapeHtml(c.email)}</a></div>` : ''}
    ${(c.adresse || c.ville || c.pays) ? `<div class="spread"><span class="sub2">Adresse</span><span style="text-align:right">${
      [c.adresse, [c.codePostal, c.ville].filter(Boolean).join(' '), c.pays]
        .filter(Boolean).map(escapeHtml).join('<br>')
    }</span></div>` : ''}
    ${c.pieceNum ? `<div class="spread"><span class="sub2">${escapeHtml(c.pieceType || 'Pièce')}</span><span>${escapeHtml(c.pieceNum)}</span></div>` : ''}
    ${c.notes ? `<div class="divider"></div><div class="sub2">${escapeHtml(c.notes)}</div>` : ''}
    <div class="divider"></div>
    <div class="sub2" style="margin-bottom:6px">Pièce d'identité</div>
    <div class="photo-grid">${pieceHtml}</div>
    <div class="btn-row">
      <button class="btn secondary small" onclick="A.openClientForm('${c.id}')">✏️ Modifier</button>
      <button class="btn danger small" onclick="A.deleteClient('${c.id}')">🗑 Supprimer</button>
    </div>
  </div>

  <div class="spread"><h2>Réservations <span class="sub">(${resas.length})</span></h2>
    <button class="link-btn" onclick="A.openResaForm('${c.id}')">+ Nouvelle</button></div>`;

  if (!resas.length) {
    html += '<div class="empty">Aucune réservation.</div>';
  } else {
    for (const r of resas) {
      const st = resaStatut(r);
      const reste = resteAPayer(r);
      html += `<div class="card tappable" onclick="A.openResa('${r.id}')">
        <div class="spread">
          <div>
            <div class="title">${escapeHtml(r.caftan || 'Caftan')}</div>
            <div class="sub2">📅 ${fmtDateShort(r.dateRecuperation)} → ${fmtDateShort(r.dateRetour)}</div>
          </div>
          <span class="pill ${st.cls}">${st.label}</span>
        </div>
        <div class="spread" style="margin-top:8px">
          <span class="sub2">Location : <b>${fmtMoney(r.montantTotal, r.devise)}</b></span>
          <span class="${reste > 0 ? 'pill red' : 'pill green'}">${reste > 0 ? 'Reste : ' + fmtMoney(reste, r.devise) : 'Soldée ✓'}</span>
        </div>
      </div>`;
    }
  }

  if (essais.length) {
    html += `<h2>Essayages <span class="sub">(${essais.length})</span></h2>`;
    for (const e of essais) {
      html += renderEssaiCard(e, { [c.id]: c });
    }
  }

  view.innerHTML = html;
}

/* ============================================================
   Formulaire réservation
   ============================================================ */

A.openResaForm = async function (clientId, resaId) {
  const r = resaId ? await dbGet('reservations', resaId) : {};
  const ac = r.acompte || {};
  const ca = r.caution || {};
  const methodes = ['Espèces', 'Carte bleue', 'Virement bancaire', 'Chèque', 'Autre'];
  const compteSelect = (id, sel) => `<select id="${id}"><option value="">—</option>${SETTINGS.comptes.map(cp => `<option ${sel === cp ? 'selected' : ''}>${escapeHtml(cp)}</option>`).join('')}</select>`;
  openModal(`
    <h2>${resaId ? 'Modifier la réservation' : 'Nouvelle réservation'}</h2>
    <label class="field"><span>Caftan / robe (description) *</span>
      <input type="text" id="r-caftan" value="${escapeAttr(r.caftan || '')}" placeholder="Ex : Caftan vert émeraude, taille 38"></label>
    <div class="field-row">
      <label class="field"><span>Date de récupération *</span><input type="date" id="r-recup" value="${r.dateRecuperation || ''}"></label>
      <label class="field"><span>Date de retour</span><input type="date" id="r-retour" value="${r.dateRetour || ''}"></label>
    </div>
    <div class="field-row">
      <label class="field"><span>Montant de la location *</span><input type="number" inputmode="decimal" step="0.01" id="r-total" value="${r.montantTotal != null ? r.montantTotal : ''}" placeholder="Ex : 80"></label>
      <label class="field"><span>Devise</span>
        <select id="r-devise">${SETTINGS.devises.map(d => `<option ${(r.devise || SETTINGS.devises[0]) === d ? 'selected' : ''}>${escapeHtml(d)}</option>`).join('')}</select>
      </label>
    </div>
    <h2>Acompte <span class="sub">(vient diminuer le reste à payer)</span></h2>
    <div class="field-row">
      <label class="field"><span>Montant de l'acompte</span><input type="number" inputmode="decimal" step="0.01" id="r-ac-montant" value="${ac.montant != null && ac.montant !== 0 ? ac.montant : ''}"></label>
      <label class="field"><span>Type d'acompte</span>
        <select id="r-ac-methode">${methodes.map(m => `<option ${ac.methode === m ? 'selected' : ''}>${m}</option>`).join('')}</select>
      </label>
    </div>
    <label class="field"><span>Compte crédité (si CB / virement)</span>${compteSelect('r-ac-compte', ac.compte)}</label>
    <label class="check"><input type="checkbox" id="r-ac-fait" ${ac.fait ? 'checked' : ''}> Acompte versé</label>
    <h2>Caution <span class="sub">(payée à la récupération, n'impacte pas le reste à payer)</span></h2>
    <div class="field-row">
      <label class="field"><span>Montant de la caution</span><input type="number" inputmode="decimal" step="0.01" id="r-ca-montant" value="${ca.montant != null && ca.montant !== 0 ? ca.montant : ''}"></label>
      <label class="field"><span>Type de paiement</span>
        <select id="r-ca-methode">${methodes.map(m => `<option ${ca.methode === m ? 'selected' : ''}>${m}</option>`).join('')}</select>
      </label>
    </div>
    <label class="field"><span>Compte crédité (si CB / virement)</span>${compteSelect('r-ca-compte', ca.compte)}</label>
    <label class="check"><input type="checkbox" id="r-ca-payee" ${ca.payee ? 'checked' : ''}> Caution payée</label>
    <label class="check"><input type="checkbox" id="r-ca-rendue" ${ca.rendue ? 'checked' : ''}> Caution rendue à la cliente</label>
    <label class="field"><span>Notes</span><textarea id="r-notes">${escapeHtml(r.notes || '')}</textarea></label>
    <div class="btn-row">
      <button class="btn outline" onclick="A.closeModal()">Annuler</button>
      <button class="btn" onclick="A.saveResa('${clientId}','${resaId || ''}')">Enregistrer</button>
    </div>
  `);
};

A.saveResa = async function (clientId, resaId) {
  const caftan = val('r-caftan'), recup = val('r-recup'), total = parseFloat(val('r-total'));
  if (!recup) { alert('Indiquez la date de récupération.'); return; }
  if (isNaN(total)) { alert('Indiquez le montant total.'); return; }
  const isNew = !resaId;
  const r = resaId ? await dbGet('reservations', resaId) : {
    id: uid(), clientId, paiements: [], photosAvant: [], photosApres: [],
    emailsEnvoyes: { confirmation: null, rappels: {} },
    annulee: false, createdAt: new Date().toISOString()
  };
  Object.assign(r, {
    caftan,
    dateRecuperation: recup,
    dateRetour: val('r-retour') || recup,
    montantTotal: total,
    devise: val('r-devise'),
    notes: val('r-notes')
  });
  const acMontant = parseFloat(val('r-ac-montant'));
  const acFait = checked('r-ac-fait');
  r.acompte = {
    montant: isNaN(acMontant) ? 0 : acMontant,
    methode: val('r-ac-methode'),
    compte: val('r-ac-compte'),
    fait: acFait,
    date: acFait ? ((r.acompte && r.acompte.date) || todayISO()) : null
  };
  const caMontant = parseFloat(val('r-ca-montant'));
  const caPayee = checked('r-ca-payee');
  const caRendue = checked('r-ca-rendue');
  const oldCa = r.caution || {};
  r.caution = {
    montant: isNaN(caMontant) ? 0 : caMontant,
    methode: val('r-ca-methode'),
    compte: val('r-ca-compte'),
    payee: caPayee,
    datePayee: caPayee ? (oldCa.datePayee || todayISO()) : null,
    rendue: caRendue,
    dateRendue: caRendue ? (oldCa.dateRendue || todayISO()) : null
  };
  syncPaiementsResume(r);
  await dbPut('reservations', r);
  closeModal();
  state.resaId = r.id;
  render();
  if (isNew) maybeProposeConfirmation(r);
};

/* Garde les paiements "Acompte" et "Caution" en phase avec le résumé :
   cocher crée le paiement, décocher le retire, modifier le montant le met à jour.
   Le reste à payer reste ainsi toujours dynamique. */
function syncPaiementsResume(r) {
  r.paiements = r.paiements || [];
  const sync = (motif, info, actif) => {
    const existants = r.paiements.filter(p => p.motif === motif);
    if (actif && info.montant > 0) {
      if (existants.length) {
        Object.assign(existants[0], {
          montant: info.montant, devise: r.devise,
          methode: info.methode, compte: info.compte, date: info.date
        });
        // doublons éventuels du même motif créés à la main : on les laisse
      } else {
        r.paiements.push({
          id: uid(), montant: info.montant, devise: r.devise,
          date: info.date, motif, methode: info.methode, compte: info.compte
        });
      }
    } else {
      r.paiements = r.paiements.filter(p => p.motif !== motif);
    }
  };
  sync('Acompte', { montant: r.acompte.montant, methode: r.acompte.methode, compte: r.acompte.compte, date: r.acompte.date || todayISO() }, r.acompte.fait);
  sync('Caution', { montant: r.caution.montant, methode: r.caution.methode, compte: r.caution.compte, date: r.caution.datePayee || todayISO() }, r.caution.payee);
}

async function maybeProposeConfirmation(r) {
  const c = await dbGet('clients', r.clientId);
  if (!SETTINGS.emails.confirmation.actif) return;
  if (!c || !c.email) return;
  setTimeout(() => {
    if (confirm('Envoyer maintenant l\'email de confirmation à ' + c.email + ' ?')) {
      state.tab = 'emails';
      render();
    }
  }, 350);
}

A.deleteResa = async function (id) {
  if (!confirm('Supprimer définitivement cette réservation ?')) return;
  const r = await dbGet('reservations', id);
  if (r) for (const pid of [...(r.photosAvant || []), ...(r.photosApres || [])]) await deletePhoto(pid);
  await dbDel('reservations', id);
  state.resaId = null;
  render();
};

A.toggleAnnulee = async function (id) {
  const r = await dbGet('reservations', id);
  r.annulee = !r.annulee;
  await dbPut('reservations', r);
  render();
};

/* ============================================================
   VUE : détail d'une réservation
   ============================================================ */

async function renderResaDetail(view) {
  const r = await dbGet('reservations', state.resaId);
  if (!r) { state.resaId = null; return render(); }
  const c = await dbGet('clients', r.clientId);
  const st = resaStatut(r);
  const paye = totalPaye(r);
  const reste = resteAPayer(r);
  const ac = r.acompte || {};
  const ca = r.caution || {};

  const autresDevises = (r.paiements || []).filter(p => (p.devise || r.devise) !== r.devise);

  let html = `<button class="back-btn" onclick="A.openClient('${r.clientId}')">‹ ${escapeHtml(c ? c.prenom + ' ' + c.nom : 'Cliente')}</button>

  <div class="card">
    <div class="spread">
      <div class="big">${escapeHtml(r.caftan || 'Caftan')}</div>
      <span class="pill ${st.cls}">${st.label}</span>
    </div>
    <div class="sub2" style="margin:6px 0 12px">
      📅 Récupération : <b>${fmtDate(r.dateRecuperation)}</b><br>
      ↩️ Retour : <b>${fmtDate(r.dateRetour)}</b>
    </div>
    <div class="summary-grid">
      <div class="cell"><div class="lab">Montant location</div><div class="val">${fmtMoney(r.montantTotal, r.devise)}</div></div>
      <div class="cell"><div class="lab">Déjà payé (hors caution)</div><div class="val green">${fmtMoney(paye, r.devise)}</div></div>
      <div class="cell"><div class="lab">Reste à payer</div><div class="val ${reste > 0 ? 'red' : 'green'}">${fmtMoney(reste, r.devise)}</div></div>
      <div class="cell"><div class="lab">Acompte</div>
        <div class="val">${ac.montant ? fmtMoney(ac.montant, r.devise) : '—'} ${ac.fait ? '<span class="pill green">versé ✓</span>' : (ac.montant ? '<span class="pill red">à verser</span>' : '')}</div>
        ${ac.montant ? `<div class="sub2">${escapeHtml(ac.methode || '')}${ac.compte ? ' → ' + escapeHtml(ac.compte) : ''}</div>` : ''}
      </div>
      <div class="cell" style="grid-column:1 / -1"><div class="lab">Caution (hors location)</div>
        <div class="val">${ca.montant ? fmtMoney(ca.montant, r.devise) : '—'}
          ${ca.montant ? (ca.payee ? `<span class="pill green">payée le ${fmtDateShort(ca.datePayee)} ✓</span>` : '<span class="pill grey">à payer à la récupération</span>') : ''}
          ${ca.payee ? (ca.rendue ? `<span class="pill blue">rendue le ${fmtDateShort(ca.dateRendue)} ✓</span>` : '<span class="pill red">à rendre</span>') : ''}
        </div>
        ${ca.montant ? `<div class="sub2">${escapeHtml(ca.methode || '')}${ca.compte ? ' → ' + escapeHtml(ca.compte) : ''}</div>` : ''}
        ${ca.montant ? `<div class="btn-row" style="margin-bottom:0">
          ${!ca.payee ? `<button class="btn small" onclick="event.stopPropagation();A.cautionPayee('${r.id}')">✓ Caution payée</button>` : ''}
          ${ca.payee && !ca.rendue ? `<button class="btn secondary small" onclick="event.stopPropagation();A.cautionRendue('${r.id}')">↩️ Caution rendue</button>` : ''}
        </div>` : ''}
      </div>
    </div>
    ${autresDevises.length ? '<div class="help" style="margin-top:8px">⚠️ Des paiements dans une autre devise ne sont pas comptés dans le "déjà payé" : ' + autresDevises.map(p => fmtMoney(p.montant, p.devise)).join(', ') + '</div>' : ''}
    ${r.notes ? `<div class="divider"></div><div class="sub2">${escapeHtml(r.notes)}</div>` : ''}
    <div class="btn-row">
      <button class="btn secondary small" onclick="A.openResaForm('${r.clientId}','${r.id}')">✏️ Modifier</button>
      <button class="btn secondary small" onclick="A.exportResaICS('${r.id}')">📲 Calendrier iPhone</button>
    </div>
    <div class="btn-row">
      <button class="btn outline small" onclick="A.toggleAnnulee('${r.id}')">${r.annulee ? 'Réactiver' : 'Annuler la réservation'}</button>
      <button class="btn danger small" onclick="A.deleteResa('${r.id}')">🗑 Supprimer</button>
    </div>
  </div>

  <div class="spread"><h2>Paiements <span class="sub">(${(r.paiements || []).length})</span></h2>
    <button class="link-btn" onclick="A.openPaymentForm('${r.id}')">+ Ajouter</button></div>
  <div class="card">`;

  if (!(r.paiements || []).length) {
    html += '<div class="empty" style="padding:14px">Aucun paiement enregistré.</div>';
  } else {
    const sorted = [...r.paiements].sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    for (const p of sorted) {
      html += `<div class="pay-line">
        <div>
          <div class="title" style="font-size:0.95rem">${fmtMoney(p.montant, p.devise || r.devise)} <span class="pill gold">${escapeHtml(p.motif || '')}</span></div>
          <div class="sub2">${fmtDate(p.date)} · ${escapeHtml(p.methode || '')}${p.compte ? ' → ' + escapeHtml(p.compte) : ''}</div>
        </div>
        <div class="row">
          <button class="link-btn" onclick="A.openPaymentForm('${r.id}','${p.id}')">✏️</button>
          <button class="link-btn" style="color:var(--red)" onclick="A.deletePayment('${r.id}','${p.id}')">🗑</button>
        </div>
      </div>`;
    }
  }
  html += '</div>';

  // Photos avant / après
  html += '<h2>Photos de la robe</h2><div class="card">';
  for (const kind of ['Avant', 'Apres']) {
    const list = r['photos' + kind] || [];
    html += `<div class="sub2" style="font-weight:600;margin-bottom:4px">${kind === 'Avant' ? '📸 Avant la location' : '📸 Après la location'} (${list.length})</div><div class="photo-grid">`;
    for (const pid of list) {
      const url = await photoURL(pid);
      if (url) html += `<div class="ph-wrap"><img class="ph" src="${url}" onclick="A.viewPhoto('${pid}')"><button class="ph-del" onclick="A.deleteResaPhoto('${r.id}','${kind}','${pid}')">✕</button></div>`;
    }
    html += `</div>
    <div class="btn-row">
      <label class="btn secondary small">📷 Caméra<input type="file" accept="image/*" capture="environment" hidden onchange="A.addResaPhoto('${r.id}','${kind}',this)"></label>
      <label class="btn secondary small">🖼 Galerie<input type="file" accept="image/*" multiple hidden onchange="A.addResaPhoto('${r.id}','${kind}',this)"></label>
    </div>`;
    if (kind === 'Avant') html += '<div class="divider"></div>';
  }
  html += '</div>';

  // État des emails
  const sent = r.emailsEnvoyes || {};
  html += `<h2>Emails</h2><div class="card">
    <div class="spread"><span>Confirmation</span>${sent.confirmation ? '<span class="pill green">envoyée ✓</span>' : '<span class="pill grey">non envoyée</span>'}</div>`;
  for (const off of (SETTINGS.emails.rappel.offsets || [])) {
    const done = (sent.rappels || {})[String(off)];
    html += `<div class="spread" style="margin-top:6px"><span>Rappel J-${off}</span>${done ? '<span class="pill green">envoyé ✓</span>' : '<span class="pill grey">non envoyé</span>'}</div>`;
  }
  html += `<div class="btn-row"><button class="btn secondary small" onclick="A.go('emails')">Voir les emails à envoyer</button></div></div>`;

  view.innerHTML = html;
}

/* ---------- Caution : actions rapides ---------- */

A.cautionPayee = async function (resaId) {
  const r = await dbGet('reservations', resaId);
  r.caution = r.caution || {};
  r.caution.payee = true;
  r.caution.datePayee = todayISO();
  syncPaiementsResume(r);
  await dbPut('reservations', r);
  render();
};

A.cautionRendue = async function (resaId) {
  const r = await dbGet('reservations', resaId);
  r.caution = r.caution || {};
  r.caution.rendue = true;
  r.caution.dateRendue = todayISO();
  await dbPut('reservations', r);
  render();
};

/* ---------- Paiements ---------- */

A.openPaymentForm = async function (resaId, payId) {
  const r = await dbGet('reservations', resaId);
  const p = payId ? (r.paiements || []).find(x => x.id === payId) : {};
  const motifs = ['Acompte', 'Montant de la réservation', 'Caution'];
  if (p.motif && !motifs.includes(p.motif)) motifs.push(p.motif);
  const methodes = ['Espèces', 'Carte bleue', 'Virement bancaire', 'Chèque', 'Autre'];
  openModal(`
    <h2>${payId ? 'Modifier le paiement' : 'Nouveau paiement'}</h2>
    <div class="field-row">
      <label class="field"><span>Montant *</span><input type="number" inputmode="decimal" step="0.01" id="p-montant" value="${p.montant != null ? p.montant : ''}"></label>
      <label class="field"><span>Devise</span>
        <select id="p-devise">${SETTINGS.devises.map(d => `<option ${(p.devise || r.devise) === d ? 'selected' : ''}>${escapeHtml(d)}</option>`).join('')}</select></label>
    </div>
    <label class="field"><span>Date</span><input type="date" id="p-date" value="${p.date || todayISO()}"></label>
    <label class="field"><span>Motif</span>
      <select id="p-motif">${motifs.map(m => `<option ${(p.motif || 'Montant de la réservation') === m ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
    <label class="field"><span>Moyen de paiement</span>
      <select id="p-methode" onchange="document.getElementById('p-compte-wrap').style.display = (this.value==='Carte bleue'||this.value==='Virement bancaire')?'block':'none'">
        ${methodes.map(m => `<option ${p.methode === m ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
    <div id="p-compte-wrap" style="display:${(p.methode === 'Carte bleue' || p.methode === 'Virement bancaire' || !payId) ? 'block' : 'none'}">
      <label class="field"><span>Compte crédité</span>
        <select id="p-compte"><option value="">—</option>${SETTINGS.comptes.map(cp => `<option ${p.compte === cp ? 'selected' : ''}>${escapeHtml(cp)}</option>`).join('')}</select></label>
    </div>
    <div class="btn-row">
      <button class="btn outline" onclick="A.closeModal()">Annuler</button>
      <button class="btn" onclick="A.savePayment('${resaId}','${payId || ''}')">Enregistrer</button>
    </div>
  `);
};

A.savePayment = async function (resaId, payId) {
  const montant = parseFloat(val('p-montant'));
  if (isNaN(montant) || montant <= 0) { alert('Indiquez un montant valide.'); return; }
  const r = await dbGet('reservations', resaId);
  r.paiements = r.paiements || [];
  const data = {
    montant,
    devise: val('p-devise'),
    date: val('p-date') || todayISO(),
    motif: val('p-motif'),
    methode: val('p-methode'),
    compte: (val('p-methode') === 'Carte bleue' || val('p-methode') === 'Virement bancaire') ? val('p-compte') : ''
  };
  if (payId) {
    const p = r.paiements.find(x => x.id === payId);
    Object.assign(p, data);
  } else {
    r.paiements.push({ id: uid(), ...data });
  }
  // Cohérence du résumé : un paiement "Acompte" coche l'acompte,
  // un paiement "Caution" marque la caution payée
  if (data.motif === 'Acompte') {
    r.acompte = r.acompte || {};
    r.acompte.fait = true;
    r.acompte.date = data.date;
    r.acompte.montant = montant;
    r.acompte.methode = data.methode;
    if (data.compte) r.acompte.compte = data.compte;
  }
  if (data.motif === 'Caution') {
    r.caution = r.caution || {};
    r.caution.payee = true;
    r.caution.datePayee = data.date;
    r.caution.montant = montant;
    r.caution.methode = data.methode;
    if (data.compte) r.caution.compte = data.compte;
  }
  await dbPut('reservations', r);
  closeModal();
  render();
};

A.deletePayment = async function (resaId, payId) {
  if (!confirm('Supprimer ce paiement ?')) return;
  const r = await dbGet('reservations', resaId);
  const p = (r.paiements || []).find(x => x.id === payId);
  r.paiements = (r.paiements || []).filter(x => x.id !== payId);
  // Cohérence du résumé : plus aucun paiement du motif → on décoche
  if (p && p.motif === 'Acompte' && !r.paiements.some(x => x.motif === 'Acompte')) {
    r.acompte = r.acompte || {};
    r.acompte.fait = false;
    r.acompte.date = null;
  }
  if (p && p.motif === 'Caution' && !r.paiements.some(x => x.motif === 'Caution')) {
    r.caution = r.caution || {};
    r.caution.payee = false;
    r.caution.datePayee = null;
    r.caution.rendue = false;
    r.caution.dateRendue = null;
  }
  await dbPut('reservations', r);
  render();
};

/* ---------- Photos avant / après ---------- */

A.addResaPhoto = async function (resaId, kind, input) {
  const files = [...(input.files || [])];
  if (!files.length) return;
  const r = await dbGet('reservations', resaId);
  r['photos' + kind] = r['photos' + kind] || [];
  for (const f of files) {
    try {
      const blob = await compressImage(f);
      r['photos' + kind].push(await savePhotoBlob(blob));
    } catch (e) { /* image illisible, on passe */ }
  }
  await dbPut('reservations', r);
  render();
};

A.deleteResaPhoto = async function (resaId, kind, photoId) {
  if (!confirm('Supprimer cette photo ?')) return;
  const r = await dbGet('reservations', resaId);
  r['photos' + kind] = (r['photos' + kind] || []).filter(p => p !== photoId);
  await deletePhoto(photoId);
  await dbPut('reservations', r);
  render();
};

/* ---------- Export ICS ---------- */

async function resaToEvents(r, c) {
  const nom = c ? (c.prenom + ' ' + c.nom).trim() : '';
  const desc = 'Caftan : ' + (r.caftan || '') +
    '\nMontant total : ' + fmtMoney(r.montantTotal, r.devise) +
    '\nReste à payer : ' + fmtMoney(resteAPayer(r), r.devise) +
    (c && c.telephone ? '\nTél : ' + telComplet(c) : '');
  const events = [{
    uid: r.id + '-recup', date: r.dateRecuperation,
    titre: '👗 Récupération caftan — ' + nom, description: desc, alarmes: true
  }];
  if (r.dateRetour && r.dateRetour !== r.dateRecuperation) {
    events.push({ uid: r.id + '-retour', date: r.dateRetour, titre: '↩️ Retour caftan — ' + nom, description: desc, alarmes: true });
  }
  return events;
}

A.exportResaICS = async function (resaId) {
  const r = await dbGet('reservations', resaId);
  const c = await dbGet('clients', r.clientId);
  const ics = buildICS(await resaToEvents(r, c), SETTINGS.rappelsJours);
  downloadFile('reservation-' + (c ? c.nom : 'caftan') + '.ics', ics, 'text/calendar');
};

A.exportAllICS = async function () {
  const [clients, resas, essais] = await Promise.all([dbAll('clients'), dbAll('reservations'), dbAll('essayages')]);
  const byId = {}; clients.forEach(c => byId[c.id] = c);
  let events = [];
  for (const r of resas) {
    if (r.annulee) continue;
    if (daysUntil(r.dateRetour || r.dateRecuperation) < 0) continue; // passées : inutile
    events = events.concat(await resaToEvents(r, byId[r.clientId]));
  }
  for (const e of essais) {
    if (e.statut === 'annule' || daysUntil(e.date) < 0) continue;
    let nom = '';
    if (e.clientId && byId[e.clientId]) nom = (byId[e.clientId].prenom + ' ' + byId[e.clientId].nom).trim();
    else if (e.prospect) nom = ((e.prospect.prenom || '') + ' ' + (e.prospect.nom || '')).trim();
    events.push({
      uid: e.id + '-essai', date: e.date, heure: e.heure || null,
      titre: '✨ Essayage — ' + nom,
      description: (e.caftans ? 'Caftans : ' + e.caftans : '') + (e.notes ? '\n' + e.notes : ''),
      alarmes: true
    });
  }
  if (!events.length) { alert('Aucun évènement à venir à exporter.'); return; }
  downloadFile('caftans-agenda.ics', buildICS(events, SETTINGS.rappelsJours), 'text/calendar');
};

/* ============================================================
   VUE : calendrier
   ============================================================ */

async function renderCalendar(view) {
  if (!state.calMonth) {
    const n = new Date();
    state.calMonth = new Date(n.getFullYear(), n.getMonth(), 1);
  }
  const [clients, resas, essais] = await Promise.all([dbAll('clients'), dbAll('reservations'), dbAll('essayages')]);
  const byId = {}; clients.forEach(c => byId[c.id] = c);

  // évènements par jour
  const evByDay = {};
  const push = (iso, ev) => { if (!iso) return; (evByDay[iso] = evByDay[iso] || []).push(ev); };
  for (const r of resas) {
    if (r.annulee) continue;
    const nom = byId[r.clientId] ? (byId[r.clientId].prenom + ' ' + byId[r.clientId].nom).trim() : '?';
    push(r.dateRecuperation, { type: 'recup', dot: 'gold', titre: '👗 Récupération — ' + nom, sub: r.caftan || '', resaId: r.id });
    if (r.dateRetour && r.dateRetour !== r.dateRecuperation)
      push(r.dateRetour, { type: 'retour', dot: 'blue', titre: '↩️ Retour — ' + nom, sub: r.caftan || '', resaId: r.id });
  }
  for (const e of essais) {
    if (e.statut === 'annule') continue;
    let nom = e.clientId && byId[e.clientId] ? (byId[e.clientId].prenom + ' ' + byId[e.clientId].nom).trim()
      : (e.prospect ? ((e.prospect.prenom || '') + ' ' + (e.prospect.nom || '')).trim() + ' (prospect)' : '?');
    push(e.date, { type: 'essai', dot: 'purple', titre: '✨ Essayage — ' + nom, sub: (e.heure ? e.heure + ' · ' : '') + (e.caftans || ''), clientId: e.clientId });
  }

  const m = state.calMonth;
  const monthLabel = m.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  const first = new Date(m.getFullYear(), m.getMonth(), 1);
  const startOffset = (first.getDay() + 6) % 7; // lundi = 0
  const gridStart = new Date(first.getTime());
  gridStart.setDate(first.getDate() - startOffset);
  const today = todayISO();
  const sel = state.calSelected;

  let html = `<h1>Calendrier</h1>
  <div class="cal-head">
    <button class="cal-nav" onclick="A.calNav(-1)">‹</button>
    <div class="title">${escapeHtml(monthLabel)}</div>
    <button class="cal-nav" onclick="A.calNav(1)">›</button>
  </div>
  <div class="cal-grid">`;
  for (const d of ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']) html += `<div class="cal-dow">${d}</div>`;
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart.getTime());
    d.setDate(gridStart.getDate() + i);
    const iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const other = d.getMonth() !== m.getMonth();
    const evs = evByDay[iso] || [];
    const dots = [...new Set(evs.map(e => e.dot))].slice(0, 3).map(dt => `<span class="dot ${dt}"></span>`).join('');
    html += `<button class="cal-day ${other ? 'other' : ''} ${iso === today ? 'today' : ''} ${iso === sel ? 'selected' : ''}" onclick="A.selectDay('${iso}')">
      ${d.getDate()}<span class="dots">${dots}</span></button>`;
  }
  html += `</div>
  <div class="legend">
    <span><span class="dot gold"></span> Récupération</span>
    <span><span class="dot blue"></span> Retour</span>
    <span><span class="dot purple"></span> Essayage</span>
  </div>
  <div class="btn-row">
    <button class="btn secondary" onclick="A.exportAllICS()">📲 Exporter tout vers le calendrier iPhone</button>
  </div>`;

  // jour sélectionné
  if (sel) {
    const evs = evByDay[sel] || [];
    html += `<h2>${fmtDate(sel)}</h2>`;
    if (!evs.length) html += '<div class="empty" style="padding:14px">Rien ce jour-là.</div>';
    for (const ev of evs) {
      html += `<div class="card ${ev.resaId ? 'tappable' : ''}" ${ev.resaId ? `onclick="A.openResa('${ev.resaId}')"` : ''}>
        <div class="title" style="font-size:0.95rem">${escapeHtml(ev.titre)}</div>
        ${ev.sub ? `<div class="sub2">${escapeHtml(ev.sub)}</div>` : ''}
      </div>`;
    }
  }

  // prochains évènements
  const horizon = Math.max(...SETTINGS.rappelsJours, 14);
  const upcoming = Object.keys(evByDay).filter(iso => { const d = daysUntil(iso); return d >= 0 && d <= horizon; }).sort();
  html += `<h2>Prochains jours <span class="sub">(${horizon} j)</span></h2>`;
  if (!upcoming.length) html += '<div class="empty" style="padding:14px">Rien de prévu prochainement.</div>';
  for (const iso of upcoming) {
    const d = daysUntil(iso);
    for (const ev of evByDay[iso]) {
      html += `<div class="card ${ev.resaId ? 'tappable' : ''}" ${ev.resaId ? `onclick="A.openResa('${ev.resaId}')"` : ''}>
        <div class="spread">
          <div>
            <div class="title" style="font-size:0.95rem">${escapeHtml(ev.titre)}</div>
            <div class="sub2">${fmtDate(iso)}${ev.sub ? ' · ' + escapeHtml(ev.sub) : ''}</div>
          </div>
          <span class="pill ${d === 0 ? 'red' : (d <= 2 ? 'gold' : 'grey')}">${d === 0 ? "Aujourd'hui" : 'J-' + d}</span>
        </div>
      </div>`;
    }
  }

  view.innerHTML = html;
}

A.calNav = function (delta) {
  state.calMonth = new Date(state.calMonth.getFullYear(), state.calMonth.getMonth() + delta, 1);
  render();
};

A.selectDay = function (iso) {
  state.calSelected = (state.calSelected === iso) ? null : iso;
  render();
};

/* ============================================================
   VUE : essayages
   ============================================================ */

function renderEssaiCard(e, byId) {
  let nom, sousTitre;
  if (e.clientId && byId[e.clientId]) {
    const c = byId[e.clientId];
    nom = (c.prenom + ' ' + c.nom).trim();
    sousTitre = 'Cliente existante';
  } else if (e.prospect) {
    nom = ((e.prospect.prenom || '') + ' ' + (e.prospect.nom || '')).trim() || 'Prospect';
    sousTitre = 'Nouvelle cliente potentielle' + (e.prospect.telephone ? ' · ' + e.prospect.telephone : '');
  } else { nom = '?'; sousTitre = ''; }

  const stMap = { prevu: ['gold', 'Prévu'], fait: ['green', 'Fait ✓'], annule: ['grey', 'Annulé'] };
  const [cls, label] = stMap[e.statut || 'prevu'];

  return `<div class="card tappable" onclick="A.openEssaiForm('${e.id}')">
    <div class="spread">
      <div>
        <div class="title">${escapeHtml(nom)}</div>
        <div class="sub2">${escapeHtml(sousTitre)}</div>
        <div class="sub2">📅 ${fmtDate(e.date)}${e.heure ? ' à ' + e.heure : ''}${e.caftans ? ' · 👗 ' + escapeHtml(e.caftans) : ''}</div>
        ${e.notes ? `<div class="sub2" style="font-style:italic">${escapeHtml(e.notes)}</div>` : ''}
      </div>
      <span class="pill ${cls}">${label}</span>
    </div>
  </div>`;
}

async function renderEssayages(view) {
  const [clients, essais] = await Promise.all([dbAll('clients'), dbAll('essayages')]);
  const byId = {}; clients.forEach(c => byId[c.id] = c);

  const futurs = essais.filter(e => e.statut !== 'annule' && daysUntil(e.date) >= 0)
    .sort((a, b) => (a.date + (a.heure || '')).localeCompare(b.date + (b.heure || '')));
  const passes = essais.filter(e => e.statut === 'annule' || daysUntil(e.date) < 0)
    .sort((a, b) => (b.date + (b.heure || '')).localeCompare(a.date + (a.heure || '')));

  let html = '<h1>Essayages</h1>';
  html += `<h2>À venir <span class="sub">(${futurs.length})</span></h2>`;
  if (!futurs.length) html += '<div class="empty"><span class="big-ico">✨</span>Aucun essayage prévu.<br>Appuyez sur <b>+</b> pour en programmer un.</div>';
  for (const e of futurs) html += renderEssaiCard(e, byId);

  if (passes.length) {
    html += `<h2>Passés / annulés <span class="sub">(${passes.length})</span></h2>`;
    for (const e of passes.slice(0, 20)) html += renderEssaiCard(e, byId);
  }
  html += '<button class="fab" onclick="A.openEssaiForm()">+</button>';
  view.innerHTML = html;
}

A.openEssaiForm = async function (id) {
  const e = id ? await dbGet('essayages', id) : {};
  const clients = (await dbAll('clients')).sort((a, b) => (a.nom + a.prenom).localeCompare(b.nom + b.prenom, 'fr'));
  const isProspect = !e.clientId && (id ? true : false);
  const pr = e.prospect || {};
  openModal(`
    <h2>${id ? "Modifier l'essayage" : 'Nouvel essayage'}</h2>
    <label class="field"><span>Qui vient essayer ?</span>
      <select id="e-mode" onchange="A.essaiModeChange()">
        <option value="client" ${!isProspect ? 'selected' : ''}>Cliente existante</option>
        <option value="prospect" ${isProspect ? 'selected' : ''}>Nouvelle cliente potentielle</option>
      </select>
    </label>
    <div id="e-client-wrap" style="display:${isProspect ? 'none' : 'block'}">
      <label class="field"><span>Cliente</span>
        <select id="e-client">${clients.length ? clients.map(c => `<option value="${c.id}" ${e.clientId === c.id ? 'selected' : ''}>${escapeHtml(c.prenom + ' ' + c.nom)}</option>`).join('') : '<option value="">Aucune cliente — utilisez "Nouvelle cliente potentielle"</option>'}</select>
      </label>
    </div>
    <div id="e-prospect-wrap" style="display:${isProspect ? 'block' : 'none'}">
      <div class="field-row">
        <label class="field"><span>Prénom</span><input type="text" id="e-pr-prenom" value="${escapeAttr(pr.prenom || '')}"></label>
        <label class="field"><span>Nom</span><input type="text" id="e-pr-nom" value="${escapeAttr(pr.nom || '')}"></label>
      </div>
      <div class="field-row">
        <label class="field"><span>Téléphone</span><input type="tel" id="e-pr-tel" value="${escapeAttr(pr.telephone || '')}"></label>
        <label class="field"><span>Email</span><input type="email" id="e-pr-email" value="${escapeAttr(pr.email || '')}"></label>
      </div>
    </div>
    <div class="field-row">
      <label class="field"><span>Date *</span><input type="date" id="e-date" value="${e.date || ''}"></label>
      <label class="field"><span>Heure</span><input type="time" id="e-heure" value="${e.heure || ''}"></label>
    </div>
    <label class="field"><span>Caftans à essayer</span><input type="text" id="e-caftans" value="${escapeAttr(e.caftans || '')}" placeholder="Ex : modèle doré + modèle bleu nuit"></label>
    <label class="field"><span>Notes / résultat</span><textarea id="e-notes" placeholder="Ex : a aimé le doré, hésite pour la date…">${escapeHtml(e.notes || '')}</textarea></label>
    ${id ? `<label class="field"><span>Statut</span>
      <select id="e-statut">
        <option value="prevu" ${e.statut === 'prevu' ? 'selected' : ''}>Prévu</option>
        <option value="fait" ${e.statut === 'fait' ? 'selected' : ''}>Fait</option>
        <option value="annule" ${e.statut === 'annule' ? 'selected' : ''}>Annulé</option>
      </select></label>` : ''}
    <div class="btn-row">
      <button class="btn outline" onclick="A.closeModal()">Annuler</button>
      <button class="btn" onclick="A.saveEssai('${id || ''}')">Enregistrer</button>
    </div>
    ${id && !e.clientId ? `<button class="btn secondary block" style="margin-top:4px" onclick="A.prospectToClient('${id}')">👤 Créer la fiche cliente à partir de ce prospect</button>` : ''}
    ${id ? `<button class="btn danger block" style="margin-top:8px" onclick="A.deleteEssai('${id}')">🗑 Supprimer l'essayage</button>` : ''}
  `);
};

A.essaiModeChange = function () {
  const mode = val('e-mode');
  document.getElementById('e-client-wrap').style.display = mode === 'client' ? 'block' : 'none';
  document.getElementById('e-prospect-wrap').style.display = mode === 'prospect' ? 'block' : 'none';
};

A.saveEssai = async function (id) {
  const date = val('e-date');
  if (!date) { alert("Indiquez la date de l'essayage."); return; }
  const e = id ? await dbGet('essayages', id) : { id: uid(), statut: 'prevu', createdAt: new Date().toISOString() };
  const mode = val('e-mode');
  if (mode === 'client') {
    const cid = val('e-client');
    if (!cid) { alert('Sélectionnez une cliente ou choisissez "Nouvelle cliente potentielle".'); return; }
    e.clientId = cid;
    e.prospect = null;
  } else {
    e.clientId = null;
    e.prospect = {
      prenom: val('e-pr-prenom'), nom: val('e-pr-nom'),
      telephone: val('e-pr-tel'), email: val('e-pr-email')
    };
    if (!e.prospect.prenom && !e.prospect.nom) { alert('Indiquez au moins un prénom ou un nom.'); return; }
  }
  e.date = date;
  e.heure = val('e-heure');
  e.caftans = val('e-caftans');
  e.notes = val('e-notes');
  if (id) e.statut = val('e-statut') || e.statut;
  await dbPut('essayages', e);
  closeModal();
  render();
};

A.deleteEssai = async function (id) {
  if (!confirm('Supprimer cet essayage ?')) return;
  await dbDel('essayages', id);
  closeModal();
  render();
};

A.prospectToClient = async function (essaiId) {
  const e = await dbGet('essayages', essaiId);
  if (!e || !e.prospect) return;
  const c = {
    id: uid(),
    prenom: e.prospect.prenom || '', nom: e.prospect.nom || '',
    telephone: e.prospect.telephone || '', email: e.prospect.email || '',
    adresse: '', pieceType: 'CNI', pieceNum: '',
    notes: 'Créée depuis un essayage du ' + fmtDate(e.date),
    createdAt: new Date().toISOString()
  };
  await dbPut('clients', c);
  e.clientId = c.id;
  e.prospect = null;
  await dbPut('essayages', e);
  closeModal();
  state.tab = 'clients';
  state.clientId = c.id;
  render();
};

/* ============================================================
   VUE : emails à envoyer
   ============================================================ */

async function computeDue() {
  const [clients, resas] = await Promise.all([dbAll('clients'), dbAll('reservations')]);
  return computeDueEmails(clients, resas, SETTINGS);
}

async function refreshEmailBadge() {
  try {
    const due = await computeDue();
    let n = due.length;
    if (recapIsDue()) n++;
    const b = document.getElementById('email-badge');
    if (n > 0) { b.textContent = n; b.classList.remove('hidden'); }
    else b.classList.add('hidden');
  } catch (e) { /* silencieux */ }
}

function recapIsDue() {
  if (!SETTINGS.recap.actif) return false;
  const now = new Date();
  const jour = (now.getDay() + 6) % 7 + 1; // 1 = lundi
  if (jour < SETTINGS.recap.jour) return false;
  return SETTINGS.lastRecapWeek !== weekKey(now);
}

async function renderEmails(view) {
  dueEmailsCache = await computeDue();
  const autoOk = !!(SETTINGS.emailjs.publicKey && SETTINGS.emailjs.serviceId && SETTINGS.emailjs.templateId);

  let html = '<h1>Emails à envoyer</h1>';
  html += `<div class="help">Les emails sont préparés automatiquement selon vos réglages (confirmation à la création, rappels à ${(SETTINGS.emails.rappel.offsets || []).map(o => 'J-' + o).join(' et ')}).
  ${autoOk ? 'Envoi en 1 clic activé ✓' : 'Astuce : « 📧 Mail » ouvre l\'app Mail avec tout pré-rempli. Pour un envoi en 1 clic, configurez EmailJS dans les Réglages.'}</div>`;

  // Récap hebdomadaire
  if (recapIsDue()) {
    html += `<div class="card email-card" style="border:1.5px solid var(--gold)">
      <div class="spread"><span class="pill gold">Récap de la semaine</span></div>
      <div class="sub2" style="margin-top:6px">Le récapitulatif hebdomadaire des essayages et réservations est prêt.</div>
      <div class="btn-row">
        <button class="btn small" onclick="A.sendRecap()">📧 Envoyer le récap</button>
        <button class="btn outline small" onclick="A.previewRecap()">👁 Aperçu</button>
        <button class="btn outline small" onclick="A.skipRecap()">Ignorer cette semaine</button>
      </div>
    </div>`;
  }

  if (!dueEmailsCache.length) {
    html += '<div class="empty"><span class="big-ico">✅</span>Aucun email en attente.<br>Tout est à jour !</div>';
  }

  dueEmailsCache.forEach((m, i) => {
    html += `<div class="card email-card">
      <div class="spread">
        <span class="pill ${m.type === 'confirmation' ? 'green' : 'gold'}">${escapeHtml(m.label)}</span>
        <span class="sub2">${escapeHtml(m.clientNom)}</span>
      </div>
      <div class="title" style="font-size:0.92rem;margin-top:8px">${escapeHtml(m.sujet)}</div>
      <div class="sub2">À : ${escapeHtml(m.to)}</div>
      <div class="preview">${escapeHtml(m.corps)}</div>
      <div class="btn-row">
        ${autoOk ? `<button class="btn small" onclick="A.sendAuto(${i})">⚡ Envoyer</button>` : ''}
        <button class="btn ${autoOk ? 'secondary' : ''} small" onclick="A.sendMailto(${i})">📧 Mail</button>
        <button class="btn outline small" onclick="A.markSent(${i})">✓ Déjà envoyé</button>
      </div>
    </div>`;
  });

  html += `<div class="btn-row" style="margin-top:16px">
    <button class="btn outline" onclick="A.previewRecap()">👁 Générer le récap de la semaine maintenant</button>
  </div>`;
  view.innerHTML = html;
}

async function markEmailSent(m) {
  const r = await dbGet('reservations', m.resaId);
  r.emailsEnvoyes = r.emailsEnvoyes || { confirmation: null, rappels: {} };
  if (m.type === 'confirmation') r.emailsEnvoyes.confirmation = new Date().toISOString();
  else {
    r.emailsEnvoyes.rappels = r.emailsEnvoyes.rappels || {};
    r.emailsEnvoyes.rappels[String(m.offset)] = new Date().toISOString();
  }
  await dbPut('reservations', r);
}

A.sendMailto = async function (i) {
  const m = dueEmailsCache[i];
  if (!m) return;
  window.location.href = buildMailto(m.to, m.sujet, m.corps);
  setTimeout(async () => {
    if (confirm('Marquer cet email comme envoyé ?')) {
      await markEmailSent(m);
      render();
    }
  }, 800);
};

A.sendAuto = async function (i) {
  const m = dueEmailsCache[i];
  if (!m) return;
  try {
    await sendViaEmailJS(SETTINGS, m.to, m.sujet, m.corps);
    await markEmailSent(m);
    render();
  } catch (e) {
    alert('Échec de l\'envoi : ' + e.message);
  }
};

A.markSent = async function (i) {
  const m = dueEmailsCache[i];
  if (!m) return;
  await markEmailSent(m);
  render();
};

/* ---------- Récapitulatif hebdomadaire ---------- */

async function getRecap() {
  const [clients, resas, essais] = await Promise.all([dbAll('clients'), dbAll('reservations'), dbAll('essayages')]);
  return buildRecap(clients, resas, essais, SETTINGS);
}

A.previewRecap = async function () {
  const recap = await getRecap();
  openModal(`
    <h2>Récap de la semaine</h2>
    <div class="card"><div class="title" style="font-size:0.92rem">${escapeHtml(recap.sujet)}</div>
    <div class="preview" style="max-height:none">${escapeHtml(recap.corps)}</div></div>
    <div class="btn-row">
      <button class="btn outline" onclick="A.closeModal()">Fermer</button>
      <button class="btn" onclick="A.sendRecap()">📧 Envoyer</button>
    </div>
  `);
};

A.sendRecap = async function () {
  const recap = await getRecap();
  const dest = SETTINGS.recap.destinataire || SETTINGS.boutique.email;
  if (!dest) {
    alert('Indiquez d\'abord votre adresse email dans Réglages → Récap hebdomadaire.');
    state.tab = 'reglages'; closeModal(); render();
    return;
  }
  const autoOk = !!(SETTINGS.emailjs.publicKey && SETTINGS.emailjs.serviceId && SETTINGS.emailjs.templateId);
  try {
    if (autoOk) {
      await sendViaEmailJS(SETTINGS, dest, recap.sujet, recap.corps);
    } else {
      window.location.href = buildMailto(dest, recap.sujet, recap.corps);
    }
    SETTINGS.lastRecapWeek = weekKey(new Date());
    await saveSettings(SETTINGS);
    closeModal();
    render();
  } catch (e) {
    alert('Échec de l\'envoi : ' + e.message);
  }
};

A.skipRecap = async function () {
  SETTINGS.lastRecapWeek = weekKey(new Date());
  await saveSettings(SETTINGS);
  render();
};

/* ============================================================
   VUE : réglages
   ============================================================ */

async function renderSettings(view) {
  const s = SETTINGS;
  const phHelp = `<div class="help">Variables disponibles : <code class="ph-code">{prenom}</code> <code class="ph-code">{nom}</code> <code class="ph-code">{caftan}</code> <code class="ph-code">{date_recuperation}</code> <code class="ph-code">{date_retour}</code> <code class="ph-code">{montant_total}</code> <code class="ph-code">{reste_a_payer}</code> <code class="ph-code">{acompte}</code> <code class="ph-code">{caution}</code> <code class="ph-code">{boutique}</code></div>`;

  let html = `<h1>Réglages</h1>

  <h2>Ma boutique</h2>
  <div class="card">
    <label class="field"><span>Nom de la boutique</span><input type="text" id="s-nom" value="${escapeAttr(s.boutique.nom)}"></label>
    <label class="field"><span>Mon email (récap, copies)</span><input type="email" id="s-email" value="${escapeAttr(s.boutique.email)}"></label>
  </div>

  <h2>Mes comptes bancaires</h2>
  <div class="card">
    <div class="help">Utilisés pour indiquer quel compte a été crédité (paiements CB / virement).</div>
    <div class="tag-list">${s.comptes.map((cp, i) => `<span class="tag">${escapeHtml(cp)} <button onclick="A.removeCompte(${i})">✕</button></span>`).join('')}</div>
    <div class="row">
      <input type="text" id="s-new-compte" placeholder="Ex : Compte BNP perso" class="grow">
      <button class="btn small" onclick="A.addCompte()">Ajouter</button>
    </div>
  </div>

  <h2>Devises</h2>
  <div class="card">
    <div class="tag-list">${s.devises.map((d, i) => `<span class="tag">${escapeHtml(d)} <button onclick="A.removeDevise(${i})">✕</button></span>`).join('')}</div>
    <div class="row">
      <input type="text" id="s-new-devise" placeholder="Code (EUR, MAD, GBP…)" maxlength="3" class="grow">
      <button class="btn small" onclick="A.addDevise()">Ajouter</button>
    </div>
  </div>

  <h2>Rappels (app + calendrier iPhone)</h2>
  <div class="card">
    <div class="help">Jours avant la location où vous voulez être prévenue (bandeaux dans l'app + alarmes lors de l'export vers le calendrier iPhone).</div>
    <label class="field"><span>Jours avant (séparés par des virgules)</span>
      <input type="text" id="s-rappels" value="${escapeAttr(s.rappelsJours.join(', '))}" placeholder="Ex : 1, 5, 10"></label>
  </div>

  <h2>Email de confirmation</h2>
  <div class="card">
    <label class="check"><input type="checkbox" id="s-conf-actif" ${s.emails.confirmation.actif ? 'checked' : ''}> Activer (proposé dès la création d'une réservation)</label>
    <label class="field"><span>Sujet</span><input type="text" id="s-conf-sujet" value="${escapeAttr(s.emails.confirmation.sujet)}"></label>
    <label class="field"><span>Contenu</span><textarea id="s-conf-corps" style="min-height:150px">${escapeHtml(s.emails.confirmation.corps)}</textarea></label>
    ${phHelp}
  </div>

  <h2>Emails de rappel</h2>
  <div class="card">
    <label class="check"><input type="checkbox" id="s-rap-actif" ${s.emails.rappel.actif ? 'checked' : ''}> Activer</label>
    <label class="field"><span>Envoyer à (jours avant la récupération, séparés par des virgules)</span>
      <input type="text" id="s-rap-offsets" value="${escapeAttr((s.emails.rappel.offsets || []).join(', '))}" placeholder="Ex : 7, 1"></label>
    <label class="field"><span>Sujet</span><input type="text" id="s-rap-sujet" value="${escapeAttr(s.emails.rappel.sujet)}"></label>
    <label class="field"><span>Contenu</span><textarea id="s-rap-corps" style="min-height:150px">${escapeHtml(s.emails.rappel.corps)}</textarea></label>
    ${phHelp}
  </div>

  <h2>Récap hebdomadaire</h2>
  <div class="card">
    <label class="check"><input type="checkbox" id="s-recap-actif" ${s.recap.actif ? 'checked' : ''}> Activer (proposé chaque début de semaine)</label>
    <label class="field"><span>À partir de quel jour</span>
      <select id="s-recap-jour">${['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'].map((j, i) => `<option value="${i + 1}" ${s.recap.jour === i + 1 ? 'selected' : ''}>${j}</option>`).join('')}</select></label>
    <label class="field"><span>Destinataire (vide = email de la boutique)</span>
      <input type="email" id="s-recap-dest" value="${escapeAttr(s.recap.destinataire)}"></label>
  </div>

  <h2>Envoi automatique (EmailJS — gratuit)</h2>
  <div class="card">
    <div class="help">Sans configuration, les emails s'ouvrent dans l'app Mail (pré-remplis, il suffit d'appuyer sur Envoyer).<br><br>
    Pour un envoi en <b>1 clic depuis l'app</b> : créez un compte gratuit sur <b>emailjs.com</b> (200 emails/mois), connectez votre Gmail, créez un template avec les variables <code class="ph-code">{{to_email}}</code> (champ "To"), <code class="ph-code">{{subject}}</code> (sujet) et <code class="ph-code">{{message}}</code> (contenu), puis recopiez les 3 clés ci-dessous.</div>
    <label class="field"><span>Public key</span><input type="text" id="s-ejs-pub" value="${escapeAttr(s.emailjs.publicKey)}"></label>
    <label class="field"><span>Service ID</span><input type="text" id="s-ejs-srv" value="${escapeAttr(s.emailjs.serviceId)}"></label>
    <label class="field"><span>Template ID</span><input type="text" id="s-ejs-tpl" value="${escapeAttr(s.emailjs.templateId)}"></label>
  </div>

  <button class="btn block" onclick="A.saveSettingsForm()">💾 Enregistrer les réglages</button>

  <h2>Sauvegarde fichier</h2>
  <div class="card">
    <div class="help">⚠️ Vos données sont stockées sur cet appareil. Exportez régulièrement une sauvegarde (elle inclut tout : clientes, réservations, essayages, photos, réglages).<br>
    📱 Sur iPhone : choisissez « Enregistrer dans Fichiers » → iCloud Drive.<br>
    💻 Sur ordinateur : le fichier se télécharge dans le dossier Téléchargements.</div>
    <div class="sub2" style="margin-bottom:8px">Dernière sauvegarde fichier : <b>${s.sauvegarde.lastLocal ? new Date(s.sauvegarde.lastLocal).toLocaleString('fr-FR') : 'jamais'}</b></div>
    <div class="btn-row">
      <button class="btn secondary" onclick="A.exportBackup()">⬇️ Exporter une sauvegarde</button>
      <label class="btn outline">⬆️ Restaurer<input type="file" accept=".json,application/json" hidden onchange="A.importBackup(this)"></label>
    </div>
  </div>

  <h2>Sauvegarde cloud automatique ☁️</h2>
  <div class="card">
    <div class="help">Recommandé : vos données sont copiées automatiquement (1×/jour à l'ouverture de l'app) dans un espace <b>privé et gratuit</b> sur GitHub. Même si vous supprimez l'application, tout se restaure en 1 clic.<br><br>
    Configuration (détaillée dans le guide d'installation) : créez un dépôt GitHub <b>privé</b> nommé <code class="ph-code">caftans-donnees</code> + un jeton d'accès, puis remplissez ci-dessous et enregistrez les réglages.</div>
    <label class="field"><span>Dépôt (format : pseudo/caftans-donnees)</span>
      <input type="text" id="s-gh-repo" value="${escapeAttr(s.sauvegarde.github.repo)}" placeholder="monpseudo/caftans-donnees" autocapitalize="off"></label>
    <label class="field"><span>Jeton d'accès (token)</span>
      <input type="text" id="s-gh-token" value="${escapeAttr(s.sauvegarde.github.token)}" placeholder="ghp_…" autocapitalize="off"></label>
    <div class="sub2" style="margin-bottom:8px">Dernière sauvegarde cloud : <b>${s.sauvegarde.lastCloud ? new Date(s.sauvegarde.lastCloud).toLocaleString('fr-FR') : 'jamais'}</b></div>
    <div class="btn-row">
      <button class="btn secondary" onclick="A.saveSettingsQuiet().then(()=>A.cloudBackup())">☁️ Sauvegarder maintenant</button>
      <button class="btn outline" onclick="A.saveSettingsQuiet().then(()=>A.cloudRestore())">⬇️ Restaurer depuis le cloud</button>
    </div>
  </div>`;

  view.innerHTML = html;
}

function parseDaysList(str) {
  return [...new Set(String(str).split(',').map(x => parseInt(x.trim(), 10)).filter(n => !isNaN(n) && n >= 0 && n <= 365))].sort((a, b) => a - b);
}

function readSettingsForm() {
  SETTINGS.boutique.nom = val('s-nom');
  SETTINGS.boutique.email = val('s-email');
  SETTINGS.rappelsJours = parseDaysList(val('s-rappels'));
  if (!SETTINGS.rappelsJours.length) SETTINGS.rappelsJours = [1];
  SETTINGS.emails.confirmation.actif = checked('s-conf-actif');
  SETTINGS.emails.confirmation.sujet = val('s-conf-sujet');
  SETTINGS.emails.confirmation.corps = document.getElementById('s-conf-corps').value;
  SETTINGS.emails.rappel.actif = checked('s-rap-actif');
  SETTINGS.emails.rappel.offsets = parseDaysList(val('s-rap-offsets'));
  if (!SETTINGS.emails.rappel.offsets.length) SETTINGS.emails.rappel.offsets = [1];
  SETTINGS.emails.rappel.sujet = val('s-rap-sujet');
  SETTINGS.emails.rappel.corps = document.getElementById('s-rap-corps').value;
  SETTINGS.recap.actif = checked('s-recap-actif');
  SETTINGS.recap.jour = parseInt(val('s-recap-jour'), 10) || 1;
  SETTINGS.recap.destinataire = val('s-recap-dest');
  SETTINGS.emailjs.publicKey = val('s-ejs-pub');
  SETTINGS.emailjs.serviceId = val('s-ejs-srv');
  SETTINGS.emailjs.templateId = val('s-ejs-tpl');
  SETTINGS.sauvegarde.github.repo = val('s-gh-repo');
  SETTINGS.sauvegarde.github.token = val('s-gh-token');
}

A.saveSettingsForm = async function () {
  readSettingsForm();
  await saveSettings(SETTINGS);
  alert('Réglages enregistrés ✓');
  render();
};

/* Enregistre les réglages sans alerte (utilisé par les boutons cloud) */
A.saveSettingsQuiet = async function () {
  readSettingsForm();
  await saveSettings(SETTINGS);
};

A.addCompte = async function () {
  const v = val('s-new-compte');
  if (!v) return;
  SETTINGS.comptes.push(v);
  await saveSettings(SETTINGS);
  render();
};
A.removeCompte = async function (i) {
  SETTINGS.comptes.splice(i, 1);
  await saveSettings(SETTINGS);
  render();
};
A.addDevise = async function () {
  const v = val('s-new-devise').toUpperCase();
  if (!v || SETTINGS.devises.includes(v)) return;
  SETTINGS.devises.push(v);
  await saveSettings(SETTINGS);
  render();
};
A.removeDevise = async function (i) {
  if (SETTINGS.devises.length <= 1) { alert('Gardez au moins une devise.'); return; }
  SETTINGS.devises.splice(i, 1);
  await saveSettings(SETTINGS);
  render();
};

/* ---------- Sauvegarde / restauration ---------- */

function blobToDataURL(blob) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(fr.result);
    fr.onerror = rej;
    fr.readAsDataURL(blob);
  });
}

function dataURLToBlob(durl) {
  const [head, data] = durl.split(',');
  const mime = head.match(/:(.*?);/)[1];
  const bin = atob(data);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

async function buildBackupObject() {
  const [clients, resas, essais, photos] = await Promise.all([
    dbAll('clients'), dbAll('reservations'), dbAll('essayages'), dbAll('photos')
  ]);
  const photosOut = [];
  for (const p of photos) {
    photosOut.push({ id: p.id, data: await blobToDataURL(p.blob) });
  }
  return {
    app: 'caftan-location', version: 1, date: new Date().toISOString(),
    settings: SETTINGS, clients, reservations: resas, essayages: essais, photos: photosOut
  };
}

async function applyBackup(backup) {
  if (backup.app !== 'caftan-location') throw new Error('Fichier de sauvegarde invalide.');
  for (const store of ['clients', 'reservations', 'essayages', 'photos']) {
    for (const row of await dbAll(store)) await dbDel(store, row.id);
  }
  for (const c of backup.clients || []) await dbPut('clients', c);
  for (const r of backup.reservations || []) await dbPut('reservations', r);
  for (const e of backup.essayages || []) await dbPut('essayages', e);
  for (const p of backup.photos || []) await dbPut('photos', { id: p.id, blob: dataURLToBlob(p.data) });
  if (backup.settings) {
    // on garde la config de sauvegarde actuelle (jeton, dépôt) si la sauvegarde n'en a pas
    const cfgActuelle = SETTINGS.sauvegarde;
    SETTINGS = deepMerge(JSON.parse(JSON.stringify(DEFAULT_SETTINGS)), backup.settings);
    if (!cloudConfigured(SETTINGS) && cfgActuelle) SETTINGS.sauvegarde.github = cfgActuelle.github;
    await saveSettings(SETTINGS);
  }
}

A.exportBackup = async function () {
  const backup = await buildBackupObject();
  const json = JSON.stringify(backup);
  const nom = 'sauvegarde-caftans-' + todayISO() + '.json';
  // Sur iPhone/iPad : feuille de partage (→ "Enregistrer dans Fichiers" = iCloud Drive)
  const file = new File([json], nom, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Sauvegarde Caftans' });
    } catch (e) {
      if (e.name !== 'AbortError') downloadFile(nom, json, 'application/json');
      else { return; } // partage annulé par l'utilisatrice
    }
  } else {
    downloadFile(nom, json, 'application/json');
  }
  SETTINGS.sauvegarde.lastLocal = new Date().toISOString();
  await saveSettings(SETTINGS);
  render();
};

A.importBackup = async function (input) {
  const file = input.files && input.files[0];
  if (!file) return;
  if (!confirm('Restaurer cette sauvegarde ? Les données actuelles seront remplacées.')) { input.value = ''; return; }
  try {
    await applyBackup(JSON.parse(await file.text()));
    alert('Sauvegarde restaurée ✓');
    state.tab = 'clients'; state.clientId = null; state.resaId = null;
    render();
  } catch (e) {
    alert('Échec de la restauration : ' + e.message);
  }
  input.value = '';
};

/* ---------- Sauvegarde cloud (GitHub privé) ---------- */

A.cloudBackup = async function (silencieux) {
  if (!cloudConfigured(SETTINGS)) {
    if (!silencieux) alert('Configurez d\'abord le jeton et le dépôt dans Réglages → Sauvegarde cloud.');
    return false;
  }
  try {
    const backup = await buildBackupObject();
    await cloudBackupSave(SETTINGS.sauvegarde.github, JSON.stringify(backup));
    SETTINGS.sauvegarde.lastCloud = new Date().toISOString();
    await saveSettings(SETTINGS);
    if (!silencieux) { alert('Sauvegarde cloud effectuée ✓'); render(); }
    return true;
  } catch (e) {
    if (!silencieux) alert('Échec de la sauvegarde cloud : ' + e.message);
    return false;
  }
};

A.cloudRestore = async function () {
  if (!cloudConfigured(SETTINGS)) {
    alert('Configurez d\'abord le jeton et le dépôt dans Réglages → Sauvegarde cloud.');
    return;
  }
  if (!confirm('Restaurer la dernière sauvegarde cloud ? Les données actuelles de cet appareil seront remplacées.')) return;
  try {
    const backup = await cloudBackupLoad(SETTINGS.sauvegarde.github);
    const quand = backup.date ? new Date(backup.date).toLocaleString('fr-FR') : '?';
    if (!confirm('Sauvegarde trouvée (du ' + quand + ', ' + (backup.clients || []).length + ' cliente(s), ' + (backup.reservations || []).length + ' réservation(s)). Restaurer ?')) return;
    await applyBackup(backup);
    alert('Sauvegarde cloud restaurée ✓');
    state.tab = 'clients'; state.clientId = null; state.resaId = null;
    render();
  } catch (e) {
    alert('Échec de la restauration : ' + e.message);
  }
};

/* Sauvegarde cloud automatique : au plus une fois par jour, à l'ouverture */
async function autoCloudBackup() {
  if (!cloudConfigured(SETTINGS)) return;
  const last = SETTINGS.sauvegarde.lastCloud;
  if (last && (Date.now() - new Date(last).getTime()) < 20 * 3600 * 1000) return;
  const ok = await A.cloudBackup(true);
  if (ok) {
    const wrap = document.getElementById('banners');
    const div = document.createElement('div');
    div.className = 'banner';
    div.style.background = 'var(--green-soft)';
    div.style.borderColor = '#bfdec1';
    div.style.color = 'var(--green)';
    div.innerHTML = '☁️ Sauvegarde cloud automatique effectuée ✓ <button onclick="this.parentElement.remove()">✕</button>';
    wrap.appendChild(div);
    setTimeout(() => div.remove(), 6000);
  }
}

/* ============================================================
   Bandeaux de rappel (en haut de l'app)
   ============================================================ */

async function showBanners() {
  const wrap = document.getElementById('banners');
  wrap.innerHTML = '';
  const dismissed = JSON.parse(sessionStorage.getItem('dismissedBanners') || '[]');
  const [clients, resas, essais] = await Promise.all([dbAll('clients'), dbAll('reservations'), dbAll('essayages')]);
  const byId = {}; clients.forEach(c => byId[c.id] = c);
  const items = [];

  for (const r of resas) {
    if (r.annulee) continue;
    const d = daysUntil(r.dateRecuperation);
    if (d !== null && d >= 0 && SETTINGS.rappelsJours.includes(d)) {
      const c = byId[r.clientId];
      items.push({
        key: 'r-' + r.id + '-' + d,
        txt: '👗 ' + (c ? c.prenom + ' ' + c.nom : '?') + ' — récupération ' + (d === 0 ? "aujourd'hui" : 'dans ' + d + ' jour' + (d > 1 ? 's' : '')),
        onclick: `A.openResa('${r.id}')`
      });
    }
  }
  for (const e of essais) {
    if (e.statut !== 'prevu') continue;
    const d = daysUntil(e.date);
    if (d === 0 || d === 1) {
      let nom = e.clientId && byId[e.clientId] ? byId[e.clientId].prenom + ' ' + byId[e.clientId].nom
        : (e.prospect ? (e.prospect.prenom || '') + ' ' + (e.prospect.nom || '') : '?');
      items.push({
        key: 'e-' + e.id + '-' + d,
        txt: '✨ Essayage ' + (d === 0 ? "aujourd'hui" : 'demain') + (e.heure ? ' à ' + e.heure : '') + ' — ' + nom.trim(),
        onclick: `A.go('essayages')`
      });
    }
  }

  // Rappel de sauvegarde : si pas de cloud configuré et pas d'export depuis 7 jours
  const aDesDonnees = clients.length || resas.length || essais.length;
  if (aDesDonnees && !cloudConfigured(SETTINGS)) {
    const last = SETTINGS.sauvegarde.lastLocal;
    if (!last || (Date.now() - new Date(last).getTime()) > 7 * 86400000) {
      items.push({
        key: 'backup-' + weekKey(new Date()),
        txt: '💾 Pensez à faire une sauvegarde de vos données (Réglages)',
        onclick: `A.go('reglages')`
      });
    }
  }

  for (const it of items) {
    if (dismissed.includes(it.key)) continue;
    const div = document.createElement('div');
    div.className = 'banner';
    div.innerHTML = `<span style="cursor:pointer" onclick="${it.onclick}">${escapeHtml(it.txt)}</span><button onclick="A.dismissBanner('${it.key}', this)">✕</button>`;
    wrap.appendChild(div);
  }

  // Notifications navigateur (si autorisées)
  if ('Notification' in window && Notification.permission === 'granted') {
    const notified = JSON.parse(localStorage.getItem('notified') || '[]');
    for (const it of items) {
      if (!notified.includes(it.key)) {
        try { new Notification('Caftan Location', { body: it.txt }); } catch (e) {}
        notified.push(it.key);
      }
    }
    localStorage.setItem('notified', JSON.stringify(notified.slice(-200)));
  }
}

A.dismissBanner = function (key, btn) {
  const dismissed = JSON.parse(sessionStorage.getItem('dismissedBanners') || '[]');
  dismissed.push(key);
  sessionStorage.setItem('dismissedBanners', JSON.stringify(dismissed));
  btn.parentElement.remove();
};

/* ============================================================
   Initialisation
   ============================================================ */

(async function init() {
  await openDB();
  SETTINGS = await getSettings();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  // Stockage persistant (évite que Safari ne purge les données)
  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persist().catch(() => {});
  }
  if ('Notification' in window && Notification.permission === 'default') {
    // on demandera plus tard, au premier vrai usage
  }

  await render();
  showBanners();
  autoCloudBackup();
})();
