import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import Swal from "sweetalert2";
import AdminUsers from "./AdminUsers";
import {getRoles,getUserList,updateUser} from "../../services/userService";
jest.mock("../../components/AdminLayout/AdminLayout",()=>({children})=><div>{children}</div>);
jest.mock("../../services/authService",()=>({getAuth:()=>({idUsuario:7})}));
jest.mock("../../services/userService",()=>({getRoles:jest.fn(),getUserList:jest.fn(),getUserDetail:jest.fn(),updateUser:jest.fn(),deactivateUser:jest.fn()}));
jest.mock("sweetalert2",()=>({fire:jest.fn().mockResolvedValue({})}));
beforeEach(()=>{
  jest.clearAllMocks();
  getRoles.mockResolvedValue([{idRol:1,nombreRol:"Administrador"},{idRol:3,nombreRol:"Cliente"}]);
  getUserList.mockResolvedValue([{idUsuario:8,nombre:"Ana",apellido:"Cliente",correo:"ana@example.test",telefono:"88888888",idRol:3}]);
});
test("admin has no account creation or personal credential editing UI and sends only a role", async()=>{
  const {container}=render(<AdminUsers/>);
  fireEvent.click(await screen.findByRole("button",{name:"Editar"}));
  expect(screen.queryByRole("button",{name:"Agregar usuario"})).not.toBeInTheDocument();
  for(const name of ["nombre","apellido","correo","telefono"]) expect(container.querySelector(`[name="${name}"]`)).toHaveAttribute("readonly");
  expect(container.querySelector('[type="password"]')).toBeNull();
  fireEvent.change(container.querySelector('[name="idRol"]'),{target:{value:"1"}});
  fireEvent.click(screen.getByRole("button",{name:"Guardar cambios"}));
  await waitFor(()=>expect(updateUser).toHaveBeenCalledWith({idUsuario:8,idRol:1}));
  expect(Swal.fire).toHaveBeenCalledWith(expect.objectContaining({icon:"success"}));
});
test("own administrative role and deactivation controls are disabled",async()=>{
  getUserList.mockResolvedValue([{idUsuario:7,nombre:"Yo",apellido:"Admin",correo:"me@example.test",telefono:"88888888",idRol:1}]);
  render(<AdminUsers/>);
  expect(await screen.findByRole("button",{name:"Editar"})).toBeDisabled();
  expect(screen.getByRole("button",{name:"Inactivar"})).toBeDisabled();
});
