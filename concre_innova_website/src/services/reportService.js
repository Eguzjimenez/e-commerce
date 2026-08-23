import { request } from "./apiClient";

function toIsoDate(value) {
  if (!value) {
    return "";
  }

  return String(value).slice(0, 10);
}

export async function getSalesReport({
  fechaDesde,
  fechaHasta,
  idCategoria = "",
} = {}) {
  const query = new URLSearchParams();

  if (fechaDesde) {
    query.set("fechaDesde", toIsoDate(fechaDesde));
  }

  if (fechaHasta) {
    query.set("fechaHasta", toIsoDate(fechaHasta));
  }

  if (idCategoria) {
    query.set("idCategoria", idCategoria);
  }

  const queryString = query.toString();
  return request(`/api/Reportes/ventas${queryString ? `?${queryString}` : ""}`, {
    method: "GET",
  });
}

export async function getPeriodComparison({
  periodoADesde,
  periodoAHasta,
  periodoBDesde,
  periodoBHasta,
}) {
  const query = new URLSearchParams({
    periodoADesde: toIsoDate(periodoADesde),
    periodoAHasta: toIsoDate(periodoAHasta),
    periodoBDesde: toIsoDate(periodoBDesde),
    periodoBHasta: toIsoDate(periodoBHasta),
  });

  return request(`/api/Reportes/comparativo?${query.toString()}`, {
    method: "GET",
  });
}

export async function getBestSellingProducts({
  fechaDesde,
  fechaHasta,
  top = 10,
} = {}) {
  const query = new URLSearchParams({ top: String(top) });

  if (fechaDesde) {
    query.set("fechaDesde", toIsoDate(fechaDesde));
  }

  if (fechaHasta) {
    query.set("fechaHasta", toIsoDate(fechaHasta));
  }

  return request(`/api/Reportes/productos-mas-vendidos?${query.toString()}`, {
    method: "GET",
  });
}

const ESTILO_ENCABEZADO =
  "background:#262b28;color:#ffffff;font-weight:bold;text-align:left;border:1px solid #d9d2c5;";
const ESTILO_CELDA = "border:1px solid #e3ddd1;";
const ESTILO_CELDA_NUMERICA = "border:1px solid #e3ddd1;text-align:right;";
const ESTILO_TOTAL =
  "border:1px solid #d9d2c5;background:#f2eee4;font-weight:bold;text-align:right;";
const ESTILO_TOTAL_NUMERICO =
  "border:1px solid #d9d2c5;background:#f2eee4;font-weight:bold;text-align:right;";

const ENCABEZADOS_REPORTE = [
  "Fecha",
  "Producto",
  "Categoría",
  "Unidades",
  "Pedidos",
  "Ingresos",
];

function escaparHtml(valor) {
  return String(valor ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Hoja de cálculo del reporte con el formato de la marca: encabezado con el
 * periodo, títulos de columna destacados, columnas numéricas alineadas y fila
 * de totales. Se declara UTF-8 para que Excel respete tildes y eñes, que en la
 * exportación anterior en crudo se veían dañadas.
 */
export function buildReportSpreadsheet(items, { fechaDesde, fechaHasta } = {}) {
  const filas = Array.isArray(items) ? items : [];
  const periodo = [fechaDesde, fechaHasta].filter(Boolean).join(" al ");

  const totales = filas.reduce(
    (acumulado, item) => ({
      unidades: acumulado.unidades + Number(item.unidades || 0),
      pedidos: acumulado.pedidos + Number(item.pedidos || 0),
      ingresos: acumulado.ingresos + Number(item.ingresos || 0),
    }),
    { unidades: 0, pedidos: 0, ingresos: 0 }
  );

  const celdasEncabezado = ENCABEZADOS_REPORTE.map(
    (titulo) => `<th style="${ESTILO_ENCABEZADO}">${escaparHtml(titulo)}</th>`
  ).join("");

  const cuerpo = filas
    .map((item) => {
      const texto = [toIsoDate(item.fecha), item.producto, item.categoria]
        .map((valor) => `<td style="${ESTILO_CELDA}">${escaparHtml(valor)}</td>`)
        .join("");

      const numeros = [
        Number(item.unidades || 0),
        Number(item.pedidos || 0),
        Number(item.ingresos || 0).toFixed(2),
      ]
        .map((valor) => `<td style="${ESTILO_CELDA_NUMERICA}">${valor}</td>`)
        .join("");

      return `<tr>${texto}${numeros}</tr>`;
    })
    .join("");

  const filaTotales =
    `<tr>` +
    `<td colspan="3" style="${ESTILO_TOTAL}">Totales del periodo</td>` +
    `<td style="${ESTILO_TOTAL_NUMERICO}">${totales.unidades}</td>` +
    `<td style="${ESTILO_TOTAL_NUMERICO}">${totales.pedidos}</td>` +
    `<td style="${ESTILO_TOTAL_NUMERICO}">${totales.ingresos.toFixed(2)}</td>` +
    `</tr>`;

  return `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head>
<meta charset="utf-8" />
</head><body>
<table border="0" cellspacing="0" cellpadding="6" style="font-family:Segoe UI,Arial,sans-serif;font-size:11pt;">
<tr><td colspan="6" style="font-size:16pt;font-weight:bold;color:#262b28;">Concre Innova · Reporte de ventas</td></tr>
<tr><td colspan="6" style="color:#5f5749;">${escaparHtml(
    periodo ? `Periodo del ${periodo}` : "Periodo completo"
  )}</td></tr>
<tr><td colspan="6"></td></tr>
<tr>${celdasEncabezado}</tr>
${cuerpo}
${filaTotales}
</table>
</body></html>`;
}

export function downloadFile(content, fileName, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
