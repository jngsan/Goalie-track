// Copier ce fichier en « config.js » (ignoré par git) et remplir les deux valeurs.
// La clé « anon » (ou « publishable ») est publique par nature : la sécurité repose sur la RLS de la base.
// Ne mets JAMAIS ici la clé service_role.
// Sans config.js, le site démarre en mode démo : données sur cet appareil seulement, sans comptes.
window.GT_CONFIG = {
  supabaseUrl: 'https://xxxx.supabase.co',
  supabaseAnonKey: 'remplace-moi'
};
