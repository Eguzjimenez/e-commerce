import { render, screen } from "@testing-library/react";
import Favorites from "./Favorites";
import { getFavorites } from "../../services/favoriteService";
jest.mock("react-router-dom",()=>({useNavigate:()=>jest.fn(),Link:({children,to,...props})=><a href={to} {...props}>{children}</a>}),{virtual:true});
jest.mock("../../services/favoriteService",()=>({getFavorites:jest.fn(),removeFavorite:jest.fn()}));
test("empty favorites keeps Spanish navigation and accents",async()=>{
  getFavorites.mockResolvedValue([]);
  render(<Favorites />);
  expect(await screen.findByRole("heading",{name:"No tienes favoritos guardados"})).toBeInTheDocument();
  expect(screen.getByRole("link",{name:"Ver catálogo"})).toBeInTheDocument();
  expect(screen.getByText("Explora el catálogo y guarda productos para revisarlos después.")).toBeInTheDocument();
});
