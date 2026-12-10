import { request } from "./apiClient";

function normalizeOrderItems(items) {
  const groupedItems = new Map();

  (Array.isArray(items) ? items : []).forEach((item) => {
    const idProducto = Number(item?.idProducto);
    const parsedVariantId = Number(item?.idVariante);
    const idVariante =
      Number.isInteger(parsedVariantId) && parsedVariantId > 0
        ? parsedVariantId
        : null;
    const cantidad = Math.max(1, Number(item?.cantidad) || 1);

    if (!Number.isInteger(idProducto) || idProducto <= 0) {
      return;
    }

    const itemKey = `${idProducto}:${idVariante || 0}`;
    const existingItem = groupedItems.get(itemKey);

    if (existingItem) {
      existingItem.cantidad += cantidad;
      return;
    }

    groupedItems.set(itemKey, {
      idProducto,
      idVariante,
      nombreVariante: String(item?.nombreVariante || "").trim(),
      tamano: String(item?.tamano || "").trim(),
      material: String(item?.material || "").trim(),
      color: String(item?.color || "").trim(),
      cantidad,
    });
  });

  return Array.from(groupedItems.values());
}

/**
 * Numero de pedido con el formato que ya usa la administracion (PED-021). El
 * checkout mostraba "(Pedido #21)", una forma distinta para el mismo dato.
 */
export function formatOrderNumber(idPedido) {
  const numero = Number(idPedido);

  if (!Number.isFinite(numero) || numero <= 0) {
    return "";
  }

  return `PED-${String(numero).padStart(3, "0")}`;
}

function normalizeAdminOrderSearch(busqueda) {
  const searchTerm = String(busqueda || "").trim();
  const orderNumberMatch = searchTerm.match(/^(?:PED\s*-\s*)?(\d+)$/i);

  if (!orderNumberMatch) {
    return searchTerm;
  }

  return orderNumberMatch[1].replace(/^0+(?=\d)/, "");
}

export function isStockItemUnavailable(stockItem) {
  const requestedQuantity = Number(stockItem?.cantidadSolicitada) || 0;
  const availableStock = Number(stockItem?.stockDisponible) || 0;
  const status = String(stockItem?.estado || "").toLowerCase();

  if (requestedQuantity > availableStock) {
    return true;
  }

  return [
    "sin",
    "agotado",
    "insuficiente",
    "no disponible",
    "no_disponible",
    "variante_requerida",
  ].some((term) => status.includes(term));
}

export async function validateCartStock(items, { signal } = {}) {
  const normalizedItems = normalizeOrderItems(items);

  return request("/api/Carrito/validar-stock", {
    method: "POST",
    body: { items: normalizedItems },
    signal,
  });
}

export async function registerOrder({ idUsuario, direccionEntrega, metodoPago, items }) {
  const normalizedItems = normalizeOrderItems(items);
  const payload = {
    idUsuario: Number(idUsuario),
    direccionEntrega: String(direccionEntrega || "").trim(),
    metodoPago: String(metodoPago || "").trim(),
    items: normalizedItems,
  };

  return request("/api/Carrito/registrar-pedido", {
    method: "POST",
    body: payload,
  });
}

export async function getMyOrders({ fechaDesde = "", fechaHasta = "" } = {}) {
  const query = new URLSearchParams();

  if (fechaDesde) {
    query.set("fechaDesde", fechaDesde);
  }

  if (fechaHasta) {
    query.set("fechaHasta", fechaHasta);
  }

  const queryString = query.toString();
  const endpoint = `/api/Carrito/mis-pedidos${queryString ? `?${queryString}` : ""}`;

  return request(endpoint, {
    method: "GET",
  });
}

export async function prepareOrderReorder(idPedido) {
  return request(`/api/Carrito/mis-pedidos/${Number(idPedido)}/recompra`, {
    method: "POST",
  });
}

export async function getAdminOrders({
  busqueda = "",
  estado = "",
  fechaDesde = "",
  fechaHasta = "",
  pagina = 1,
  tamanoPagina = 10,
  signal,
} = {}) {
  const query = new URLSearchParams();

  const searchTerm = normalizeAdminOrderSearch(busqueda);

  if (/^\d+$/.test(searchTerm) && !fechaDesde && !fechaHasta) {
    const idPedido = Number(searchTerm);

    if (!Number.isSafeInteger(idPedido) || idPedido <= 0) {
      return {
        items: [],
        totalItems: 0,
        pageNumber: pagina,
        pageSize: tamanoPagina,
      };
    }

    try {
      const order = await getAdminOrderDetail(idPedido, { signal });
      if (!order || Number(order.idPedido) !== idPedido) {
        throw new Error("El servidor devolvió un pedido distinto al solicitado.");
      }

      const matchesFilters = !estado || order.estado === estado;
      const items = pagina === 1 && matchesFilters ? [order] : [];

      return {
        items,
        totalItems: matchesFilters ? 1 : 0,
        pageNumber: pagina,
        pageSize: tamanoPagina,
      };
    } catch (error) {
      if (error?.status === 404) {
        return {
          items: [],
          totalItems: 0,
          pageNumber: pagina,
          pageSize: tamanoPagina,
        };
      }

      throw error;
    }
  }

  if (searchTerm) {
    query.set("busqueda", searchTerm);
  }

  if (estado) {
    query.set("estado", estado);
  }

  if (fechaDesde) {
    query.set("fechaDesde", fechaDesde);
  }

  if (fechaHasta) {
    query.set("fechaHasta", fechaHasta);
  }

  query.set("pagina", pagina);
  query.set("tamanoPagina", tamanoPagina);

  return request(`/api/Pedidos?${query.toString()}`, {
    method: "GET",
    signal,
  });
}

export async function getAdminOrderDetail(idPedido, { signal } = {}) {
  return request(`/api/Pedidos/${Number(idPedido)}`, {
    method: "GET",
    signal,
  });
}

export async function updateOrderStatus(idPedido, nuevoEstado) {
  return request(`/api/Pedidos/${Number(idPedido)}/estado`, {
    method: "PUT",
    body: {
      idPedido: Number(idPedido),
      nuevoEstado,
    },
  });
}

export async function cancelOrder(idPedido) {
  return request(`/api/Pedidos/${Number(idPedido)}/cancelar`, {
    method: "PUT",
  });
}
