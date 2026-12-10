// Outils communs aux Edge Functions GoalieTrack.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.120.0';

// Origines autorisées à appeler les fonctions (ALLOWED_ORIGINS="https://exemple.github.io,http://127.0.0.1:5179").
// L'authentification se fait par jeton, pas par cookie : sans liste, toutes les origines sont acceptées.
export function corsHeaders(req: Request): Record<string, string> {
  const allowed = (Deno.env.get('ALLOWED_ORIGINS') ?? '').split(',').map(s => s.trim()).filter(Boolean);
  const origin = req.headers.get('Origin') ?? '';
  const allow = !allowed.length ? '*' : allowed.includes(origin) ? origin : allowed[0];
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}

export function json(req: Request, status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req), 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

// Client « service_role » : n'existe que sur le serveur (secret injecté par Supabase), jamais dans le navigateur.
export function adminClient(): SupabaseClient {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// Utilisateur du jeton « Authorization: Bearer … », ou null (clé publique, jeton expiré, absent).
export async function userFromRequest(admin: SupabaseClient, req: Request) {
  const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
  if (!jwt || jwt.split('.').length !== 3) return null;
  const { data, error } = await admin.auth.getUser(jwt);
  return error || !data.user ? null : data.user;
}

// Token : 32 octets aléatoires (crypto), encodés en base64url = 43 caractères.
export function newToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let s = '';
  bytes.forEach(b => { s += String.fromCharCode(b); });
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

// Codes d'erreur renvoyés par les fonctions SQL (raise exception 'code'), traduits par le site.
const KNOWN = ['acces_refuse', 'club_introuvable', 'email_invalide', 'limite_atteinte', 'deja_membre', 'invitation_en_attente',
  'fiche_introuvable', 'fiche_deja_liee', 'nom_requis', 'invitation_introuvable', 'invitation_utilisee', 'invitation_annulee',
  'invitation_invalide', 'invitation_expiree', 'email_different'];
export function sqlError(message: string | undefined): { code: string; status: number } {
  const code = KNOWN.find(k => (message ?? '').includes(k)) ?? 'erreur_serveur';
  const status = code === 'acces_refuse' ? 403 : code === 'limite_atteinte' ? 429 : code === 'erreur_serveur' ? 500 : 400;
  return { code, status };
}

export const isUuid = (v: unknown) => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
