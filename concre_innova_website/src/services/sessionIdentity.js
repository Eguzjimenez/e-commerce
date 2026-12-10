export function sessionIdentity() {
  try {
    const auth = JSON.parse(localStorage.getItem("concre_innova_auth") || "null");
    return auth ? `${auth.idUsuario}:${auth.loggedAt || auth.token}` : "guest";
  } catch { return "guest"; }
}
export function assertSession(identity) {
  if (sessionIdentity() !== identity) throw new DOMException("La sesión cambió.", "AbortError");
}
export function clearPersonalStorage() {
  ["concre_innova_cart", "concre_innova_favorites", "concre_innova_account_audit", "concre_innova_ultima_notificacion"]
    .forEach(key => localStorage.removeItem(key));
}
