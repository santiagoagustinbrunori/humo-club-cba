let _supabaseClient = null;

function supabaseEstaConfigurado() {
  return (
    typeof STORE_CONFIG !== "undefined" &&
    Boolean(STORE_CONFIG.supabaseUrl) &&
    Boolean(STORE_CONFIG.supabaseAnonKey) &&
    STORE_CONFIG.supabaseUrl.startsWith("https://") &&
    !STORE_CONFIG.supabaseUrl.includes("PEGAR_TU_") &&
    !STORE_CONFIG.supabaseAnonKey.includes("PEGAR_TU_")
  );
}

function getSupabaseClient() {
  if (_supabaseClient) return _supabaseClient;
  if (!supabaseEstaConfigurado()) return null;
  if (typeof window.supabase === "undefined" || !window.supabase.createClient) {
    console.warn("SDK de Supabase no cargado.");
    return null;
  }
  _supabaseClient = window.supabase.createClient(
    STORE_CONFIG.supabaseUrl,
    STORE_CONFIG.supabaseAnonKey
  );
  return _supabaseClient;
}
