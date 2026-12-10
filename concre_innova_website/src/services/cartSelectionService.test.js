import Swal from "sweetalert2";
import { getCatalogProductVariants } from "./catalogService";
import { selectProductForCart } from "./cartSelectionService";
jest.mock("sweetalert2", () => ({fire:jest.fn()}));
jest.mock("./catalogService", () => ({getCatalogProductVariants:jest.fn(),getProductImageCandidates:jest.fn()}));
const product = {idProducto:40,nombre:"Novas",precio:35000};
const variant = {idVariante:9,nombreVariante:"Grande",precio:50000,estaDisponible:true,tamano:"Grande",material:"Concreto"};
test("quick purchase uses the selected variant and its price", async () => {
  getCatalogProductVariants.mockResolvedValue([variant]);
  Swal.fire.mockResolvedValue({isConfirmed:true,value:"9"});
  expect(await selectProductForCart(product)).toMatchObject({idVariante:9,precio:50000,tamano:"Grande"});
});
test("cancelled selection cannot add the base product", async () => {
  getCatalogProductVariants.mockResolvedValue([variant]);
  Swal.fire.mockResolvedValue({isConfirmed:false});
  expect(await selectProductForCart(product)).toBeNull();
});
test("failed variant lookup cannot silently sell the base product", async () => {
  getCatalogProductVariants.mockRejectedValue(new Error("Sin conexión"));
  Swal.fire.mockResolvedValue({});
  expect(await selectProductForCart(product)).toBeNull();
});
