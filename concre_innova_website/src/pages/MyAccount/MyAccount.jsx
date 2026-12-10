import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { UserRound } from "lucide-react";
import Swal from "sweetalert2";
import { getAuth, getUserId, logout } from "../../services/authService";
import { getFavoriteCountAsync } from "../../services/favoriteService";
import { getMyOrders } from "../../services/orderService";
import { getMyQuotations } from "../../services/quotationService";
import { PRIVATE_ROUTES, PUBLIC_ROUTES } from "../../routes/routes";
import { getUserInfo, updateUserInfo } from "../../services/userService";
import "./MyAccount.css";

const ACCOUNT_AUDIT_STORAGE_KEY = "concre_innova_account_audit";
const PROFILE_TIME_ZONE = "America/Costa_Rica";

function readAccountAudit() {
  try {
    const raw = localStorage.getItem(ACCOUNT_AUDIT_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function getLastProfileUpdateForUser(userId) {
  const audit = readAccountAudit();
  return audit?.[String(userId)]?.lastProfileUpdateAt || "";
}

function storeLastProfileUpdateForUser(userId, value) {
  if (!Number.isInteger(userId) || userId <= 0) {
    return;
  }

  const audit = readAccountAudit();
  audit[String(userId)] = {
    ...(audit[String(userId)] || {}),
    lastProfileUpdateAt: value,
  };
  localStorage.setItem(ACCOUNT_AUDIT_STORAGE_KEY, JSON.stringify(audit));
}

function parseProfileDate(value) {
  if (typeof value !== "string") {
    return new Date(value);
  }

  const normalizedValue = value.trim();
  const dateOnlyMatch = normalizedValue.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (dateOnlyMatch) {
    return new Date(
      Date.UTC(
        Number(dateOnlyMatch[1]),
        Number(dateOnlyMatch[2]) - 1,
        Number(dateOnlyMatch[3]),
        12
      )
    );
  }

  const hasTimeZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(normalizedValue);
  const millisecondPrecisionValue = normalizedValue.replace(
    /(\.\d{3})\d+(?=Z$|[+-]\d{2}:?\d{2}$|$)/i,
    "$1"
  );
  const timestamp = hasTimeZone
    ? millisecondPrecisionValue
    : `${millisecondPrecisionValue}Z`;

  return new Date(timestamp);
}

function formatProfileDate(value) {
  if (!value) {
    return "Fecha de registro no disponible";
  }

  const date = parseProfileDate(value);
  if (Number.isNaN(date.getTime())) {
    return "Fecha de registro no disponible";
  }

  return `Miembro desde ${date.toLocaleDateString("es-CR", {
    timeZone: PROFILE_TIME_ZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })}`;
}

function formatLastUpdate(value) {
  if (!value) {
    return "Última actualización: sin registros";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "Última actualización: sin registros";
  }

  return `Última actualización: ${date.toLocaleString("es-CR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })}`;
}

function formatLastLoginSummary(profile) {
  const loginDate =
    profile?.ultimoInicioSesion ||
    profile?.fechaUltimoInicioSesion ||
    profile?.lastLoginAt;
  const loginLocation =
    profile?.ubicacionUltimoInicioSesion ||
    profile?.ultimaUbicacionInicioSesion ||
    profile?.lastLoginLocation;

  if (!loginDate && !loginLocation) {
    return "Último inicio de sesión: sin registro reciente";
  }

  const date = loginDate ? new Date(loginDate) : null;
  const readableDate = date && !Number.isNaN(date.getTime())
    ? date.toLocaleString("es-CR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
    : "fecha no disponible";

  const readableLocation = String(loginLocation || "ubicación no disponible");
  return `Último inicio de sesión: ${readableDate}, ${readableLocation}`;
}

function formatLastLoginSummaryWithFallback(profile, sessionLoginDate) {
  const profileSummary = formatLastLoginSummary(profile);

  if (profileSummary !== "Último inicio de sesión: sin registro reciente") {
    return profileSummary;
  }

  if (!sessionLoginDate) {
    return profileSummary;
  }

  const date = new Date(sessionLoginDate);
  if (Number.isNaN(date.getTime())) {
    return profileSummary;
  }

  const readableDate = date.toLocaleString("es-CR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return `Último inicio de sesión: ${readableDate}`;
}

function MyAccount() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [profile, setProfile] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summary, setSummary] = useState({
    pedidos: 0,
    cotizaciones: 0,
    favoritos: 0,
  });
  const [localLastUpdateAt, setLocalLastUpdateAt] = useState("");
  const [form, setForm] = useState({
    nombre: "",
    apellido: "",
    correo: "",
    telefono: "",
    contrasenaActual: "",
    contrasena: "",
  });

  const userId = useMemo(() => Number(getUserId()), []);
  const authSession = useMemo(() => getAuth(), []);

  useEffect(() => {
    if (!Number.isInteger(userId) || userId <= 0) {
      return;
    }

    setLocalLastUpdateAt(getLastProfileUpdateForUser(userId));
  }, [userId]);

  const loadUserProfile = useCallback(async () => {
    if (!Number.isInteger(userId) || userId <= 0) {
      setError("No se pudo identificar al usuario de la sesion.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await getUserInfo(userId);
      setProfile(response);
      setForm({
        nombre: String(response?.nombre || ""),
        apellido: String(response?.apellido || ""),
        correo: String(response?.correo || ""),
        telefono: String(response?.telefono || ""),
        contrasenaActual: "",
        contrasena: "",
      });
    } catch (loadError) {
      setError(loadError?.message || "No se pudo cargar la informacion de la cuenta.");
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadUserProfile();
  }, [loadUserProfile]);

  useEffect(() => {
    let isMounted = true;

    const loadSummary = async () => {
      setSummaryLoading(true);

      try {
        const [ordersResponse, quotationsResponse, favoriteCount] = await Promise.all([
          getMyOrders(),
          getMyQuotations({ page: 1, pageSize: 1 }),
          getFavoriteCountAsync(),
        ]);

        if (!isMounted) {
          return;
        }

        const orders = Array.isArray(ordersResponse?.pedidos)
          ? ordersResponse.pedidos.length
          : Array.isArray(ordersResponse)
            ? ordersResponse.length
            : 0;

        const quotations = Number(quotationsResponse?.totalItems) ||
          (Array.isArray(quotationsResponse?.items)
            ? quotationsResponse.items.length
            : 0);

        setSummary({
          pedidos: orders,
          cotizaciones: quotations,
          favoritos: Number(favoriteCount) || 0,
        });
      } catch {
        if (isMounted) {
          setSummary({ pedidos: 0, cotizaciones: 0, favoritos: 0 });
        }
      } finally {
        if (isMounted) {
          setSummaryLoading(false);
        }
      }
    };

    loadSummary();

    const handleFavoritesChange = () => {
      loadSummary();
    };

    window.addEventListener("favoriteschange", handleFavoritesChange);

    return () => {
      isMounted = false;
      window.removeEventListener("favoriteschange", handleFavoritesChange);
    };
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previousForm) => ({
      ...previousForm,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);

    try {
      const payload = {
        idUsuario: userId,
        nombre: form.nombre.trim(),
        apellido: form.apellido.trim(),
        correo: form.correo.trim(),
        telefono: form.telefono.trim(),
        contrasena: form.contrasena.trim(),
        contrasenaActual: form.contrasenaActual,
      };

      const response = await updateUserInfo(payload);

      if (Number(response?.codigo) !== 1) {
        throw new Error(response?.mensaje || "No se pudo actualizar la información.");
      }

      await Swal.fire({
        icon: "success",
        title: "Información actualizada",
        text: response.reautenticacionRequerida
          ? "Información actualizada correctamente. Inicia sesión nuevamente."
          : "Información actualizada correctamente",
        timer: 1600,
        showConfirmButton: false,
      });

      if (response.reautenticacionRequerida) {
        await logout();
        return;
      }
      const nowIso = new Date().toISOString();
      setLocalLastUpdateAt(nowIso);
      storeLastProfileUpdateForUser(userId, nowIso);

      await loadUserProfile();
    } catch (saveError) {
      await Swal.fire({
        icon: "error",
        title: "No se pudo actualizar",
        text: saveError?.message || "Intenta nuevamente.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="my-account-page container">
      <header className="my-account-header">
        <h1 className="my-account-title">Mi cuenta</h1>
        <p>Consulta y actualiza la informacion de tu cuenta de cliente.</p>
      </header>

      {loading && <div className="my-account-status">Cargando informacion...</div>}

      {!loading && error && <div className="my-account-error">{error}</div>}

      {!loading && !error && profile && (
        <div className="my-account-layout">
          <aside className="my-account-left-column" aria-label="Resumen de cuenta">
            <section className="my-account-profile-card" aria-label="Perfil">
              <div className="my-account-avatar" aria-hidden="true">
                <UserRound size={24} strokeWidth={1.9} />
              </div>

              <div className="my-account-profile-meta">
                <h2>{`${form.nombre} ${form.apellido}`.trim() || "Mi cuenta"}</h2>
                <p>{form.correo}</p>
                <span>{formatProfileDate(profile?.fechaRegistro || profile?.fechaCreacion)}</span>
              </div>
            </section>

            <Link to={PRIVATE_ROUTES.MY_ORDERS} className="my-account-summary-card">
              <span className="my-account-summary-label">MIS PEDIDOS</span>
              <strong className="my-account-summary-value">
                {summaryLoading ? "-" : summary.pedidos}
              </strong>
              <span className="my-account-summary-meta">
                {summaryLoading
                  ? "Actualizando..."
                  : summary.pedidos === 1
                    ? "1 pedido registrado"
                    : `${summary.pedidos} pedidos registrados`}
              </span>
            </Link>

            <Link to={PRIVATE_ROUTES.MY_QUOTATIONS} className="my-account-summary-card">
              <span className="my-account-summary-label">MIS COTIZACIONES</span>
              <strong className="my-account-summary-value">
                {summaryLoading ? "-" : summary.cotizaciones}
              </strong>
              <span className="my-account-summary-meta">
                {summaryLoading
                  ? "Actualizando..."
                  : summary.cotizaciones === 1
                    ? "1 cotizacion enviada"
                    : `${summary.cotizaciones} cotizaciones enviadas`}
              </span>
            </Link>

            <Link to={PUBLIC_ROUTES.FAVORITES} className="my-account-summary-card">
              <span className="my-account-summary-label">MIS FAVORITOS</span>
              <strong className="my-account-summary-value">
                {summaryLoading ? "-" : summary.favoritos}
              </strong>
              <span className="my-account-summary-meta">
                {summaryLoading
                  ? "Actualizando..."
                  : summary.favoritos === 1
                    ? "1 producto guardado"
                    : `${summary.favoritos} productos guardados`}
              </span>
            </Link>
          </aside>

          <div className="my-account-right-column">
            <section className="my-account-form card">
              <h2>Datos personales</h2>
              <form onSubmit={handleSubmit}>
                <div className="my-account-grid-3x2">
                  <label>
                    <span>Nombre</span>
                    <input
                      name="nombre"
                      value={form.nombre}
                      onChange={handleChange}
                      required
                    />
                  </label>

                  <label>
                    <span>Apellido</span>
                    <input
                      name="apellido"
                      value={form.apellido}
                      onChange={handleChange}
                      required
                    />
                  </label>

                  <label>
                    <span>Correo</span>
                    <input
                      type="email"
                      name="correo"
                      value={form.correo}
                      onChange={handleChange}
                      required
                    />
                  </label>

                  <label>
                    <span>Telefono</span>
                    <input
                      name="telefono"
                      value={form.telefono}
                      onChange={handleChange}
                    />
                  </label>
                </div>

                <div className="my-account-security" aria-label="Seguridad de la cuenta">
                  <h3 className="my-account-security-title">Seguridad de la cuenta</h3>
                  <p className="my-account-security-context">
                    {formatLastLoginSummaryWithFallback(profile, authSession?.loggedAt)}
                  </p>

                  <div className="my-account-security-grid">
                    <label>
                      <span>Contraseña actual</span>
                      <input
                        type="password"
                        name="contrasenaActual"
                        value={form.contrasenaActual}
                        onChange={handleChange}
                        placeholder="••••••••"
                      />
                    </label>

                    <label>
                      <span>Nueva contraseña</span>
                      <input
                        type="password"
                        name="contrasena"
                        value={form.contrasena}
                        onChange={handleChange}
                        placeholder="••••••••"
                      />
                    </label>
                  </div>
                </div>

                <div className="my-account-form-footer">
                  <p className="my-account-last-update">
                    {formatLastUpdate(
                      profile?.fechaActualizacion ||
                      profile?.fechaModificacion ||
                      profile?.updatedAt ||
                      localLastUpdateAt
                    )}
                  </p>

                  <button className="my-account-submit" type="submit" disabled={saving}>
                    {saving ? "Guardando..." : "Guardar cambios"}
                  </button>
                </div>
              </form>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}

export default MyAccount;
