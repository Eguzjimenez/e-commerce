import { formatOrderNumber } from "./orderService";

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
