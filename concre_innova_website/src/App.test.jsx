import {act,fireEvent,render,screen} from "@testing-library/react";
import App from "./App";
jest.mock("react-router-dom",()=>({BrowserRouter:({children})=><>{children}</>}),{virtual:true});
jest.mock("./components/Navbar/Navbar",()=>()=>null);
jest.mock("./components/Footer/Footer",()=>()=>null);
jest.mock("./routes/AppRoutes",()=>()=>null);
jest.mock("./pages/Chat/Chat",()=>function Chat(){const [message,setMessage]=require("react").useState("");return <input aria-label="chat privado" value={message} onChange={e=>setMessage(e.target.value)}/>;});
jest.mock("./services/authService",()=>({verifyStoredRecoveryToken:jest.fn()}));
jest.mock("./services/preferencesService",()=>({getStoredTheme:()=>"claro"}));
jest.mock("./services/sessionService",()=>({iniciarVigilanciaDeSesion:jest.fn()}));
jest.mock("sweetalert2",()=>({close:jest.fn()}));
beforeEach(()=>localStorage.clear());
test("clears mounted private state when changing account or logging out",()=>{
  localStorage.setItem("concre_innova_auth",JSON.stringify({idUsuario:1,loggedAt:"first"}));
  render(<App/>);
  fireEvent.change(screen.getByLabelText("chat privado"),{target:{value:"datos de la primera cuenta"}});
  act(()=>{
    localStorage.setItem("concre_innova_auth",JSON.stringify({idUsuario:2,loggedAt:"second"}));
    window.dispatchEvent(new Event("authchange"));
  });
  expect(screen.getByLabelText("chat privado")).toHaveValue("");
  fireEvent.change(screen.getByLabelText("chat privado"),{target:{value:"datos de la segunda cuenta"}});
  act(()=>{localStorage.removeItem("concre_innova_auth");window.dispatchEvent(new Event("storage"));});
  expect(screen.getByLabelText("chat privado")).toHaveValue("");
});
