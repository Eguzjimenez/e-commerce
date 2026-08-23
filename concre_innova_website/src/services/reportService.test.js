import { buildReportSpreadsheet } from "./reportService";

const ITEMS = [
  {
    fecha: "2026-08-14T00:00:00",
    producto: "Cónico",
    categoria: "Macetas Exterior",
    unidades: 7,
    pedidos: 1,
    ingresos: 350000,
  },
  {
    fecha: "2026-08-16T00:00:00",
    producto: "Paila",
    categoria: "Macetas Interior",
    unidades: 2,
    pedidos: 1,
    ingresos: 60000,
  },
];

test("declares UTF-8 so the accents survive in the spreadsheet", () => {
  const hoja = buildReportSpreadsheet(ITEMS, {
    fechaDesde: "2026-08-01",
    fechaHasta: "2026-08-31",
  });

  expect(hoja).toContain('<meta charset="utf-8" />');
  expect(hoja).toContain("Cónico");
  expect(hoja).toContain("Categoría");
});

test("adds the brand header, the period and the totals row", () => {
  const hoja = buildReportSpreadsheet(ITEMS, {
    fechaDesde: "2026-08-01",
    fechaHasta: "2026-08-31",
  });

  expect(hoja).toContain("Concre Innova · Reporte de ventas");
  expect(hoja).toContain("Periodo del 2026-08-01 al 2026-08-31");
  expect(hoja).toContain("Totales del periodo");
  expect(hoja).toContain(">9<");
  expect(hoja).toContain(">410000.00<");
});

test("survives an empty period without breaking the totals", () => {
  const hoja = buildReportSpreadsheet([], {});

  expect(hoja).toContain("Periodo completo");
  expect(hoja).toContain(">0.00<");
});
