import { formatOrderNumber, getAdminOrders } from "./orderService";
import { request } from "./apiClient";

jest.mock("./apiClient", () => ({ request: jest.fn() }));
beforeEach(() => jest.clearAllMocks());

test("formats the order number the way the panel already shows it", () => {
  expect(formatOrderNumber(21)).toBe("PED-021");
  expect(formatOrderNumber("7")).toBe("PED-007");
  expect(formatOrderNumber(1234)).toBe("PED-1234");
});

test("returns nothing when there is no order to name", () => {
  expect(formatOrderNumber(null)).toBe("");
  expect(formatOrderNumber(undefined)).toBe("");
  expect(formatOrderNumber(0)).toBe("");
  expect(formatOrderNumber("sin numero")).toBe("");
});

test.each(["PED-020", "20", "020", "ped - 020"])(
  "ADM-55 finds order 20 when searching for %s", async (busqueda) => {
    const order = { idPedido: 20, estado: "Pendiente" };
    request.mockResolvedValue(order);
    const result = await getAdminOrders({ busqueda });
    expect(request).toHaveBeenCalledWith("/api/Pedidos/20", expect.objectContaining({ method: "GET" }));
    expect(result.items).toEqual([order]);
    expect(result.totalItems).toBe(1);
  }
);

test("ADM-55 shows no results when the exact order is absent", async () => {
  request.mockRejectedValue(Object.assign(new Error("No encontrado"), { status: 404 }));
  expect(await getAdminOrders({ busqueda: "PED-020" })).toEqual(expect.objectContaining({ items: [], totalItems: 0 }));
});

test("ADM-55 keeps status filtering and the total even when the match is outside the requested page", async () => {
  request.mockResolvedValue({ idPedido: 20, estado: "Pendiente" });
  expect(await getAdminOrders({ busqueda: "PED-020", estado: "Entregado" }))
    .toEqual(expect.objectContaining({ items: [], totalItems: 0 }));
  expect(await getAdminOrders({ busqueda: "PED-020", pagina: 2 }))
    .toEqual(expect.objectContaining({ items: [], totalItems: 1 }));
});

test("ADM-55 does not silently display a different order", async () => {
  request.mockResolvedValue({ idPedido: 120, estado: "Pendiente" });
  await expect(getAdminOrders({ busqueda: "PED-020" })).rejects.toThrow("pedido distinto");
});

test("ADM-55 preserves authentication errors instead of pretending there are no orders", async () => {
  const denied = Object.assign(new Error("Sin permiso"), { status: 403 });
  request.mockRejectedValue(denied);
  await expect(getAdminOrders({ busqueda: "PED-020" })).rejects.toBe(denied);
});
