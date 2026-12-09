import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import Swal from "sweetalert2";
import MyAccount from "./MyAccount";
import { getUserInfo, updateUserInfo } from "../../services/userService";

jest.mock("react-router-dom", () => ({
  Link: ({ to, children, ...props }) => <a href={to} {...props}>{children}</a>,
}), { virtual: true });
jest.mock("../../services/authService", () => ({ getUserId: () => 7, getAuth: () => ({}) }));
jest.mock("../../services/userService", () => ({ getUserInfo: jest.fn(), updateUserInfo: jest.fn() }));
jest.mock("../../services/favoriteService", () => ({ getFavoriteCountAsync: jest.fn().mockResolvedValue(0) }));
jest.mock("../../services/orderService", () => ({ getMyOrders: jest.fn().mockResolvedValue([]) }));
jest.mock("../../services/quotationService", () => ({ getMyQuotations: jest.fn().mockResolvedValue({ items: [] }) }));
jest.mock("sweetalert2", () => ({ fire: jest.fn().mockResolvedValue({}) }));

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  getUserInfo.mockResolvedValue({ nombre: "Ana", apellido: "Prueba", correo: "ana@example.test", telefono: "88888888" });
});

test("BUG-003 confirms a successful profile update with correct accents even with a legacy SQL message", async () => {
  updateUserInfo.mockResolvedValue({ codigo: 1, mensaje: "InformaciÃ³n del usuario actualizada correctamente." });
  render(<MyAccount />);
  fireEvent.change(await screen.findByLabelText("Nombre"), { target: { value: "Ana María" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  await waitFor(() => expect(Swal.fire).toHaveBeenCalledWith(expect.objectContaining({
    icon: "success", title: "Información actualizada", text: "Información actualizada correctamente",
  })));
  expect(updateUserInfo).toHaveBeenCalledWith(expect.objectContaining({ nombre: "Ana María" }));
});

test("BUG-003 does not show success when the profile could not be saved", async () => {
  updateUserInfo.mockResolvedValue({ codigo: 0, mensaje: "El correo ya está registrado." });
  render(<MyAccount />);
  await screen.findByLabelText("Nombre");
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
  await waitFor(() => expect(Swal.fire).toHaveBeenCalledWith(expect.objectContaining({
    icon: "error", text: "El correo ya está registrado.",
  })));
});
