import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import Home from "./Home";
import { getAdvisorQuestionnaire } from "../../services/advisorService";
import { getCatalogCategories, getCatalogProducts } from "../../services/catalogService";

const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({
  Link: ({ to, children, ...props }) => <a href={to} {...props}>{children}</a>,
  useNavigate: () => mockNavigate,
}), { virtual: true });
jest.mock("../../services/catalogService", () => ({
  ...jest.requireActual("../../services/catalogService"),
  getCatalogCategories: jest.fn().mockResolvedValue([]),
  getCatalogProducts: jest.fn().mockResolvedValue({ items: [] }),
}));
jest.mock("../../services/advisorService", () => ({
  ...jest.requireActual("../../services/advisorService"),
  getAdvisorQuestionnaire: jest.fn(),
}));

beforeEach(() => {
  jest.clearAllMocks();
  getCatalogCategories.mockResolvedValue([]);
  getCatalogProducts.mockResolvedValue({ items: [] });
  getAdvisorQuestionnaire.mockResolvedValue({ preguntas: [{
    idPregunta: 1, codigo: "espacio", texto: "¿Dónde colocarás el macetero?",
    opciones: [{ idOpcion: 1, etiqueta: "Interior" }],
  }] });
});

test("BUG-001 opens the real advisor from Home without navigating to the catalog", async () => {
  render(<Home />);
  expect(getAdvisorQuestionnaire).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Abrir el asesor" }));
  const dialog = screen.getByRole("dialog", { name: "Asesor inteligente" });
  await waitFor(() => expect(getAdvisorQuestionnaire).toHaveBeenCalledTimes(1));
  const start = await within(dialog).findByRole("button", { name: "Iniciar cuestionario" });
  await waitFor(() => expect(start).toBeEnabled());
  fireEvent.click(start);
  expect(await within(dialog).findByRole("radio", { name: /Interior/ })).toBeInTheDocument();
  expect(mockNavigate).not.toHaveBeenCalled();
  fireEvent.click(within(dialog).getByRole("button", { name: "Cerrar" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("BUG-002 links custom projects to the page containing the quotation form", async () => {
  render(<Home />);
  expect(screen.getByRole("link", { name: "Solicitar cotización" }))
    .toHaveAttribute("href", "/mis-cotizaciones");
  await screen.findByText("No hay productos destacados disponibles.");
});
