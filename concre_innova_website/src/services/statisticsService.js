import { request } from "./apiClient";

export async function getStatisticsSummary() {
  return request("/api/Estadisticas/resumen", { method: "GET" });
}

export async function getDashboardMetrics() {
  return request("/api/Estadisticas/dashboard", { method: "GET" });
}

export async function getFrequentClients(
  top = 10,
  { fechaDesde, fechaHasta, idCategoria } = {}
) {
  const query = new URLSearchParams({ top: String(Number(top)) });

  if (fechaDesde) {
    query.set("fechaDesde", String(fechaDesde).slice(0, 10));
  }

  if (fechaHasta) {
    query.set("fechaHasta", String(fechaHasta).slice(0, 10));
  }

  if (idCategoria) {
    query.set("idCategoria", String(idCategoria));
  }

  return request(`/api/Estadisticas/clientes-frecuentes?${query.toString()}`, {
    method: "GET",
  });
}

export async function getCategoryStatistics() {
  return request("/api/Estadisticas/categorias", { method: "GET" });
}

export async function getTopProducts(top = 5) {
  return request(`/api/Estadisticas/productos-destacados?top=${Number(top)}`, {
    method: "GET",
  });
}
