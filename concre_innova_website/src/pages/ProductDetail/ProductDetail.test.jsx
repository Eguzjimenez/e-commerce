import { fireEvent, render, screen } from "@testing-library/react";
import ProductDetail from "./ProductDetail";
import { getCatalogProductById, getCatalogProductVariants, getRelatedCatalogProducts, getCatalogCategories } from "../../services/catalogService";
jest.mock("react-router-dom", () => ({useParams:()=>({idProducto:"40"}),Link:({children,to,...props})=><a href={to} {...props}>{children}</a>}),{virtual:true});
jest.mock("../../components/VisualizadorProducto/VisualizadorProducto",()=>()=>null);
jest.mock("../../services/catalogService",()=>({getCatalogProductById:jest.fn(),getCatalogProductVariants:jest.fn(),getRelatedCatalogProducts:jest.fn(),getCatalogCategories:jest.fn(),getProductImageCandidates:()=>[]}));
test("technical sheet preserves Spanish labels and follows the chosen variant",async()=>{
  getCatalogProductById.mockResolvedValue({idProducto:40,nombre:"Novas",precio:35000,stock:7,tamano:"Grande",material:"Concreto"});
  getCatalogCategories.mockResolvedValue([]);
  getRelatedCatalogProducts.mockResolvedValue([]);
  getCatalogProductVariants.mockResolvedValue([
    {idVariante:2,nombreVariante:"Grande",precio:50000,tamano:"50 cm",material:"Concreto",estaDisponible:true},
    {idVariante:1,nombreVariante:"Pequeño",precio:35000,tamano:"40 x 34 cm",material:"Concreto",estaDisponible:true},
  ]);
  render(<ProductDetail />);
  expect(await screen.findByRole("heading",{name:"Ficha técnica"})).toBeInTheDocument();
  expect(screen.getByText("Tamaño")).toBeInTheDocument();
  expect(screen.getByText("40 x 34 cm")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Elige la variante"),{target:{value:"2"}});
  expect(screen.getByText("50 cm")).toBeInTheDocument();
  expect(screen.queryByText("40 x 34 cm")).not.toBeInTheDocument();
});
