import { sessionIdentity, assertSession } from "./sessionIdentity";
import { API_BASE_URL } from "./apiClient";

export function isPrivateFile(src) {
  try {
    const url = new URL(src, `${API_BASE_URL}/`);
    return url.origin === new URL(API_BASE_URL).origin &&
      /^\/images\/(comprobantes|cotizaciones|visualizaciones)\//i.test(url.pathname);
  } catch { return false; }
}

export async function loadImageSource(src, signal) {
  if (!isPrivateFile(src)) return src;
  const identity = sessionIdentity();
  let auth;
  try { auth = JSON.parse(localStorage.getItem("concre_innova_auth") || "null"); } catch { /* invalid session */ }
  if (!auth?.token) throw new Error("Inicia sesión para ver el archivo.");
  const url = new URL(src, `${API_BASE_URL}/`).href;
  const response = await fetch(url, { headers: { Authorization: `Bearer ${auth.token}` }, signal, cache: "no-store" });
  if (!response.ok) throw new Error("No tienes acceso a este archivo.");
  const blob = await response.blob();
  assertSession(identity);
  return URL.createObjectURL(blob);
}

export function releaseImageSource(src) {
  if (src?.startsWith("blob:")) URL.revokeObjectURL(src);
}
