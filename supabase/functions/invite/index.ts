// Edge Function « invite » : créer ou renvoyer une invitation, puis envoyer l'e-mail.
// Appelée par un entraîneur ou l'admin connecté (jeton dans Authorization).
// Les droits, la limite de 20 envois par heure et l'absence de doublon sont vérifiés dans la base
// (fonctions create_invitation / resend_invitation, exécutables seulement avec la clé service_role).
// Le token n'est jamais enregistré ni renvoyé au navigateur : il part uniquement dans l'e-mail.
import { adminClient, corsHeaders, isUuid, json, newToken, sha256Hex, sqlError, userFromRequest } from '../_shared/util.ts';
import { sendInviteEmail } from '../_shared/email.ts';

function inviteLink(token: string): string {
  const base = (Deno.env.get('APP_URL') ?? '').replace(/#.*$/, '');
  if (!/^https?:\/\//.test(base)) throw new Error('app_url_manquante');
  return `${base}#rejoindre?t=${token}`;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) });
  if (req.method !== 'POST') return json(req, 405, { error: 'methode' });

  const admin = adminClient();
  const user = await userFromRequest(admin, req);
  if (!user) return json(req, 401, { error: 'non_connecte' });

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json(req, 400, { error: 'requete_invalide' }); }

  const token = newToken();
  const tokenHash = await sha256Hex(token);
  let link: string;
  try { link = inviteLink(token); } catch { return json(req, 500, { error: 'app_url_manquante' }); }

  let inv: { id: string; email: string; role: 'entraineur' | 'joueur'; club_name: string; club_kind: 'club' | 'selection'; expires_at: string };

  if (body.action === 'create') {
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const role = body.role === 'entraineur' ? 'entraineur' : 'joueur';
    if (!isUuid(body.club_id)) return json(req, 400, { error: 'club_introuvable' });
    if (body.goalie_id != null && !isUuid(body.goalie_id)) return json(req, 400, { error: 'fiche_introuvable' });
    const { data, error } = await admin.rpc('create_invitation', {
      p_actor: user.id, p_email: email, p_club: body.club_id, p_role: role,
      p_goalie: body.goalie_id ?? null,
      p_goalie_name: typeof body.goalie_name === 'string' ? body.goalie_name.slice(0, 120) : null,
      p_token_hash: tokenHash,
    });
    if (error) { const e = sqlError(error.message); return json(req, e.status, { error: e.code }); }
    inv = data;
  } else if (body.action === 'resend') {
    if (!isUuid(body.id)) return json(req, 400, { error: 'invitation_introuvable' });
    const { data, error } = await admin.rpc('resend_invitation', { p_actor: user.id, p_id: body.id, p_token_hash: tokenHash });
    if (error) { const e = sqlError(error.message); return json(req, e.status, { error: e.code }); }
    inv = data;
  } else {
    return json(req, 400, { error: 'requete_invalide' });
  }

  const { data: me } = await admin.from('profiles').select('full_name').eq('id', user.id).maybeSingle();
  try {
    await sendInviteEmail({
      to: inv.email, link, clubName: inv.club_name, clubKind: inv.club_kind, role: inv.role,
      inviterName: me?.full_name ?? '', expiresAt: inv.expires_at,
    });
  } catch (e) {
    // E-mail non parti : une nouvelle invitation est annulée pour ne pas laisser un lien que personne n'a reçu.
    // Un renvoi raté laisse l'invitation en attente : l'ancien lien ne marche déjà plus, il suffit de renvoyer.
    if (body.action === 'create') await admin.from('invitations').update({ revoked_at: new Date().toISOString() }).eq('id', inv.id);
    const code = e instanceof Error && e.message === 'email_non_configure' ? 'email_non_configure' : 'email_echec';
    return json(req, 502, { error: code });
  }

  return json(req, 200, { ok: true, id: inv.id, email: inv.email, expires_at: inv.expires_at });
});
