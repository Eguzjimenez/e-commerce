import { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import AdminLayout from "../../components/AdminLayout/AdminLayout";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import PaginationControls from "../../components/PaginationControls/PaginationControls";
import {
  deactivateUser,
  getRoles,
  getUserDetail,
  getUserList,
  updateUser,
} from "../../services/userService";
import "./AdminUsers.css";
import { getAuth } from "../../services/authService";
import { DEFAULT_PAGINATION, normalizePaginatedResponse } from "../../services/paginationService";

const ADMIN_USERS_PAGE_SIZE = 10;

const roleNames = {
  1: "Administrador",
  2: "Vendedor",
  3: "Cliente",
  4: "Inactivo",
};

const roleOptions = [
  { id: 1, label: "Administrador" },
  { id: 2, label: "Vendedor" },
  { id: 3, label: "Cliente" },
  { id: 4, label: "Inactivo" },
];

function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRole, setSelectedRole] = useState("Todos");
  const [loading, setLoading] = useState(true);
  const [userPage, setUserPage] = useState(1);
  const [pagination, setPagination] = useState({
    ...DEFAULT_PAGINATION,
    pageSize: ADMIN_USERS_PAGE_SIZE,
  });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [formData, setFormData] = useState({
    idUsuario: null,
    nombre: "",
    apellido: "",
    correo: "",
    contrasena: "",
    telefono: "",
    idRol: 3,
  });

  // La consulta espera a que se termine de escribir en vez de salir por tecla.
  const busquedaDiferida = useDebouncedValue(searchTerm);

  useEffect(() => {
    loadRoles();
  }, []);

  useEffect(() => {
    loadUsers(userPage);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPage, busquedaDiferida, selectedRole]);

  const loadRoles = async () => {
    try {
      const rolesData = await getRoles();
      setRoles(Array.isArray(rolesData) ? rolesData : []);
    } catch (error) {
      await Swal.fire({
        icon: "error",
        title: "Error",
        text: error.message || "No se pudieron cargar los roles.",
      });
    }
  };

  const loadUsers = async (page = userPage) => {
    setLoading(true);

    try {
      const usersData = await getUserList({
        page,
        pageSize: ADMIN_USERS_PAGE_SIZE,
        searchTerm: busquedaDiferida,
        roleId: selectedRole === "Todos" ? undefined : selectedRole,
      });
      const pagedUsers = normalizePaginatedResponse(
        usersData,
        page,
        ADMIN_USERS_PAGE_SIZE
      );

      setUsers(pagedUsers.items);
      setPagination(pagedUsers);
    } catch (error) {
      setUsers([]);
      setPagination({
        ...DEFAULT_PAGINATION,
        pageNumber: page,
        pageSize: ADMIN_USERS_PAGE_SIZE,
      });
      await Swal.fire({
        icon: "error",
        title: "Error",
        text: error.message || "No se pudo cargar la información de usuarios.",
      });
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = useMemo(() => {
    return users;
  }, [users]);

  const openEditModal = (user) => {
    setSelectedUser(null);
    setFormData({
      ...user,
      contrasena: "",
    });
    setIsModalOpen(true);
  };

  const openDetailModal = async (user) => {
    setIsModalOpen(false);
    setIsDetailOpen(true);
    setDetailLoading(true);
    setSelectedUser(null);

    try {
      const detail = await getUserDetail(user.idUsuario);
      setSelectedUser(detail);
    } catch (error) {
      setIsDetailOpen(false);
      await Swal.fire({
        icon: "error",
        title: "Error",
        text: error.message || "No se pudo cargar el detalle del usuario.",
      });
    } finally {
      setDetailLoading(false);
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
  };

  const closeDetailModal = () => {
    setIsDetailOpen(false);
    setSelectedUser(null);
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;
    const normalizedValue = name === "telefono"
      ? value.replace(/\D/g, "")
      : value;

    setFormData((prev) => ({
      ...prev,
      [name]: name === "idRol" ? Number(normalizedValue) : normalizedValue,
    }));
  };

  const handleSaveUser = async (event) => {
    event.preventDefault();
    try {
      await updateUser({ idUsuario: formData.idUsuario, idRol: formData.idRol });
      await Swal.fire({
        icon: "success",
        title: "Rol actualizado",
        text: "El rol y estado del usuario se actualizaron correctamente.",
      });
      closeModal();
      setUserPage(1);
      await loadUsers(1);
    } catch (error) {
      await Swal.fire({
        icon: "error",
        title: "Error",
        text: error.message || "No se pudo guardar el usuario.",
      });
    }
  };

  const handleDeleteUser = async (user) => {
    const result = await Swal.fire({
      icon: "warning",
      title: "Inactivar usuario",
      text: `Deseas inactivar al usuario ${user.nombre} ${user.apellido}?`,
      showCancelButton: true,
      confirmButtonText: "Si, inactivar",
      cancelButtonText: "Cancelar",
    });

    if (!result.isConfirmed) {
      return;
    }

    try {
      await deactivateUser(user.idUsuario);
      await Swal.fire({
        icon: "success",
        title: "Usuario inactivado",
        text: "El usuario fue marcado como inactivo.",
      });
      await loadUsers(userPage);
    } catch (error) {
      await Swal.fire({
        icon: "error",
        title: "Error",
        text: error.message || "No se pudo inactivar el usuario.",
      });
    }
  };

  const availableRoleOptions =
    roles.length > 0
      ? roles.map((role) => ({ id: role.idRol, label: role.nombreRol }))
      : roleOptions;

  const getRoleLabel = (idRol) => {
    const role = roles.find((roleItem) => roleItem.idRol === idRol);
    return role?.nombreRol || roleNames[idRol] || "Desconocido";
  };

  const formatDate = (value) => {
    if (!value) {
      return "No disponible";
    }

    return new Date(value).toLocaleString();
  };

  return (
    <AdminLayout title="Usuarios"
      subtitle="Administra las cuentas y el rol asignado a cada persona.">
      <div className="admin-users-page">
        <div className="admin-users-topbar">
          <div className="admin-users-filters">
            <div className="admin-users-searchbar">
              <input
                type="text"
                placeholder="Buscar usuario"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setUserPage(1);
                }}
              />
            </div>

            <select
              className="admin-users-role-filter"
              value={selectedRole}
              onChange={(e) => {
                setSelectedRole(e.target.value);
                setUserPage(1);
              }}
            >
              <option value="Todos">Todos los roles</option>
              {roles.map((role) => (
                <option key={role.idRol} value={role.idRol}>
                  {role.nombreRol}
                </option>
              ))}
            </select>
          </div>

          <p>Cada persona registra su cuenta y contraseña. Aquí se administran roles y estado.</p>
        </div>

        <p className="admin-users-count">
          {pagination.totalItems} usuario{pagination.totalItems !== 1 ? "s" : ""} encontrado{pagination.totalItems !== 1 ? "s" : ""}
        </p>

        <div className="admin-table-wrapper">
          <table className="admin-users-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Correo</th>
                <th>Teléfono</th>
                <th>Rol</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="admin-empty-row">
                    Cargando usuarios...
                  </td>
                </tr>
              ) : filteredUsers.map((user) => (
                <tr key={user.idUsuario}>
                  <td>
                    <button
                      type="button"
                      className="user-name-button"
                      onClick={() => openDetailModal(user)}
                    >
                      {`${user.nombre} ${user.apellido}`}
                    </button>
                  </td>
                  <td>{user.correo}</td>
                  <td>{user.telefono}</td>
                  <td>{getRoleLabel(user.idRol)}</td>
                  <td className="admin-users-actions">
                    <button
                      type="button"
                      className="action-button"
                      onClick={() => openDetailModal(user)}
                    >
                      Ver
                    </button>
                    <button
                      type="button"
                      className="action-button edit"
                      onClick={() => openEditModal(user)}
                      disabled={user.idUsuario === getAuth()?.idUsuario}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      className="action-button delete"
                      onClick={() => handleDeleteUser(user)}
                      disabled={user.idRol === 4 || user.idUsuario === getAuth()?.idUsuario}
                    >
                      Inactivar
                    </button>
                  </td>
                </tr>
              ))}

              {!loading && filteredUsers.length === 0 && (
                <tr>
                  <td colSpan="5" className="admin-empty-row">
                    No se encontraron usuarios.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {!loading && pagination.totalItems > ADMIN_USERS_PAGE_SIZE && (
          <PaginationControls
            pagination={pagination}
            isLoading={loading}
            onPageChange={setUserPage}
          />
        )}

        {isModalOpen && (
          <div className="admin-modal-overlay">
            <div className="admin-modal">
              <div className="admin-modal-header">
                <h2>
                  Administrar rol y estado
                </h2>
                <button className="modal-close" onClick={closeModal}>
                  x
                </button>
              </div>

              <form className="admin-user-form" onSubmit={handleSaveUser}>
                <div className="form-row">
                  <label>Nombre</label>
                  <input
                    name="nombre" readOnly
                    value={formData.nombre}
                    onChange={handleFormChange}
                    required
                  />
                </div>
                <div className="form-row">
                  <label>Apellido</label>
                  <input
                    name="apellido" readOnly
                    value={formData.apellido}
                    onChange={handleFormChange}
                    required
                  />
                </div>
                <div className="form-row">
                  <label>Correo</label>
                  <input
                    name="correo" readOnly
                    type="email"
                    value={formData.correo}
                    onChange={handleFormChange}
                    inputMode="email"
                    required
                  />
                </div>
                <div className="form-row">
                  <label>Teléfono</label>
                  <input
                    name="telefono" readOnly
                    type="tel"
                    value={formData.telefono}
                    onChange={handleFormChange}
                    inputMode="numeric"
                    pattern="[0-9]+"
                    required
                  />
                </div>
                <div className="form-row">
                  <label>Rol</label>
                  <select
                    name="idRol"
                    value={formData.idRol}
                    onChange={handleFormChange}
                  >
                    {availableRoleOptions.map((role) => (
                      <option key={role.id} value={role.id}>
                        {role.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="modal-actions">
                  <button type="button" className="secondary" onClick={closeModal}>
                    Cancelar
                  </button>
                  <button type="submit" className="admin-primary-button">
                    Guardar cambios
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {isDetailOpen && (
          <div className="admin-modal-overlay">
            <div className="admin-modal admin-detail-modal">
              <div className="admin-modal-header">
                <h2>Detalle de usuario</h2>
                <button className="modal-close" onClick={closeDetailModal}>
                  x
                </button>
              </div>

              {detailLoading && <p className="admin-detail-loading">Cargando detalle...</p>}

              {!detailLoading && selectedUser && (
                <div className="admin-user-detail-grid">
                  <div className="detail-item">
                    <span>Nombre</span>
                    <strong>{`${selectedUser.nombre} ${selectedUser.apellido}`}</strong>
                  </div>
                  <div className="detail-item">
                    <span>Correo</span>
                    <strong>{selectedUser.correo}</strong>
                  </div>
                  <div className="detail-item">
                    <span>Teléfono</span>
                    <strong>{selectedUser.telefono || "No disponible"}</strong>
                  </div>
                  <div className="detail-item">
                    <span>Rol</span>
                    <strong>{selectedUser.nombreRol || getRoleLabel(selectedUser.idRol)}</strong>
                  </div>
                  <div className="detail-item">
                    <span>Estado</span>
                    <strong>{selectedUser.idRol === 4 ? "Inactivo" : selectedUser.estado}</strong>
                  </div>
                  <div className="detail-item">
                    <span>Fecha de registro</span>
                    <strong>{formatDate(selectedUser.fechaRegistro)}</strong>
                  </div>
                </div>
              )}

              <div className="modal-actions">
                <button type="button" className="secondary" onClick={closeDetailModal}>
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

export default AdminUsers;
