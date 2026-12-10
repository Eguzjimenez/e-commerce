import { request } from "./apiClient";
import { getInvoices, getInvoiceStatusLabel } from "./invoiceService";
jest.mock("./apiClient", () => ({ request: jest.fn(), buildApiFileUrl: jest.fn() }));
test("void invoices have a label and PED numbers become searchable numeric IDs", async () => {
  request.mockResolvedValue({ items: [] });
  await getInvoices({ searchTerm: "PED-027", status: "anulada" });
  expect(request.mock.calls[0][0]).toContain("busqueda=27");
  expect(request.mock.calls[0][0]).toContain("estado=anulada");
  expect(getInvoiceStatusLabel("anulada")).toBe("Anulada");
});
