import { render, screen } from "@testing-library/react";
import { DocumentoComprobante } from "./ComprobantePedido";
jest.mock("@react-pdf/renderer", () => {
  const React = require("react");
  const Element = ({ children }) => React.createElement("div", null, children);
  return { Document: Element, Page: Element, Text: Element, View: Element,
    StyleSheet: { create: value => value }, PDFDownloadLink: Element };
});
test("a pending cash receipt records an order without confirming payment or dollars", () => {
  render(<DocumentoComprobante pedido={{ idPedido: 25, total: 35000, metodoPago: "Efectivo contra entrega", items: [{nombre:"Novas Pequeño",cantidad:1,precio:35000}] }} />);
  expect(screen.getByText("Pendiente")).toBeInTheDocument();
  expect(screen.getByText("TOTAL DEL PEDIDO")).toBeInTheDocument();
  expect(screen.queryByText("Pago confirmado")).not.toBeInTheDocument();
  expect(document.body.textContent).toContain("CRC 35");
  expect(document.body.textContent).not.toContain("$35000");
});
