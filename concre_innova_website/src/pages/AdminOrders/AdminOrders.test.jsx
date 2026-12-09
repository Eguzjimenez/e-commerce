import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import AdminOrders from "./AdminOrders";
import { getAdminOrders } from "../../services/orderService";

jest.mock("../../components/AdminLayout/AdminLayout", () => ({ children }) => <div>{children}</div>);
jest.mock("../../services/orderService", () => ({
  ...jest.requireActual("../../services/orderService"),
  getAdminOrders: jest.fn(),
}));

const order = (idPedido) => ({ idPedido, estado: "Pendiente", nombreCliente: "Cliente", fechaPedido: "2026-12-09", total: 1000 });
beforeEach(() => jest.clearAllMocks());

test("ADM-55 does not let an old response replace the order currently searched", async () => {
  let resolveOldSearch;
  getAdminOrders.mockImplementation(({ busqueda }) => {
    if (busqueda === "PED-020") return new Promise((resolve) => { resolveOldSearch = resolve; });
    return Promise.resolve({ items: busqueda === "PED-021" ? [order(21)] : [], totalItems: busqueda ? 1 : 0 });
  });
  render(<AdminOrders />);
  await waitFor(() => expect(getAdminOrders).toHaveBeenCalledTimes(1));
  const search = screen.getByPlaceholderText("Buscar por número o cliente");
  fireEvent.change(search, { target: { value: "PED-020" } });
  await waitFor(() => expect(resolveOldSearch).toBeDefined());
  fireEvent.change(search, { target: { value: "PED-021" } });
  expect(await screen.findByText("PED-021")).toBeInTheDocument();
  await act(async () => { resolveOldSearch({ items: [order(20)], totalItems: 1 }); });
  expect(screen.getByText("PED-021")).toBeInTheDocument();
  expect(screen.queryByText("PED-020")).not.toBeInTheDocument();
});
