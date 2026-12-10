// Envoi de l'e-mail d'invitation par Resend (https://resend.com, région UE possible).
// Secrets : RESEND_API_KEY et INVITE_FROM (ex. « GoalieTrack <invitations@ton-domaine.ch> »).

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export interface InviteMail {
  to: string;
  link: string;
  clubName: string;
  clubKind: 'club' | 'selection';
  role: 'entraineur' | 'joueur';
  inviterName: string;
  expiresAt: string;
}

export async function sendInviteEmail(m: InviteMail): Promise<void> {
  const key = Deno.env.get('RESEND_API_KEY');
  const from = Deno.env.get('INVITE_FROM');
  if (!key || !from) throw new Error('email_non_configure');

  const where = (m.clubKind === 'selection' ? 'la sélection ' : 'le club ') + m.clubName;
  const what = m.role === 'entraineur' ? 'comme entraîneur' : 'comme gardien';
  const until = new Date(m.expiresAt).toLocaleString('fr-CH', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Zurich' });
  const by = m.inviterName ? m.inviterName + ' t’invite' : 'Tu es invité';
  const subject = `GoalieTrack : invitation à rejoindre ${where}`;
  const text = `${by} à rejoindre ${where} ${what} sur GoalieTrack.\n\nCrée ton mot de passe ici :\n${m.link}\n\nLe lien est valable une seule fois, jusqu’au ${until}.\nSi tu ne connais pas l’expéditeur, ignore cet e-mail.\n\n---\n${m.inviterName || 'GoalieTrack'} invited you to join ${where} on GoalieTrack. Open the link above to set your password. It works once and expires on ${until}.`;
  const html = `<div style="font-family:Segoe UI,Helvetica,Arial,sans-serif;color:#18212C;max-width:520px;line-height:1.5">
<p style="font-weight:700;font-size:18px;margin:0 0 16px">Goalie<span style="color:#C3262D">Track</span></p>
<p>${esc(by)} à rejoindre <b>${esc(where)}</b> ${esc(what)}.</p>
<p><a href="${esc(m.link)}" style="display:inline-block;background:#1D5FA6;color:#fff;text-decoration:none;font-weight:600;padding:12px 18px;border-radius:4px">Créer mon mot de passe</a></p>
<p style="color:#5D6A79;font-size:13px">Le lien est valable une seule fois, jusqu’au ${esc(until)}. Si tu ne connais pas l’expéditeur, ignore cet e-mail.</p>
<p style="color:#5D6A79;font-size:13px">English: open the button above to set your password. The link works once and expires on ${esc(until)}.</p></div>`;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [m.to], subject, text, html }),
  });
  if (!res.ok) {
    console.error('[invite] envoi refusé par Resend', res.status, await res.text().catch(() => ''));
    throw new Error('email_echec');
  }
}
