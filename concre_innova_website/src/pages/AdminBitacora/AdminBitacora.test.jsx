import { render, screen, waitFor } from "@testing-library/react";
import { getBitacora } from "../../services/bitacoraService";
import AdminBitacora from "./AdminBitacora";

jest.mock("../../services/bitacoraService", () => ({
  getBitacora: jest.fn(),
}));

jest.mock("../../components/AdminLayout/AdminLayout", () => ({ children }) => (
  <div>{children}</div>
));

const REGISTROS = [
  {
    idBitacora: 1,
    fechaHora: "2026-08-23T09:15:00",
    nombreUsuario: "Persona administradora",
    correo: "cuenta@correo.com",
    operacion: "ACCESS",
    tablaAfectada: "Usuarios",
    descripcion: "Acceso al modulo de gestión de usuarios. | Rol: Administrador (1)",
    ipUsuario: "177.93.4.1",
  },
  {
    idBitacora: 2,
    fechaHora: "2026-08-23T09:10:00",
    nombreUsuario: "Persona administradora",
    correo: "cuenta@correo.com",
    operacion: "LOGIN_SUCCESS",
    tablaAfectada: "Usuarios",
    descripcion: "Inicio de sesión exitoso.",
    ipUsuario: "177.93.11.70",
  },
];

beforeEach(() => {
  getBitacora.mockResolvedValue({
    items: REGISTROS,
    pageNumber: 1,
    pageSize: 10,
    totalItems: REGISTROS.length,
  });
});

test("hides the role inside the description", async () => {
  render(<AdminBitacora />);

  await waitFor(() =>
    expect(
      screen.getByText("Acceso al modulo de gestión de usuarios.")
    ).toBeInTheDocument()
  );

  expect(screen.queryByText(/Rol:/)).not.toBeInTheDocument();
  expect(screen.getByText("Inicio de sesión exitoso.")).toBeInTheDocument();
});

test("does not show the IP anywhere in the table", async () => {
  render(<AdminBitacora />);

  await waitFor(() => expect(getBitacora).toHaveBeenCalled());

  expect(screen.queryByRole("columnheader", { name: "IP" })).not.toBeInTheDocument();
  expect(screen.queryByText("177.93.4.1")).not.toBeInTheDocument();
  expect(screen.queryByText("177.93.11.70")).not.toBeInTheDocument();
});
