// Edge Function « accept-invite » : page « Rejoindre le club ».
//   action "info"   : renvoie l'adresse et le club de l'invitation (pour afficher l'e-mail bloqué).
//   action "accept" : crée le compte avec l'adresse DE L'INVITATION (jamais une adresse saisie),
//                     puis consomme l'invitation de façon atomique (fonction SQL accept_invitation).
// Si la personne a déjà un compte, elle se connecte d'abord : son jeton est alors envoyé
// et l'adresse de son compte doit être exactement celle de l'invitation.
import { adminClient, corsHeaders, json, sha256Hex, sqlError, TOKEN_RE, userFromRequest } from '../_shared/util.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) });
  if (req.method !== 'POST') return json(req, 405, { error: 'methode' });

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json(req, 400, { error: 'requete_invalide' }); }
  const token = typeof body.token === 'string' ? body.token : '';
  if (!TOKEN_RE.test(token)) return json(req, 400, { error: 'invitation_invalide' });
  const tokenHash = await sha256Hex(token);
  const admin = adminClient();

  const { data: inv, error: infoErr } = await admin.rpc('invitation_by_hash', { p_token_hash: tokenHash });
  if (infoErr) return json(req, 500, { error: 'erreur_serveur' });
  if (!inv) return json(req, 404, { error: 'invitation_invalide' });

  if (body.action === 'info') {
    if (inv.status !== 'en_attente') return json(req, 200, { status: inv.status });
    return json(req, 200, { status: inv.status, email: inv.email, role: inv.role, club_name: inv.club_name, club_kind: inv.club_kind, expires_at: inv.expires_at });
  }
  if (body.action !== 'accept') return json(req, 400, { error: 'requete_invalide' });
  if (inv.status !== 'en_attente') return json(req, 400, { error: 'invitation_' + (inv.status === 'acceptee' ? 'utilisee' : inv.status === 'annulee' ? 'annulee' : 'expiree') });

  const fullName = typeof body.full_name === 'string' ? body.full_name.trim().slice(0, 120) : '';

  // Compte existant, déjà connecté.
  const user = await userFromRequest(admin, req);
  if (user) {
    const { error } = await admin.rpc('accept_invitation', { p_token_hash: tokenHash, p_user: user.id, p_full_name: fullName });
    if (error) { const e = sqlError(error.message); return json(req, e.status, { error: e.code }); }
    return json(req, 200, { ok: true, email: inv.email });
  }

  // Nouveau compte.
  const password = typeof body.password === 'string' ? body.password : '';
  if (password.length < 10 || password.length > 72) return json(req, 400, { error: 'mot_de_passe_faible' });
  if (!fullName) return json(req, 400, { error: 'nom_requis' });

  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email: inv.email, password, email_confirm: true, user_metadata: { full_name: fullName },
  });
  if (createErr || !created.user) {
    const msg = `${createErr?.code ?? ''} ${createErr?.message ?? ''}`;
    if (/email_exists|already been registered|already registered|user_already_exists/i.test(msg)) return json(req, 409, { error: 'compte_existant' });
    if (/weak_password|password/i.test(msg)) return json(req, 400, { error: 'mot_de_passe_faible' });
    console.error('[accept-invite] création du compte refusée', msg);
    return json(req, 500, { error: 'erreur_serveur' });
  }

  const { error } = await admin.rpc('accept_invitation', { p_token_hash: tokenHash, p_user: created.user.id, p_full_name: fullName });
  if (error) {
    // L'invitation a été utilisée ou annulée entre-temps : on supprime le compte qui vient d'être créé.
    await admin.auth.admin.deleteUser(created.user.id);
    const e = sqlError(error.message);
    return json(req, e.status, { error: e.code });
  }
  return json(req, 200, { ok: true, email: inv.email });
});
