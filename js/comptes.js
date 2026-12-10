/* GoalieTrack : écrans des comptes (Supabase).
   Connexion, mot de passe oublié, nouveau mot de passe, Rejoindre le club, Administration, Mon club,
   Inviter un gardien, Ma fiche (joueur, lecture seule) et Mon compte. Interface FR / EN.
   index.html appelle GTComptes.install(gt) avec les outils dont ce module a besoin.
   Rappel : ces écrans ne décident d'aucun droit. La base (RLS et fonctions SQL) refuse tout ce qui
   n'est pas autorisé, même si quelqu'un modifie ce fichier dans son navigateur. */
(() => {
'use strict';

/* ---------- Lien d'invitation ----------
   Le token est retiré de l'adresse dès le chargement (historique, captures d'écran) et gardé
   pour cet onglet seulement. Il n'est jamais envoyé ailleurs qu'à l'Edge Function accept-invite. */
const JOIN_KEY = 'goalietrack.join';
function captureJoin(){
  const m = /^#rejoindre\?t=([A-Za-z0-9_-]{43})$/.exec(location.hash);
  if (!m) return;
  try { sessionStorage.setItem(JOIN_KEY, m[1]); } catch {}
  history.replaceState(null, '', location.pathname + location.search + '#rejoindre');
}
captureJoin();
// Lien ouvert alors que le site est déjà chargé dans cet onglet (ce gestionnaire passe avant celui de index.html).
window.addEventListener('hashchange', captureJoin);
const joinToken = () => { try { return sessionStorage.getItem(JOIN_KEY) || ''; } catch { return ''; } };
const clearJoin = () => { try { sessionStorage.removeItem(JOIN_KEY); } catch {} };

/* ---------- Textes FR / EN ---------- */
const DICT = {
  fr: {
    'nav.myCard':'Ma fiche', 'nav.account':'Mon compte', 'nav.admin':'Administration', 'nav.invites':'Invitations', 'nav.club':'Mon club', 'nav.invite':'Inviter un gardien',
    'role.admin':'Admin', 'role.edit':'Entraîneur', 'role.read':'Joueur', 'role.entraineur':'Entraîneur', 'role.joueur':'Gardien',
    'logout':'Se déconnecter', 'loading':'Chargement…', 'cancel':'Annuler', 'save':'Enregistrer', 'back':'Retour à la connexion',
    'email':'E-mail', 'password':'Mot de passe', 'password2':'Confirme le mot de passe', 'pw.rule':'Au moins 10 caractères.',
    'login.title':'Connexion', 'login.submit':'Se connecter', 'login.forgot':'Mot de passe oublié ?',
    'login.noSignup':'Pas encore de compte ? Il faut une invitation de ton entraîneur.', 'login.error':'E-mail ou mot de passe incorrect.',
    'forgot.title':'Mot de passe oublié', 'forgot.text':'Saisis ton e-mail. Si un compte existe, tu recevras un lien pour choisir un nouveau mot de passe.',
    'forgot.submit':'Envoyer le lien', 'forgot.sent':'Si un compte existe pour cette adresse, un e-mail vient de partir. Pense à regarder dans les indésirables.',
    'newpw.title':'Nouveau mot de passe', 'newpw.submit':'Enregistrer le mot de passe', 'newpw.done':'Mot de passe enregistré',
    'pw.short':'Le mot de passe doit avoir au moins 10 caractères.', 'pw.mismatch':'Les deux mots de passe ne sont pas identiques.',
    'noaccess.title':'Compte sans accès', 'noaccess.text':'Ton compte existe, mais il n’est rattaché à aucun club. Demande une invitation à ton entraîneur.',
    'loaderr.title':'Données indisponibles', 'loaderr.text':'Le serveur ne répond pas. Vérifie ta connexion, puis réessaie.', 'retry':'Réessayer', 'refresh':'Actualiser',
    'join.title':'Rejoindre le club', 'join.text':'Tu es invité à rejoindre {club} comme {role}.', 'join.selection':'la sélection {name}', 'join.club':'le club {name}',
    'join.email':'E-mail de l’invitation', 'join.emailNote':'L’adresse est fixée par l’invitation.', 'join.name':'Prénom et nom', 'join.submit':'Créer mon compte',
    'join.existing':'Un compte existe déjà avec cette adresse. Connecte-toi pour accepter l’invitation.', 'join.loginAccept':'Se connecter et accepter',
    'join.accept':'Accepter l’invitation', 'join.wrongUser':'Tu es connecté avec {email}, mais l’invitation est pour {inv}. Déconnecte-toi, puis rouvre le lien.',
    'join.missing':'Lien incomplet. Ouvre à nouveau le lien reçu par e-mail.', 'join.done':'Bienvenue ! Ton accès est prêt.', 'join.until':'Lien valable jusqu’au {date}.',
    'status.en_attente':'En attente', 'status.expiree':'Expirée', 'status.acceptee':'Acceptée', 'status.annulee':'Annulée',
    'admin.title':'Administration', 'admin.clubs':'Clubs et sélections', 'admin.clubName':'Nom', 'admin.kind':'Type', 'kind.club':'Club', 'kind.selection':'Sélection',
    'admin.createClub':'Créer', 'admin.rename':'Renommer', 'admin.renameTitle':'Renommer', 'admin.noClub':'Aucun club. Crée le premier ci-dessous.',
    'admin.goalies':'Gardiens', 'admin.coaches':'Entraîneurs', 'admin.players':'Joueurs', 'admin.members':'Membres', 'admin.journal':'Journal',
    'admin.inviteCoach':'Inviter un entraîneur', 'admin.selectionOf':'Sélection', 'admin.none':'Aucune', 'admin.remove':'Retirer',
    'admin.memberCol':'Nom', 'admin.roleCol':'Rôle', 'admin.clubCol':'Club', 'admin.accountCol':'Compte', 'admin.emptyJournal':'Rien pour l’instant.',
    'journal.at':'Date', 'journal.action':'Action', 'journal.who':'Par', 'journal.target':'Concerne',
    'act.invitation_envoyee':'Invitation envoyée', 'act.invitation_renvoyee':'Invitation renvoyée', 'act.invitation_annulee':'Invitation annulée', 'act.invitation_acceptee':'Invitation acceptée', 'act.exclusion':'Exclusion',
    'club.title':'Mon club', 'club.goalies':'Gardiens', 'club.empty':'Aucun gardien dans ce club. Invite le premier ou ajoute une fiche.', 'club.addGoalie':'Ajouter une fiche',
    'club.edit':'Modifier', 'club.exclude':'Exclure du club', 'club.account':'Compte', 'club.active':'Compte actif', 'club.noAccount':'Pas de compte', 'club.pending':'Invitation en attente',
    'club.noClub':'Tu n’entraînes aucun club pour l’instant.', 'club.memberNoCard':'Membre sans fiche',
    'exclude.title':'Exclure du club', 'exclude.text':'Exclure {name} de {club} ? Son compte est conservé, mais il n’aura plus accès aux données de ce club. L’action est enregistrée dans le journal.',
    'exclude.confirm':'Exclure du club', 'exclude.done':'{name} a été exclu de {club}.',
    'invite.title':'Inviter un gardien', 'invite.titleAdmin':'Invitations', 'invite.form':'Nouvelle invitation', 'invite.email':'E-mail', 'invite.club':'Club ou sélection', 'invite.role':'Invité comme',
    'invite.card':'Fiche du gardien', 'invite.newCard':'Nouvelle fiche', 'invite.name':'Nom du gardien', 'invite.send':'Envoyer l’invitation', 'invite.sent':'Invitation envoyée à {email}',
    'invite.help':'Le lien est personnel, valable 48 heures et utilisable une seule fois. Il ne marche qu’avec cette adresse e-mail.',
    'invite.list':'Invitations', 'invite.none':'Aucune invitation.', 'invite.resend':'Renvoyer', 'invite.revoke':'Annuler', 'invite.resent':'Nouveau lien envoyé à {email}', 'invite.revoked':'Invitation annulée',
    'invite.revokeConfirm':'Annuler l’invitation de {email} ? Le lien ne fonctionnera plus.', 'invite.expires':'Expire le {date}', 'invite.expired':'Expirée le {date}', 'invite.accepted':'Acceptée le {date}', 'invite.cancelled':'Annulée le {date}',
    'invite.noClub':'Aucun club où tu peux inviter.',
    'my.title':'Ma fiche', 'my.readonly':'Lecture seule : seuls tes entraîneurs modifient ta fiche.', 'my.none':'Aucune fiche n’est encore reliée à ton compte.',
    'my.club':'Club', 'my.selection':'Sélection', 'my.saves':'Arrêts', 'my.gaa':'Buts encaissés par match', 'my.shots':'Tirs reçus', 'my.record':'Bilan',
    'my.heat':'Où les tirs entrent', 'my.weak':'Points à travailler', 'my.noWeak':'Rien sous 88 % pour l’instant (au moins 8 tirs par catégorie).', 'my.matches':'Derniers matchs',
    'my.noMatch':'Aucun match enregistré.', 'my.goals':'Objectifs en cours', 'my.trainings':'Prochains entraînements', 'my.nothing':'Rien de prévu.',
    'my.date':'Date', 'my.opp':'Adversaire', 'my.score':'Score', 'my.shotsCol':'Tirs', 'my.savesCol':'Arrêts', 'my.noHeat':'Pas encore de tirs placés sur le filet.',
    'acct.title':'Mon compte', 'acct.name':'Prénom et nom', 'acct.email':'E-mail', 'acct.role':'Rôle', 'acct.clubs':'Clubs', 'acct.lang':'Langue', 'acct.pw':'Changer de mot de passe', 'acct.saved':'Compte enregistré',
    'err.acces_refuse':'Action non autorisée.', 'err.limite_atteinte':'Limite atteinte : 20 invitations par heure. Réessaie plus tard.',
    'err.deja_membre':'Cette personne est déjà membre de ce club.', 'err.invitation_en_attente':'Une invitation est déjà en attente pour cette adresse : renvoie-la depuis la liste.',
    'err.email_invalide':'Adresse e-mail non valable.', 'err.nom_requis':'Indique le nom.', 'err.fiche_deja_liee':'Cette fiche est déjà reliée à un compte.',
    'err.fiche_introuvable':'Fiche introuvable dans ce club.', 'err.club_introuvable':'Club introuvable.',
    'err.email_non_configure':'L’envoi d’e-mails n’est pas configuré (voir le README, Resend). L’invitation n’a pas été créée.',
    'err.email_echec':'L’e-mail n’a pas pu partir. Réessaie dans un moment.', 'err.app_url_manquante':'APP_URL n’est pas configurée pour les Edge Functions (voir le README).',
    'err.invitation_utilisee':'Cette invitation a déjà été utilisée. Connecte-toi.', 'err.invitation_expiree':'Cette invitation a expiré. Demande à ton entraîneur de la renvoyer.',
    'err.invitation_annulee':'Cette invitation a été annulée.', 'err.invitation_invalide':'Ce lien d’invitation n’est pas valable.', 'err.invitation_introuvable':'Invitation introuvable.',
    'err.email_different':'Ce compte n’a pas l’adresse de l’invitation.', 'err.compte_existant':'Un compte existe déjà avec cette adresse.',
    'err.mot_de_passe_faible':'Mot de passe trop faible : au moins 10 caractères.', 'err.non_connecte':'Session expirée : reconnecte-toi.',
    'err.membre_introuvable':'Cette personne n’est plus membre du club.', 'err.exclusion_de_soi':'Tu ne peux pas t’exclure toi-même.',
    'err.reseau':'Connexion au serveur impossible.', 'err.erreur_serveur':'Erreur du serveur. Réessaie.', 'err.requete_invalide':'Requête non valable.'
  },
  en: {
    'nav.myCard':'My card', 'nav.account':'My account', 'nav.admin':'Admin', 'nav.invites':'Invitations', 'nav.club':'My club', 'nav.invite':'Invite a goalie',
    'role.admin':'Admin', 'role.edit':'Coach', 'role.read':'Player', 'role.entraineur':'Coach', 'role.joueur':'Goalie',
    'logout':'Sign out', 'loading':'Loading…', 'cancel':'Cancel', 'save':'Save', 'back':'Back to sign in',
    'email':'Email', 'password':'Password', 'password2':'Confirm password', 'pw.rule':'At least 10 characters.',
    'login.title':'Sign in', 'login.submit':'Sign in', 'login.forgot':'Forgot your password?',
    'login.noSignup':'No account yet? You need an invitation from your coach.', 'login.error':'Wrong email or password.',
    'forgot.title':'Forgot password', 'forgot.text':'Enter your email. If an account exists, you will receive a link to choose a new password.',
    'forgot.submit':'Send the link', 'forgot.sent':'If an account exists for this address, an email is on its way. Check your spam folder too.',
    'newpw.title':'New password', 'newpw.submit':'Save password', 'newpw.done':'Password saved',
    'pw.short':'The password needs at least 10 characters.', 'pw.mismatch':'The two passwords do not match.',
    'noaccess.title':'Account without access', 'noaccess.text':'Your account exists but is not linked to any club. Ask your coach for an invitation.',
    'loaderr.title':'Data unavailable', 'loaderr.text':'The server is not responding. Check your connection, then try again.', 'retry':'Try again', 'refresh':'Refresh',
    'join.title':'Join the club', 'join.text':'You are invited to join {club} as {role}.', 'join.selection':'the {name} selection', 'join.club':'{name}',
    'join.email':'Invitation email', 'join.emailNote':'The address is set by the invitation.', 'join.name':'First and last name', 'join.submit':'Create my account',
    'join.existing':'An account already exists with this address. Sign in to accept the invitation.', 'join.loginAccept':'Sign in and accept',
    'join.accept':'Accept the invitation', 'join.wrongUser':'You are signed in as {email}, but the invitation is for {inv}. Sign out, then open the link again.',
    'join.missing':'Incomplete link. Open the link from the email again.', 'join.done':'Welcome! Your access is ready.', 'join.until':'Link valid until {date}.',
    'status.en_attente':'Pending', 'status.expiree':'Expired', 'status.acceptee':'Accepted', 'status.annulee':'Cancelled',
    'admin.title':'Admin', 'admin.clubs':'Clubs and selections', 'admin.clubName':'Name', 'admin.kind':'Type', 'kind.club':'Club', 'kind.selection':'Selection',
    'admin.createClub':'Create', 'admin.rename':'Rename', 'admin.renameTitle':'Rename', 'admin.noClub':'No club yet. Create the first one below.',
    'admin.goalies':'Goalies', 'admin.coaches':'Coaches', 'admin.players':'Players', 'admin.members':'Members', 'admin.journal':'Activity log',
    'admin.inviteCoach':'Invite a coach', 'admin.selectionOf':'Selection', 'admin.none':'None', 'admin.remove':'Remove',
    'admin.memberCol':'Name', 'admin.roleCol':'Role', 'admin.clubCol':'Club', 'admin.accountCol':'Account', 'admin.emptyJournal':'Nothing yet.',
    'journal.at':'Date', 'journal.action':'Action', 'journal.who':'By', 'journal.target':'About',
    'act.invitation_envoyee':'Invitation sent', 'act.invitation_renvoyee':'Invitation resent', 'act.invitation_annulee':'Invitation cancelled', 'act.invitation_acceptee':'Invitation accepted', 'act.exclusion':'Removal',
    'club.title':'My club', 'club.goalies':'Goalies', 'club.empty':'No goalie in this club. Invite the first one or add a card.', 'club.addGoalie':'Add a card',
    'club.edit':'Edit', 'club.exclude':'Remove from club', 'club.account':'Account', 'club.active':'Active account', 'club.noAccount':'No account', 'club.pending':'Invitation pending',
    'club.noClub':'You do not coach any club yet.', 'club.memberNoCard':'Member without a card',
    'exclude.title':'Remove from club', 'exclude.text':'Remove {name} from {club}? The account is kept, but loses access to this club’s data. The action is recorded in the log.',
    'exclude.confirm':'Remove from club', 'exclude.done':'{name} was removed from {club}.',
    'invite.title':'Invite a goalie', 'invite.titleAdmin':'Invitations', 'invite.form':'New invitation', 'invite.email':'Email', 'invite.club':'Club or selection', 'invite.role':'Invited as',
    'invite.card':'Goalie card', 'invite.newCard':'New card', 'invite.name':'Goalie name', 'invite.send':'Send the invitation', 'invite.sent':'Invitation sent to {email}',
    'invite.help':'The link is personal, valid for 48 hours and works once. It only works with this email address.',
    'invite.list':'Invitations', 'invite.none':'No invitation.', 'invite.resend':'Resend', 'invite.revoke':'Cancel', 'invite.resent':'New link sent to {email}', 'invite.revoked':'Invitation cancelled',
    'invite.revokeConfirm':'Cancel the invitation for {email}? The link will stop working.', 'invite.expires':'Expires {date}', 'invite.expired':'Expired {date}', 'invite.accepted':'Accepted {date}', 'invite.cancelled':'Cancelled {date}',
    'invite.noClub':'No club where you can invite.',
    'my.title':'My card', 'my.readonly':'Read only: only your coaches edit your card.', 'my.none':'No card is linked to your account yet.',
    'my.club':'Club', 'my.selection':'Selection', 'my.saves':'Saves', 'my.gaa':'Goals against per game', 'my.shots':'Shots faced', 'my.record':'Record',
    'my.heat':'Where shots go in', 'my.weak':'Areas to work on', 'my.noWeak':'Nothing below 88% for now (at least 8 shots per category).', 'my.matches':'Latest games',
    'my.noMatch':'No game recorded.', 'my.goals':'Current goals', 'my.trainings':'Next practices', 'my.nothing':'Nothing planned.',
    'my.date':'Date', 'my.opp':'Opponent', 'my.score':'Score', 'my.shotsCol':'Shots', 'my.savesCol':'Saves', 'my.noHeat':'No shots placed on the net yet.',
    'acct.title':'My account', 'acct.name':'First and last name', 'acct.email':'Email', 'acct.role':'Role', 'acct.clubs':'Clubs', 'acct.lang':'Language', 'acct.pw':'Change password', 'acct.saved':'Account saved',
    'err.acces_refuse':'Action not allowed.', 'err.limite_atteinte':'Limit reached: 20 invitations per hour. Try again later.',
    'err.deja_membre':'This person is already a member of this club.', 'err.invitation_en_attente':'An invitation is already pending for this address: resend it from the list.',
    'err.email_invalide':'Invalid email address.', 'err.nom_requis':'Enter the name.', 'err.fiche_deja_liee':'This card is already linked to an account.',
    'err.fiche_introuvable':'Card not found in this club.', 'err.club_introuvable':'Club not found.',
    'err.email_non_configure':'Email sending is not set up (see the README, Resend). The invitation was not created.',
    'err.email_echec':'The email could not be sent. Try again shortly.', 'err.app_url_manquante':'APP_URL is not set for the Edge Functions (see the README).',
    'err.invitation_utilisee':'This invitation was already used. Sign in.', 'err.invitation_expiree':'This invitation has expired. Ask your coach to resend it.',
    'err.invitation_annulee':'This invitation was cancelled.', 'err.invitation_invalide':'This invitation link is not valid.', 'err.invitation_introuvable':'Invitation not found.',
    'err.email_different':'This account does not have the invitation’s address.', 'err.compte_existant':'An account already exists with this address.',
    'err.mot_de_passe_faible':'Password too weak: at least 10 characters.', 'err.non_connecte':'Session expired: sign in again.',
    'err.membre_introuvable':'This person is no longer a member of the club.', 'err.exclusion_de_soi':'You cannot remove yourself.',
    'err.reseau':'Cannot reach the server.', 'err.erreur_serveur':'Server error. Try again.', 'err.requete_invalide':'Invalid request.'
  }
};
const LANG_KEY = 'goalietrack.lang';

window.GTComptes = {
  install(gt){
    const {sb, ACC, K, U, V, A, CHG, esc, toast, render, list, wr, upsert, athletes, infoOf, same, st, allEv, mSide, heatGrid, heatKey, weakPoints, fmtPct, fmtDate} = gt;
    const api = {};

    /* ---------- Langue ---------- */
    let lang = (() => { try { const v = localStorage.getItem(LANG_KEY); if (v === 'fr' || v === 'en') return v; } catch {} return /^en/i.test(navigator.language || '') ? 'en' : 'fr'; })();
    const T = (key, vars) => String((DICT[lang] || DICT.fr)[key] ?? DICT.fr[key] ?? key).replace(/\{(\w+)\}/g, (_, v) => vars && vars[v] != null ? vars[v] : '');
    api.T = T;
    const setLang = l => { lang = l === 'en' ? 'en' : 'fr'; try { localStorage.setItem(LANG_KEY, lang); } catch {} document.documentElement.lang = lang; };
    const dt = iso => { const d = new Date(iso); return isNaN(d) ? '–' : d.toLocaleString(lang === 'en' ? 'en-GB' : 'fr-CH', {dateStyle:'medium', timeStyle:'short'}); };
    const codeOf = msg => { const m = [...String(msg || '').matchAll(/[a-z]+(?:_[a-z]+)+|reseau/g)].map(x => x[0]).find(c => DICT.fr['err.' + c]); return m || 'erreur_serveur'; };
    const errText = e => T('err.' + (e && e.code ? e.code : codeOf(e && e.message)));

    /* ---------- Appels serveur ---------- */
    async function callFn(name, body){
      let res;
      try { res = await sb.functions.invoke(name, {body}); }
      catch { throw Object.assign(new Error('reseau'), {code:'reseau'}); }
      const {data, error} = res;
      if (error){
        let code = error.name === 'FunctionsFetchError' || error.name === 'FunctionsRelayError' ? 'reseau' : 'erreur_serveur';
        try { const j = await error.context.json(); if (j && j.error) code = j.error; } catch {}
        throw Object.assign(new Error(code), {code});
      }
      return data;
    }
    async function rpc(name, args){
      const {error} = await sb.rpc(name, args);
      if (error) throw Object.assign(new Error(error.message), {code:codeOf(error.message)});
    }
    // Petit cache des listes (membres, profils, invitations, journal), rechargé après chaque action.
    const cache = {};
    function want(key, loader){
      const c = cache[key];
      if (c && (c.data || c.loading)) return c.data || null;
      cache[key] = {loading:true};
      loader().then(data => { cache[key] = {data}; render(); }, e => { console.error('[GoalieTrack]', key, e); cache[key] = {data:{error:true}}; render(); });
      return null;
    }
    const refresh = (...keys) => { (keys.length ? keys : Object.keys(cache)).forEach(k => { delete cache[k]; }); };
    const people = () => want('people', async () => {
      const [ms, pr] = await Promise.all([
        sb.from('memberships').select('user_id, club_id, role_in_club, created_at'),
        sb.from('profiles').select('id, full_name, role')]);
      if (ms.error || pr.error) throw ms.error || pr.error;
      return {members:ms.data || [], names:Object.fromEntries((pr.data || []).map(p => [p.id, p.full_name]))};
    });
    const invites = () => want('invites', async () => {
      const {data, error} = await sb.from('invitations_status').select('*').order('created_at', {ascending:false}).limit(200);
      if (error) throw error;
      return {rows:data || []};
    });
    const journal = () => want('journal', async () => {
      const {data, error} = await sb.from('audit_log').select('*').order('at', {ascending:false}).limit(40);
      if (error) throw error;
      return {rows:data || []};
    });
    async function reloadClubs(){
      const {data, error} = await sb.from('clubs').select('id, name, kind').order('name');
      if (!error) ACC.clubs = data || [];
    }
    async function reloadAll(){ refresh(); await gt.loadAccount(); render(); }

    /* ---------- Petits éléments d'interface ---------- */
    const clubName = id => (ACC.clubs.find(c => c.id === id) || {}).name || '–';
    const clubLabel = c => c ? esc(c.name) + (c.kind === 'selection' ? ` <span class="muted small">${esc(T('kind.selection'))}</span>` : '') : '–';
    const statusTag = s => `<span class="tag ${({en_attente:'blue', acceptee:'ok', annulee:'red'})[s] || ''}">${esc(T('status.' + s))}</span>`;
    const loadingCard = () => `<p class="muted">${esc(T('loading'))}</p>`;
    const failCard = () => `<p class="muted">${esc(T('loaderr.text'))} <button class="btn btn-sm" data-act="acct-refresh">${esc(T('retry'))}</button></p>`;
    const langSwitch = () => `<div class="seg langsw" role="group" aria-label="Langue / Language"><button type="button" class="${lang === 'fr' ? 'on' : ''}" data-act="acct-lang" data-v="fr">FR</button><button type="button" class="${lang === 'en' ? 'on' : ''}" data-act="acct-lang" data-v="en">EN</button></div>`;
    const field = (id, label, input, note) => `<div class="fld"><label for="${id}">${esc(label)}</label>${input}${note ? `<p class="muted small" style="margin:4px 0 0">${esc(note)}</p>` : ''}</div>`;
    const errBox = id => `<p class="err" id="${id}" role="alert" hidden></p>`;
    const showErr = (id, text) => { const p = document.getElementById(id); if (p){ p.textContent = text; p.hidden = !text; } };
    const busy = (form, on) => { if (!form) return; form.querySelectorAll('button,input,select').forEach(x => { if (on) x.dataset.wasDisabled = x.disabled ? '1' : ''; x.disabled = on ? true : x.dataset.wasDisabled === '1'; }); };
    const shell = inner => `<main class="auth-card" aria-labelledby="authTitle"><div class="auth-top"><div class="brand">Goalie<b>Track</b></div>${langSwitch()}</div>${inner}</main>`;

    /* ---------- Écrans sans session ---------- */
    api.renderAuth = () => {
      const el = document.getElementById('auth');
      const h = (location.hash || '').replace(/^#/, '');
      let inner;
      if (ACC.booting) inner = `<h1 id="authTitle">${esc(T('loading'))}</h1>`;
      else if (h === 'rejoindre') inner = joinView(false);
      else if (ACC.user && ACC.loadError) inner = `<h1 id="authTitle">${esc(T('loaderr.title'))}</h1><p>${esc(T('loaderr.text'))}</p><div class="stack"><button class="btn btn-primary" data-act="acct-reload">${esc(T('retry'))}</button><button class="btn" data-act="logout">${esc(T('logout'))}</button></div>`;
      else if (ACC.user && h === 'nouveau-mdp') inner = newPwForm();
      else if (ACC.user && !ACC.profile) inner = `<h1 id="authTitle">${esc(T('noaccess.title'))}</h1><p>${esc(T('noaccess.text'))}</p><button class="btn" data-act="logout">${esc(T('logout'))}</button>`;
      else if (h === 'mdp-oublie') inner = U.forgotSent
        ? `<h1 id="authTitle">${esc(T('forgot.title'))}</h1><p>${esc(T('forgot.sent'))}</p><a class="btn" href="#connexion">${esc(T('back'))}</a>`
        : `<h1 id="authTitle">${esc(T('forgot.title'))}</h1><p class="muted">${esc(T('forgot.text'))}</p>
          <form class="stack" data-form="forgot" novalidate>${field('fEmail', T('email'), `<input class="in" id="fEmail" name="email" type="email" autocomplete="email" required>`)}${errBox('fErr')}
          <button class="btn btn-primary" type="submit">${esc(T('forgot.submit'))}</button><a href="#connexion" class="small">${esc(T('back'))}</a></form>`;
      else inner = `<h1 id="authTitle">${esc(T('login.title'))}</h1>
          <form class="stack" data-form="login" novalidate>${field('lEmail', T('email'), `<input class="in" id="lEmail" name="email" type="email" autocomplete="username" required>`)}
          ${field('lPw', T('password'), `<input class="in" id="lPw" name="password" type="password" autocomplete="current-password" required>`)}${errBox('lErr')}
          <button class="btn btn-primary" type="submit">${esc(T('login.submit'))}</button><a href="#mdp-oublie" class="small">${esc(T('login.forgot'))}</a></form>
          <p class="muted small" style="margin:18px 0 0">${esc(T('login.noSignup'))}</p>`;
      el.innerHTML = shell(inner);
      document.title = 'GoalieTrack';
      if (h === 'rejoindre') loadJoin();
    };

    /* ---------- Nouveau mot de passe ---------- */
    const newPwForm = () => `<h1 id="authTitle">${esc(T('newpw.title'))}</h1>
      <form class="stack" data-form="newpw" novalidate>${field('nPw', T('password'), `<input class="in" id="nPw" name="password" type="password" autocomplete="new-password" minlength="10" required>`, T('pw.rule'))}
      ${field('nPw2', T('password2'), `<input class="in" id="nPw2" name="password2" type="password" autocomplete="new-password" required>`)}${errBox('nErr')}
      <button class="btn btn-primary" type="submit">${esc(T('newpw.submit'))}</button></form>`;
    V['nouveau-mdp'] = () => `<div class="acct narrow"><div class="card">${newPwForm()}</div></div>`;
    const checkPw = (a, b) => a.length < 10 ? T('pw.short') : a !== b ? T('pw.mismatch') : '';

    /* ---------- Rejoindre le club ---------- */
    const J = {token:'', info:null, loading:false, existing:false, done:false};
    function loadJoin(){
      const tk = joinToken();
      if (J.token === tk && (J.info || J.loading)) return;
      J.token = tk; J.info = null; J.existing = false;
      if (!tk){ J.info = {error:'missing'}; render(); return; }
      J.loading = true;
      callFn('accept-invite', {action:'info', token:tk})
        .then(d => { J.info = d; }, e => { J.info = {error:e.code}; })
        .finally(() => { J.loading = false; render(); });
    }
    function joinView(inApp){
      const i = J.info;
      const title = `<h1 id="authTitle">${esc(T('join.title'))}</h1>`;
      if (!i) return title + `<p class="muted">${esc(T('loading'))}</p>`;
      if (i.error === 'missing') return title + `<p>${esc(T('join.missing'))}</p>${inApp ? '' : `<a class="btn" href="#connexion">${esc(T('back'))}</a>`}`;
      if (i.error) return title + `<p>${esc(T('err.' + i.error))}</p>${inApp ? '' : `<a class="btn" href="#connexion">${esc(T('back'))}</a>`}`;
      if (i.status !== 'en_attente') return title + `<p>${esc(T('err.invitation_' + ({acceptee:'utilisee', annulee:'annulee', expiree:'expiree'})[i.status]))}</p>${inApp ? '' : `<a class="btn" href="#connexion">${esc(T('back'))}</a>`}`;
      const where = T(i.club_kind === 'selection' ? 'join.selection' : 'join.club', {name:i.club_name});
      const intro = `<p>${esc(T('join.text', {club:where, role:T('role.' + i.role).toLowerCase()}))}</p><p class="muted small">${esc(T('join.until', {date:dt(i.expires_at)}))}</p>`;
      const lockedEmail = field('jEmail', T('join.email'), `<input class="in" id="jEmail" type="email" value="${esc(i.email)}" readonly aria-readonly="true">`, T('join.emailNote'));
      if (ACC.user){
        const same0 = String(ACC.user.email || '').toLowerCase() === String(i.email).toLowerCase();
        return title + intro + (same0
          ? `<form class="stack" data-form="join-accept" novalidate>${lockedEmail}${errBox('jErr')}<button class="btn btn-primary" type="submit">${esc(T('join.accept'))}</button></form>`
          : `<p class="notice">${esc(T('join.wrongUser', {email:ACC.user.email, inv:i.email}))}</p><button class="btn" data-act="logout">${esc(T('logout'))}</button>`);
      }
      if (J.existing) return title + intro + `<p class="notice">${esc(T('join.existing'))}</p>
        <form class="stack" data-form="join-login" novalidate>${lockedEmail}${field('jPw', T('password'), `<input class="in" id="jPw" name="password" type="password" autocomplete="current-password" required>`)}${errBox('jErr')}
        <button class="btn btn-primary" type="submit">${esc(T('join.loginAccept'))}</button><a href="#mdp-oublie" class="small">${esc(T('login.forgot'))}</a></form>`;
      return title + intro + `<form class="stack" data-form="join" novalidate>${lockedEmail}
        ${field('jName', T('join.name'), `<input class="in" id="jName" name="full_name" autocomplete="name" maxlength="120" required>`)}
        ${field('jPw', T('password'), `<input class="in" id="jPw" name="password" type="password" autocomplete="new-password" minlength="10" required>`, T('pw.rule'))}
        ${field('jPw2', T('password2'), `<input class="in" id="jPw2" name="password2" type="password" autocomplete="new-password" required>`)}${errBox('jErr')}
        <button class="btn btn-primary" type="submit">${esc(T('join.submit'))}</button></form>`;
    }
    V.rejoindre = () => { loadJoin(); return `<div class="acct narrow"><div class="card">${joinView(true)}</div></div>`; };
    async function afterJoin(){
      clearJoin(); J.token = ''; J.info = null;
      toast(T('join.done'));
      history.replaceState(null, '', location.pathname + location.search);
      await gt.loadAccount().catch(() => {});
      render();
    }

    /* ---------- Formulaires ---------- */
    const FORMS = {};
    FORMS.login = async f => {
      const {error} = await sb.auth.signInWithPassword({email:f.email.value.trim(), password:f.password.value});
      if (error) return showErr('lErr', /fetch|network/i.test(error.message) ? T('err.reseau') : T('login.error'));
      await api.enterAccount();
      history.replaceState(null, '', location.pathname + location.search);
      render();
    };
    FORMS.forgot = async f => {
      const email = f.email.value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return showErr('fErr', T('err.email_invalide'));
      // Même réponse que le compte existe ou non : on ne révèle pas quelles adresses ont un compte.
      await sb.auth.resetPasswordForEmail(email, {redirectTo:location.origin + location.pathname});
      U.forgotSent = true; render();
    };
    FORMS.newpw = async f => {
      const msg = checkPw(f.password.value, f.password2.value); if (msg) return showErr('nErr', msg);
      const {error} = await sb.auth.updateUser({password:f.password.value});
      if (error) return showErr('nErr', /weak|short|password/i.test(error.message) ? T('err.mot_de_passe_faible') : T('err.erreur_serveur'));
      U.recovery = false; toast(T('newpw.done')); location.hash = ''; render();
    };
    FORMS.join = async f => {
      const msg = !f.full_name.value.trim() ? T('err.nom_requis') : checkPw(f.password.value, f.password2.value);
      if (msg) return showErr('jErr', msg);
      try { await callFn('accept-invite', {action:'accept', token:J.token, full_name:f.full_name.value.trim(), password:f.password.value}); }
      catch(e){ if (e.code === 'compte_existant'){ J.existing = true; render(); return; } return showErr('jErr', errText(e)); }
      const {error} = await sb.auth.signInWithPassword({email:J.info.email, password:f.password.value});
      if (error) return showErr('jErr', T('err.erreur_serveur'));
      await afterJoin();
    };
    FORMS['join-login'] = async f => {
      const {error} = await sb.auth.signInWithPassword({email:J.info.email, password:f.password.value});
      if (error) return showErr('jErr', T('login.error'));
      try { await callFn('accept-invite', {action:'accept', token:J.token}); }
      catch(e){ return showErr('jErr', errText(e)); }
      await afterJoin();
    };
    FORMS['join-accept'] = async () => {
      try { await callFn('accept-invite', {action:'accept', token:J.token}); }
      catch(e){ return showErr('jErr', errText(e)); }
      await afterJoin();
    };
    FORMS['club-new'] = async f => {
      const name = f.name.value.trim(); if (!name) return showErr('cErr', T('err.nom_requis'));
      const {error} = await sb.from('clubs').insert({name, kind:f.kind.value === 'selection' ? 'selection' : 'club'});
      if (error) return showErr('cErr', errText({message:error.message}));
      await reloadClubs(); render();
    };
    FORMS.invite = async f => {
      const role = f.role ? f.role.value : 'joueur';
      const body = {action:'create', email:f.email.value.trim(), club_id:f.club.value, role};
      if (role === 'joueur'){
        if (f.goalie.value) body.goalie_id = f.goalie.value;
        else { body.goalie_name = (f.goalie_name.value || '').trim(); if (!body.goalie_name) return showErr('iErr', T('err.nom_requis')); }
      }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(body.email)) return showErr('iErr', T('err.email_invalide'));
      try { await callFn('invite', body); }
      catch(e){ return showErr('iErr', errText(e)); }
      toast(T('invite.sent', {email:body.email})); U.invDraft = null;
      // Une nouvelle fiche a pu être créée : on recharge les gardiens.
      await reloadAll();
    };
    FORMS.profile = async f => {
      const full_name = f.full_name.value.trim().slice(0, 120);
      const {error} = await sb.from('profiles').update({full_name, locale:lang}).eq('id', ACC.user.id);
      if (error) return showErr('pErr', T('err.erreur_serveur'));
      ACC.profile.full_name = full_name; toast(T('acct.saved')); render();
    };
    document.addEventListener('submit', async e => {
      const f = e.target.closest('form[data-form]'); if (!f || !FORMS[f.dataset.form]) return;
      e.preventDefault();
      f.querySelectorAll('.err').forEach(p => { p.hidden = true; });
      busy(f, true);
      try { await FORMS[f.dataset.form](f); }
      catch(err){ console.error('[GoalieTrack]', err); const p = f.querySelector('.err'); if (p){ p.textContent = errText(err); p.hidden = false; } }
      finally { if (document.body.contains(f)) busy(f, false); }
    });

    /* ---------- Actions ---------- */
    A.logout = async () => { try { await sb.auth.signOut(); } catch {} try { Object.keys(localStorage).filter(k => k === 'goalietrack.active').forEach(k => localStorage.removeItem(k)); } catch {} location.hash = ''; location.reload(); };
    A['acct-lang'] = d => { setLang(d.v); if (ACC.profile && gt.isOnline()) sb.from('profiles').update({locale:lang}).eq('id', ACC.user.id).then(() => {}); render(); };
    A['acct-refresh'] = () => { refresh(); render(); };
    A['acct-reload'] = async () => { ACC.loadError = false; await api.enterAccount(); render(); };
    A['my-tab'] = d => { U.myTab = d.v === 'selection' ? 'selection' : 'club'; render(); };
    A['club-edit-goalie'] = d => { wr(K.active, d.id); U.infoDraft = null; location.hash = '#infos'; };
    A['club-rename'] = d => {
      const c = ACC.clubs.find(x => x.id === d.id); if (!c) return;
      gt.openForm({title:T('admin.renameTitle'), fields:[{k:'name', label:T('admin.clubName'), required:true}], values:{name:c.name}, saveLabel:T('save'), onSave: o => {
        sb.from('clubs').update({name:o.name.trim()}).eq('id', c.id).then(({error}) => { if (error) toast(errText({message:error.message})); return reloadClubs(); }).then(render);
      }});
    };
    CHG['goalie-selection'] = el => {
      const a = athletes().find(x => same(x.id, el.dataset.id)); if (!a) return;
      upsert(K.athletes, {...a, selectionId:el.value || null}); toast(T('acct.saved'));
    };
    CHG['inv-club'] = el => { U.invDraft = {...(U.invDraft || {}), club:el.value}; render(); };
    CHG['inv-role'] = el => { U.invDraft = {...(U.invDraft || {}), role:el.value}; render(); };
    CHG['inv-goalie'] = el => { U.invDraft = {...(U.invDraft || {}), goalie:el.value}; render(); };
    A['inv-resend'] = async d => {
      try { const r = await callFn('invite', {action:'resend', id:d.id}); toast(T('invite.resent', {email:r.email})); }
      catch(e){ toast(errText(e)); }
      refresh('invites', 'journal'); render();
    };
    A['inv-revoke'] = async d => {
      if (!confirm(T('invite.revokeConfirm', {email:d.email}))) return;
      try { await rpc('revoke_invitation', {p_id:d.id}); toast(T('invite.revoked')); }
      catch(e){ toast(errText(e)); }
      refresh('invites', 'journal'); render();
    };
    // Exclusion : confirmation dans une fenêtre, puis fonction SQL exclude_member (vérifie les droits et trace l'action).
    A.exclude = d => {
      const dlg = document.getElementById('dlg');
      dlg.innerHTML = `<form class="dform" method="dialog"><h2>${esc(T('exclude.title'))}</h2><p>${esc(T('exclude.text', {name:d.name, club:d.club}))}</p><p class="err" hidden></p>
        <div class="acts"><span style="flex:1"></span><button type="button" class="btn" data-x="cancel">${esc(T('cancel'))}</button><button type="button" class="btn btn-danger btn-strong" data-x="ok">${esc(T('exclude.confirm'))}</button></div></form>`;
      const close = () => { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); };
      dlg.querySelector('[data-x=cancel]').onclick = close;
      dlg.querySelector('[data-x=ok]').onclick = async ev => {
        ev.target.disabled = true;
        try { await rpc('exclude_member', {p_club:d.club_id, p_user:d.user}); }
        catch(e){ const p = dlg.querySelector('.err'); p.textContent = errText(e); p.hidden = false; ev.target.disabled = false; return; }
        close(); toast(T('exclude.done', {name:d.name, club:d.club})); await reloadAll();
      };
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
      setTimeout(() => dlg.querySelector('[data-x=cancel]').focus(), 30);
    };

    /* ---------- Administration ---------- */
    V.admin = () => {
      const p = people(), jr = journal();
      const g = athletes();
      const sels = ACC.clubs.filter(c => c.kind === 'selection');
      const countIn = (cid, r) => p && !p.error ? p.members.filter(m => m.club_id === cid && m.role_in_club === r).length : '…';
      const clubsCard = `<section class="card"><h2>${esc(T('admin.clubs'))}</h2>
        ${ACC.clubs.length ? `<div class="tblwrap"><table class="tbl"><thead><tr><th>${esc(T('admin.clubName'))}</th><th>${esc(T('admin.kind'))}</th><th class="n">${esc(T('admin.goalies'))}</th><th class="n">${esc(T('admin.coaches'))}</th><th class="n">${esc(T('admin.players'))}</th><th></th></tr></thead><tbody>
        ${ACC.clubs.map(c => `<tr><td><b>${esc(c.name)}</b></td><td>${esc(T('kind.' + c.kind))}</td><td class="n">${g.filter(a => a.clubId === c.id || a.selectionId === c.id).length}</td><td class="n">${countIn(c.id, 'entraineur')}</td><td class="n">${countIn(c.id, 'joueur')}</td><td style="text-align:right"><button class="btn btn-sm" data-act="club-rename" data-id="${esc(c.id)}">${esc(T('admin.rename'))}</button></td></tr>`).join('')}
        </tbody></table></div>` : `<p class="muted">${esc(T('admin.noClub'))}</p>`}
        <form class="row" data-form="club-new" style="margin-top:12px;align-items:flex-end;gap:10px" novalidate>
          <div class="fld" style="flex:2 1 220px"><label for="cName">${esc(T('admin.clubName'))}</label><input class="in" id="cName" name="name" maxlength="120" required></div>
          <div class="fld" style="flex:1 1 140px"><label for="cKind">${esc(T('admin.kind'))}</label><select class="in" id="cKind" name="kind"><option value="club">${esc(T('kind.club'))}</option><option value="selection">${esc(T('kind.selection'))}</option></select></div>
          <button class="btn btn-primary" type="submit" style="flex:0 0 auto">${esc(T('admin.createClub'))}</button></form>${errBox('cErr')}</section>`;
      const membersCard = `<section class="card"><div class="head" style="margin:0 0 8px"><h2>${esc(T('admin.members'))}</h2><a class="btn btn-sm" href="#inviter">${esc(T('admin.inviteCoach'))}</a></div>
        ${!p ? loadingCard() : p.error ? failCard() : p.members.length ? `<div class="tblwrap"><table class="tbl"><thead><tr><th>${esc(T('admin.memberCol'))}</th><th>${esc(T('admin.clubCol'))}</th><th>${esc(T('admin.roleCol'))}</th><th></th></tr></thead><tbody>
        ${p.members.slice().sort((x, y) => clubName(x.club_id).localeCompare(clubName(y.club_id)) || String(p.names[x.user_id] || '').localeCompare(p.names[y.user_id] || '')).map(m => {
          const nm = p.names[m.user_id] || '–', self = m.user_id === ACC.user.id;
          return `<tr><td>${esc(nm)}</td><td>${clubLabel(ACC.clubs.find(c => c.id === m.club_id))}</td><td>${esc(T('role.' + m.role_in_club))}</td><td style="text-align:right">${self ? '' : `<button class="btn btn-sm btn-danger" data-act="exclude" data-club_id="${esc(m.club_id)}" data-user="${esc(m.user_id)}" data-name="${esc(nm)}" data-club="${esc(clubName(m.club_id))}">${esc(T('admin.remove'))}</button>`}</td></tr>`; }).join('')}
        </tbody></table></div>` : `<p class="muted">–</p>`}</section>`;
      const goaliesCard = `<section class="card"><div class="head" style="margin:0 0 8px"><h2>${esc(T('admin.goalies'))}</h2>${ACC.clubs.length ? `<button class="btn btn-sm" data-act="athlete-add">${esc(T('club.addGoalie'))}</button>` : ''}</div>
        ${g.length ? `<div class="tblwrap"><table class="tbl"><thead><tr><th>${esc(T('admin.memberCol'))}</th><th>${esc(T('admin.clubCol'))}</th><th>${esc(T('admin.selectionOf'))}</th><th>${esc(T('admin.accountCol'))}</th><th></th></tr></thead><tbody>
        ${g.slice().sort((x, y) => String(x.name).localeCompare(y.name)).map(a => `<tr><td><b>${esc(a.name)}</b><br><span class="muted small">${esc(a.cat || '')}</span></td><td>${a.clubId ? esc(clubName(a.clubId)) : '–'}</td>
          <td>${a.clubId ? `<select class="in" style="min-width:150px" data-chg="goalie-selection" data-id="${esc(a.id)}" aria-label="${esc(T('admin.selectionOf'))} ${esc(a.name)}"><option value="">${esc(T('admin.none'))}</option>${sels.map(s => `<option value="${esc(s.id)}"${a.selectionId === s.id ? ' selected' : ''}>${esc(s.name)}</option>`).join('')}</select>` : esc(clubName(a.selectionId))}</td>
          <td>${a.userId ? `<span class="tag ok">${esc(T('club.active'))}</span>` : `<span class="tag">${esc(T('club.noAccount'))}</span>`}</td>
          <td style="text-align:right"><button class="btn btn-sm" data-act="club-edit-goalie" data-id="${esc(a.id)}">${esc(T('club.edit'))}</button></td></tr>`).join('')}
        </tbody></table></div>` : `<p class="muted">–</p>`}</section>`;
      const journalCard = `<section class="card"><h2>${esc(T('admin.journal'))}</h2>
        ${!jr || !p ? loadingCard() : jr.error ? failCard() : jr.rows.length ? `<div class="tblwrap"><table class="tbl"><thead><tr><th>${esc(T('journal.at'))}</th><th>${esc(T('journal.action'))}</th><th>${esc(T('journal.who'))}</th><th>${esc(T('journal.target'))}</th><th>${esc(T('admin.clubCol'))}</th></tr></thead><tbody>
        ${jr.rows.map(r => `<tr><td style="white-space:nowrap">${esc(dt(r.at))}</td><td>${esc(T('act.' + r.action))}</td><td>${esc(p.names[r.actor_id] || '–')}</td><td>${esc((r.target_user_id && p.names[r.target_user_id]) || (r.details && r.details.name) || r.target_email || '–')}</td><td>${esc(r.club_id ? clubName(r.club_id) : '–')}</td></tr>`).join('')}
        </tbody></table></div>` : `<p class="muted">${esc(T('admin.emptyJournal'))}</p>`}</section>`;
      return `<div class="acct"><div class="head"><h1>${esc(T('admin.title'))}</h1></div><div class="stack">${clubsCard}${goaliesCard}${membersCard}${journalCard}</div></div>`;
    };

    /* ---------- Mon club (entraîneur) ---------- */
    V.club = () => {
      const p = people(), iv = invites();
      const clubs = ACC.clubs.filter(c => gt.coachOf(c.id));
      if (!clubs.length) return `<div class="acct"><div class="head"><h1>${esc(T('club.title'))}</h1></div><div class="empty"><p>${esc(T('club.noClub'))}</p></div></div>`;
      const cards = clubs.map(c => {
        const gs = athletes().filter(a => a.clubId === c.id || a.selectionId === c.id).sort((x, y) => String(x.name).localeCompare(y.name));
        const isMember = u => p && !p.error && p.members.some(m => m.club_id === c.id && m.user_id === u);
        const pending = a => iv && !iv.error && iv.rows.some(r => r.goalie_id === a.id && r.club_id === c.id && r.status === 'en_attente');
        const linked = new Set(gs.map(a => a.userId).filter(Boolean));
        const orphans = p && !p.error ? p.members.filter(m => m.club_id === c.id && m.role_in_club === 'joueur' && !linked.has(m.user_id)) : [];
        const excl = (u, name) => `<button class="btn btn-sm btn-danger" data-act="exclude" data-club_id="${esc(c.id)}" data-user="${esc(u)}" data-name="${esc(name)}" data-club="${esc(c.name)}">${esc(T('club.exclude'))}</button>`;
        const rows = gs.map(a => {
          const acc = a.userId && isMember(a.userId) ? `<span class="tag ok">${esc(T('club.active'))}</span>` : pending(a) ? `<span class="tag blue">${esc(T('club.pending'))}</span>` : `<span class="tag">${esc(T('club.noAccount'))}</span>`;
          return `<div class="item"><span class="grow"><b>${esc(a.name)}</b><span class="muted small">${esc(a.cat || '')}</span></span><span>${acc}</span>
            <span class="btns" style="flex:0 0 auto"><button class="btn btn-sm" data-act="club-edit-goalie" data-id="${esc(a.id)}">${esc(T('club.edit'))}</button>${a.userId && isMember(a.userId) ? excl(a.userId, a.name) : ''}</span></div>`;
        }).join('') + orphans.map(m => { const nm = p.names[m.user_id] || '–'; return `<div class="item"><span class="grow"><b>${esc(nm)}</b><span class="muted small">${esc(T('club.memberNoCard'))}</span></span><span class="btns" style="flex:0 0 auto">${excl(m.user_id, nm)}</span></div>`; }).join('');
        return `<section class="card"><div class="head" style="margin:0 0 10px"><h2>${clubLabel(c)}</h2><div class="btns"><a class="btn btn-sm" href="#inviter">${esc(T('nav.invite'))}</a><button class="btn btn-sm" data-act="athlete-add">${esc(T('club.addGoalie'))}</button></div></div>
          ${!p ? loadingCard() : p.error ? failCard() : rows ? `<div class="list">${rows}</div>` : `<p class="muted">${esc(T('club.empty'))}</p>`}</section>`;
      }).join('');
      return `<div class="acct"><div class="head"><h1>${esc(T('club.title'))}</h1></div><div class="stack">${cards}</div></div>`;
    };

    /* ---------- Inviter un gardien / Invitations ---------- */
    V.inviter = () => {
      const iv = invites();
      const admin = gt.role() === 'admin';
      const clubs = gt.manageableClubs();
      const d = U.invDraft || {};
      const club = clubs.find(c => c.id === d.club) || clubs[0];
      const role = admin && d.role === 'entraineur' ? 'entraineur' : 'joueur';
      // Fiches sans compte et sans invitation en attente.
      const pendingG = new Set(iv && !iv.error ? iv.rows.filter(r => r.status === 'en_attente' && r.goalie_id).map(r => r.goalie_id) : []);
      const free = club ? athletes().filter(a => (a.clubId === club.id || a.selectionId === club.id) && !a.userId && !pendingG.has(a.id)) : [];
      const form = !clubs.length ? `<p class="muted">${esc(T('invite.noClub'))}</p>` : `<form class="stack" data-form="invite" novalidate>
        <div class="fields">
          ${field('iEmail', T('invite.email'), `<input class="in" id="iEmail" name="email" type="email" autocomplete="off" required value="${esc(d.email || '')}">`)}
          ${field('iClub', T('invite.club'), `<select class="in" id="iClub" name="club" data-chg="inv-club">${clubs.map(c => `<option value="${esc(c.id)}"${club && c.id === club.id ? ' selected' : ''}>${esc(c.name)}${c.kind === 'selection' ? ' (' + esc(T('kind.selection')) + ')' : ''}</option>`).join('')}</select>`)}
          ${admin ? field('iRole', T('invite.role'), `<select class="in" id="iRole" name="role" data-chg="inv-role"><option value="joueur"${role === 'joueur' ? ' selected' : ''}>${esc(T('role.joueur'))}</option><option value="entraineur"${role === 'entraineur' ? ' selected' : ''}>${esc(T('role.entraineur'))}</option></select>`) : ''}
          ${role === 'joueur' ? field('iGoalie', T('invite.card'), `<select class="in" id="iGoalie" name="goalie" data-chg="inv-goalie"><option value="">${esc(T('invite.newCard'))}</option>${free.map(a => `<option value="${esc(a.id)}"${d.goalie === a.id ? ' selected' : ''}>${esc(a.name)}</option>`).join('')}</select>`) : ''}
          ${role === 'joueur' && !(d.goalie && free.some(a => a.id === d.goalie)) ? field('iName', T('invite.name'), `<input class="in" id="iName" name="goalie_name" maxlength="120" value="${esc(d.goalie_name || '')}">`) : ''}
        </div>
        <p class="muted small" style="margin:0">${esc(T('invite.help'))}</p>${errBox('iErr')}
        <div class="btns"><button class="btn btn-primary" type="submit">${esc(T('invite.send'))}</button></div></form>`;
      const when = r => r.status === 'en_attente' ? T('invite.expires', {date:dt(r.expires_at)}) : r.status === 'expiree' ? T('invite.expired', {date:dt(r.expires_at)}) : r.status === 'acceptee' ? T('invite.accepted', {date:dt(r.used_at)}) : T('invite.cancelled', {date:dt(r.revoked_at)});
      const listCard = `<section class="card"><div class="head" style="margin:0 0 8px"><h2>${esc(T('invite.list'))}</h2><button class="btn btn-sm" data-act="acct-refresh">${esc(T('refresh'))}</button></div>
        ${!iv ? loadingCard() : iv.error ? failCard() : iv.rows.length ? `<div class="list">${iv.rows.map(r => `<div class="item"><span class="grow"><b>${esc(r.email)}</b><span class="muted small">${esc([r.club_name, T('role.' + r.role), r.goalie_name].filter(Boolean).join(', '))}</span><span class="muted small">${esc(when(r))}</span></span>
          <span>${statusTag(r.status)}</span>
          <span class="btns" style="flex:0 0 auto">${['en_attente', 'expiree'].includes(r.status) ? `<button class="btn btn-sm" data-act="inv-resend" data-id="${esc(r.id)}">${esc(T('invite.resend'))}</button>` : ''}${r.status === 'en_attente' ? `<button class="btn btn-sm btn-danger" data-act="inv-revoke" data-id="${esc(r.id)}" data-email="${esc(r.email)}">${esc(T('invite.revoke'))}</button>` : ''}</span></div>`).join('')}</div>` : `<p class="muted">${esc(T('invite.none'))}</p>`}</section>`;
      return `<div class="acct"><div class="head"><h1>${esc(T(admin ? 'invite.titleAdmin' : 'invite.title'))}</h1></div><div class="stack"><section class="card"><h2>${esc(T('invite.form'))}</h2>${form}</section>${listCard}</div></div>`;
    };
    // Garde la saisie (e-mail, nom) quand on change de club ou de fiche.
    document.addEventListener('input', e => {
      const f = e.target.closest('form[data-form="invite"]'); if (!f) return;
      U.invDraft = {...(U.invDraft || {}), email:f.email.value, goalie_name:f.goalie_name ? f.goalie_name.value : ''};
    });

    /* ---------- Ma fiche (joueur, lecture seule) ---------- */
    V['ma-fiche'] = () => {
      const mineG = athletes();
      if (!mineG.length) return `<div class="acct"><div class="head"><h1>${esc(T('my.title'))}</h1></div><div class="empty"><p>${esc(T('my.none'))}</p></div></div>`;
      const side = U.myTab === 'selection' ? 'selection' : 'club';
      const a = mineG.find(x => (side === 'club' ? x.clubId : x.selectionId)) || mineG[0];
      const ids = new Set(mineG.map(x => String(x.id)));
      const inf = infoOf(a.id);
      const ms = list(K.matches).filter(m => ids.has(String(m.athleteId)) && mSide(m) === side).sort((x, y) => String(y.date).localeCompare(String(x.date)));
      const mids = new Set(ms.map(m => String(m.id)));
      const evs = allEv().filter(e => e.matchId && mids.has(String(e.matchId)));
      const s = st(evs), played = ms.filter(m => evs.some(e => same(e.matchId, m.id)));
      const gaa = played.length ? (s.g / played.length).toFixed(2).replace('.', lang === 'en' ? '.' : ',') : '–';
      const wins = ms.filter(m => /^V/.test(m.res || '')).length, losses = ms.filter(m => /^D/.test(m.res || '')).length;
      const wp = weakPoints(evs, 8, inf.catches).slice(0, 4);
      const evM = evs.filter(e => e.nx != null);
      const gl = list(K.goals).filter(g => ids.has(String(g.athleteId)) && (g.status || 'active') === 'active');
      const up = list(K.trainings).filter(t => ids.has(String(t.athleteId)) && (t.status || 'planned') === 'planned' && String(t.date) >= gt.todayISO()).sort((x, y) => String(x.date).localeCompare(y.date)).slice(0, 4);
      const ctxName = side === 'club' ? (a.clubId ? clubName(a.clubId) : inf.club || '') : (a.selectionId ? clubName(a.selectionId) : ((inf.seasons || [])[0] || {}).selection || '');
      const sub = [inf.number ? 'N° ' + inf.number : '', a.cat, ctxName].filter(Boolean).join(', ');
      const tabs = `<div class="seg" role="tablist" aria-label="${esc(T('my.title'))}" style="max-width:360px">${['club', 'selection'].map(t => `<button type="button" role="tab" aria-selected="${side === t}" class="${side === t ? 'on' : ''}" data-act="my-tab" data-v="${t}">${esc(T('my.' + t))}</button>`).join('')}</div>`;
      const rec = lang === 'en' ? `${wins} W, ${losses} L` : `${wins} V, ${losses} D`;
      const table = ms.length ? `<div class="tblwrap"><table class="tbl mt" style="min-width:0"><thead><tr><th>${esc(T('my.date'))}</th><th>${esc(T('my.opp'))}</th><th>${esc(T('my.score'))}</th><th class="n">${esc(T('my.shotsCol'))}</th><th class="n">${esc(T('my.savesCol'))}</th></tr></thead><tbody>${ms.slice(0, 8).map(m => {
        const x = st(allEv().filter(e => same(e.matchId, m.id))), low = x.pct != null && x.pct < 88 && x.n >= 3;
        return `<tr><td>${fmtDate(m.date, {day:'2-digit', month:'2-digit'})}</td><td>${esc(m.opp || '–')}</td><td>${esc((m.res || '').slice(0, 1))} ${esc(m.score || '')}</td><td class="n">${x.n || '–'}</td><td class="n${low ? ' low' : ''}">${fmtPct(x.pct)}</td></tr>`; }).join('')}</tbody></table></div>` : `<p class="muted">${esc(T('my.noMatch'))}</p>`;
      return `<div class="acct"><div class="head"><h1>${esc(T('my.title'))}</h1>${tabs}</div>
        <div class="stack"><section class="plate"><div><div class="nm">${esc(a.name)}</div>${sub ? `<div class="sub">${esc(sub)}</div>` : ''}</div>
          <div class="kpis"><div class="kpi"><b>${fmtPct(s.pct)}</b><span>${esc(T('my.saves'))}</span></div><div class="kpi"><b>${gaa}</b><span>${esc(T('my.gaa'))}</span></div><div class="kpi"><b>${s.n}</b><span>${esc(T('my.shots'))}</span></div><div class="kpi"><b>${rec}</b><span>${esc(T('my.record'))}</span></div></div></section>
        <p class="muted small" style="margin:0">${esc(T('my.readonly'))}</p>
        <div class="row">
          <section class="card" style="flex:1.35 1 380px"><h2>${esc(T('my.heat'))}</h2>${evM.length ? heatGrid(evM, 8, inf.catches) + heatKey(8) : `<p class="muted small">${esc(T('my.noHeat'))}</p>`}</section>
          <section class="card" style="flex:1 1 300px"><h2>${esc(T('my.weak'))}</h2>${wp.length ? `<div class="weak">${wp.map(w => `<div><div class="wr"><span>${esc(w.label)} <span class="muted small">${w.sv}/${w.n}</span></span><b class="low">${fmtPct(w.pct)}</b></div><div class="meter" aria-hidden="true"><i style="width:${Math.max(2, Math.min(100, (w.pct - 60) / 40 * 100)).toFixed(0)}%"></i></div></div>`).join('')}</div>` : `<p class="muted small">${esc(T('my.noWeak'))}</p>`}</section>
        </div>
        <div class="row">
          <section class="card" style="flex:1.35 1 380px"><h2>${esc(T('my.matches'))}</h2>${table}</section>
          <section class="card" style="flex:1 1 300px"><h2>${esc(T('my.goals'))}</h2>${gl.length ? `<ul style="margin:0 0 12px;padding-left:18px">${gl.map(g => `<li>${esc(g.title)}${g.due ? ` <span class="muted small">${fmtDate(g.due)}</span>` : ''}</li>`).join('')}</ul>` : `<p class="muted small">${esc(T('my.nothing'))}</p>`}
            <h2>${esc(T('my.trainings'))}</h2>${up.length ? `<ul style="margin:0;padding-left:18px">${up.map(t => `<li>${fmtDate(t.date, {weekday:'short', day:'2-digit', month:'2-digit'})}${t.time ? ' ' + esc(t.time) : ''} : ${esc(t.theme || '')}</li>`).join('')}</ul>` : `<p class="muted small">${esc(T('my.nothing'))}</p>`}</section>
        </div></div></div>`;
    };

    /* ---------- Mon compte ---------- */
    V.compte = () => {
      const r = gt.role();
      const clubs = ACC.memberships.map(m => { const c = ACC.clubs.find(x => x.id === m.club_id); return c ? `${esc(c.name)} <span class="muted small">${esc(T('role.' + m.role_in_club))}</span>` : ''; }).filter(Boolean);
      return `<div class="acct narrow"><div class="head"><h1>${esc(T('acct.title'))}</h1></div><div class="stack">
        <section class="card"><form class="stack" data-form="profile" novalidate>
          ${field('pName', T('acct.name'), `<input class="in" id="pName" name="full_name" maxlength="120" value="${esc((ACC.profile && ACC.profile.full_name) || '')}">`)}
          ${field('pEmail', T('acct.email'), `<input class="in" id="pEmail" value="${esc(ACC.user.email)}" readonly aria-readonly="true">`)}
          <div class="fld"><span class="lbl">${esc(T('acct.lang'))}</span>${langSwitch()}</div>${errBox('pErr')}
          <div class="btns"><button class="btn btn-primary" type="submit">${esc(T('save'))}</button></div></form></section>
        <section class="card"><dl class="dl"><dt>${esc(T('acct.role'))}</dt><dd>${esc(T('role.' + r))}</dd><dt>${esc(T('acct.clubs'))}</dt><dd>${clubs.length ? clubs.join('<br>') : (r === 'admin' ? esc(T('role.admin')) : '–')}</dd></dl></section>
        <div class="btns"><a class="btn" href="#nouveau-mdp">${esc(T('acct.pw'))}</a><button class="btn" data-act="logout">${esc(T('logout'))}</button></div>
      </div></div>`;
    };

    setLang(lang);
    return api;
  }
};
})();
