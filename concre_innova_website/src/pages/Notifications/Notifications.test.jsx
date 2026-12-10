import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import Notifications from "./Notifications";
import { getNotifications } from "../../services/notificationService";
jest.mock("react-router-dom", () => ({useNavigate:()=>jest.fn()}), {virtual:true});
jest.mock("../../services/notificationService", () => ({
  ...jest.requireActual("../../services/notificationService"),
  getNotifications:jest.fn(),markNotificationAsRead:jest.fn(),markAllNotificationsAsRead:jest.fn(),
  NOTIFICATIONS_CHANGED_EVENT:"notificationschange",NOTIFICATIONS_COPY:{cargando:"Cargando notificaciones..."},
  formatNotificationDate:()=>"10/12/2026",
}));
test("full notification page loads and filters unread notifications", async () => {
  getNotifications.mockResolvedValue({items:[],noLeidas:0,totalPages:0});
  render(<Notifications />);
  expect(await screen.findByText("Todavía no tienes notificaciones.")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("checkbox",{name:"Solo sin leer"}));
  await waitFor(()=>expect(getNotifications).toHaveBeenLastCalledWith(expect.objectContaining({soloNoLeidas:true,pagina:1})));
  expect(await screen.findByText("No tienes notificaciones sin leer.")).toBeInTheDocument();
});
