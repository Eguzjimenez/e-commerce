import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import NotificationList from "../../components/NotificationList/NotificationList";
import PaginationControls from "../../components/PaginationControls/PaginationControls";
import { openChatAssistant } from "../../services/chatService";
import { getNotifications, markNotificationAsRead, markAllNotificationsAsRead, NOTIFICATIONS_CHANGED_EVENT } from "../../services/notificationService";

export default function Notifications() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [unread, setUnread] = useState(false);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState({ items: [], noLeidas: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    const refresh = () => setRevision(value => value + 1);
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, refresh);
    return () => window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, refresh);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    getNotifications({ pagina: page, soloNoLeidas: unread, signal: controller.signal })
      .then(value => {
        if (controller.signal.aborted) return;
        if (page > 1 && !value.items.length) setPage(page - 1);
        else setResult(value);
      })
      .catch(err => { if (!controller.signal.aborted) setError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [page, unread, revision]);
  const mark = async notification => {
    try { await markNotificationAsRead(notification.idNotificacion); }
    catch (err) { setError(err.message); }
  };
  const open = async notification => {
    if (!notification.leida) await mark(notification);
    if (notification.enlace?.startsWith("/") && !notification.enlace.startsWith("//")) navigate(notification.enlace);
    else if (notification.tipo === "Chat") openChatAssistant();
  };
  return <main className="container" style={{ padding: "2rem 1rem", minHeight: "55vh" }}>
    <h1>Notificaciones</h1>
    <label><input type="checkbox" checked={unread} onChange={event => { setUnread(event.target.checked); setPage(1); }} /> Solo sin leer</label>{" "}
    <button type="button" disabled={loading || !result.noLeidas} onClick={async () => {
      try { await markAllNotificationsAsRead(); } catch (err) { setError(err.message); }
    }}>Marcar todas como leídas</button>
    <NotificationList notifications={result.items} loading={loading} error={error}
      emptyMessage={unread ? "No tienes notificaciones sin leer." : "Todavía no tienes notificaciones."}
      onOpen={open} onMarkAsRead={mark} />
    {result.totalPages > 1 && <PaginationControls pagination={result} isLoading={loading} onPageChange={setPage} />}
  </main>;
}
