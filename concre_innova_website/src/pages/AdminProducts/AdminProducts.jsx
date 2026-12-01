import "./AdminProducts.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Copy,
  Eye,
  Layers,
  Package,
  Pencil,
  Plus,
  Ruler,
  Search,
  SendHorizontal,
  Tag,
  Trash2,
} from "lucide-react";
import Swal from "sweetalert2";
import AdminLayout from "../../components/AdminLayout/AdminLayout";
import { createTipoProducto } from "../../services/tipoProductoService";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import Modal from "../../components/Modal/Modal";
import PaginationControls from "../../components/PaginationControls/PaginationControls";
import {
  getCatalogCategories,
  getCatalogProducts,
  getCatalogTypes,
} from "../../services/catalogService";
import {
  createProduct,
  deleteProduct,
  duplicateProduct,
  updateProduct,
  uploadProductImage,
  validateProductImage,
} from "../../services/productService";
import {
  buildAdminProductViewModel,
  buildProductRequestPayload,
  CATALOG_FILTER_OPTIONS,
  formatCatalogPrice,
  getProductFormValidation,
  handleCatalogImageCandidateFallback,
  normalizeCatalogCategories,
  normalizeCatalogTypes,
} from "../../services/catalogPresentationService";
import { DEFAULT_PAGINATION, normalizePaginatedResponse } from "../../services/paginationService";

const ADMIN_PRODUCTS_PAGE_SIZE = 9;
const DRAFT_STATUS = "Borrador";

const EMPTY_PRODUCT_FORM = {
  idProducto: null,
  nombre: "",
  descripcion: "",
  precio: "",
  imagen: "",
  idCategoria: "",
  idTipo: "",
  tamano: "",
  material: "",
  caracteristicas: "",
  cantidadDisponible: "",
  cantidadMinima: "",
  estado: "Activo",
};

function isDraftProduct(product) {
  return product?.estado === DRAFT_STATUS;
}

function buildProductFormValues(product) {
  return {
    idProducto: product.idProducto,
    nombre: product.nombre,
    descripcion: product.descripcion,
    precio: String(product.precio),
    imagen: product.imagen,
    idCategoria: product.idCategoria,
    idTipo: product.idTipo,
    tamano: product.tamano,
    material: product.material,
    caracteristicas: product.caracteristicas,
    cantidadDisponible: String(product.cantidadDisponible),
    cantidadMinima: String(product.cantidadMinima),
    estado: product.estado || "Activo",
  };
}

function AdminProducts() {
  const [productList, setProductList] = useState([]);
  const [categoryList, setCategoryList] = useState([]);
  const [typeList, setTypeList] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [viewProduct, setViewProduct] = useState(null);
  const [saving, setSaving] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [modalMode, setModalMode] = useState("add");
  const [productPage, setProductPage] = useState(1);
  // Identificador de la accion en curso, solo para la interfaz.
  const [productoEnProceso, setProductoEnProceso] = useState(null);
  // La referencia se actualiza de forma sincrona: es la que realmente impide
  // que varios clics seguidos disparen la misma operacion mas de una vez.
  const operacionEnCursoRef = useRef(false);
  const [pagination, setPagination] = useState({
    ...DEFAULT_PAGINATION,
    pageSize: ADMIN_PRODUCTS_PAGE_SIZE,
  });

  const [newProduct, setNewProduct] = useState(EMPTY_PRODUCT_FORM);

  // La consulta espera a que se termine de escribir en vez de salir por tecla.
  const busquedaDiferida = useDebouncedValue(searchTerm);

  /**
   * Al elegir "crear tipo nuevo" se pide el nombre, se registra y queda
   * seleccionado, evitando salir del formulario a otra pantalla.
   */
  const handleTypeChange = async (event) => {
    if (event.target.value !== "__nuevo__") {
      handleNewProductChange(event);
      return;
    }

    const { value: nombre } = await Swal.fire({
      title: "Nuevo tipo de producto",
      input: "text",
      inputLabel: "Nombre del tipo",
      inputPlaceholder: "Interior, Exterior, Decorativo...",
      showCancelButton: true,
      confirmButtonText: "Crear",
      cancelButtonText: "Cancelar",
      inputValidator: (valor) =>
        String(valor || "").trim().length < 2 ? "Escribe un nombre válido." : undefined,
    });

    if (!nombre) {
      return;
    }

    try {
      const resultado = await createTipoProducto({
        nombreTipo: nombre.trim(),
        descripcion: "",
      });

      const tipos = await loadLookups();
      const creado = (tipos || []).find(
        (tipo) =>
          String(tipo.nombreTipo ?? tipo.NombreTipo ?? "").trim().toLowerCase() ===
          nombre.trim().toLowerCase()
      );

      const idCreado = resultado?.idTipo ?? creado?.idTipo ?? creado?.IdTipo ?? "";

      if (idCreado) {
        setNewProduct((previo) => ({ ...previo, idTipo: String(idCreado) }));
      }
    } catch (crearError) {
      await Swal.fire({
        icon: "error",
        title: "No se pudo crear el tipo",
        text: crearError.message || "Intenta de nuevo.",
      });
    }
  };

  const loadLookups = async () => {
    try {
      const [categoriesResponse, typesResponse] = await Promise.all([
        getCatalogCategories(),
        getCatalogTypes(),
      ]);

      setCategoryList(Array.isArray(categoriesResponse) ? categoriesResponse : []);
      const tipos = Array.isArray(typesResponse) ? typesResponse : [];
      setTypeList(tipos);
      return tipos;
    } catch (loadError) {
      setError(loadError.message || "No se pudieron cargar los catalogos.");
      setCategoryList([]);
      setTypeList([]);
    }
  };

  const loadProducts = useCallback(async (page = productPage) => {
    setLoading(true);
    setError("");

    try {
      const productsResponse = await getCatalogProducts({
        searchTerm: busquedaDiferida,
        categoryId: selectedCategoryId === "all" ? undefined : selectedCategoryId,
        page,
        pageSize: ADMIN_PRODUCTS_PAGE_SIZE,
        includeDrafts: true,
      });
      const pagedProducts = normalizePaginatedResponse(
        productsResponse,
        page,
        ADMIN_PRODUCTS_PAGE_SIZE
      );

      setProductList(pagedProducts.items);
      setPagination(pagedProducts);
      return pagedProducts;
    } catch (loadError) {
      setError(loadError.message || "No se pudieron cargar los productos.");
      setProductList([]);
      setPagination({
        ...DEFAULT_PAGINATION,
        pageNumber: page,
        pageSize: ADMIN_PRODUCTS_PAGE_SIZE,
      });
      return null;
    } finally {
      setLoading(false);
    }
  }, [productPage, busquedaDiferida, selectedCategoryId]);

  useEffect(() => {
    loadLookups();
  }, []);

  // Una sola carga por cambio de pagina, busqueda o categoria.
  useEffect(() => {
    loadProducts(productPage);
  }, [loadProducts, productPage]);

  const normalizedCategories = useMemo(
    () => normalizeCatalogCategories(categoryList),
    [categoryList]
  );

  const normalizedTypes = useMemo(
    () => normalizeCatalogTypes(typeList),
    [typeList]
  );

  const products = useMemo(
    () => productList.map((product) => buildAdminProductViewModel(product, normalizedCategories)),
    [productList, normalizedCategories]
  );

  const filteredProducts = useMemo(() => {
    return products;
  }, [products]);

  const handleImageFallback = (event, imageCandidates) => {
    handleCatalogImageCandidateFallback(event, imageCandidates);
  };

  const openAddModal = () => {
    setModalMode("add");
    setNewProduct({
      ...EMPTY_PRODUCT_FORM,
      idCategoria: normalizedCategories[0]?.id || "",
    });
    setShowAddModal(true);
  };

  const openEditModal = (product) => {
    setModalMode("edit");
    setNewProduct(buildProductFormValues(product));
    setShowAddModal(true);
  };

  const openViewModal = (product) => {
    setViewProduct(product);
    setShowViewModal(true);
  };

  const closeViewModal = () => {
    setShowViewModal(false);
    setViewProduct(null);
  };

  const closeAddModal = useCallback(() => {
    if (!saving) {
      setShowAddModal(false);
    }
  }, [saving]);

  const handleNewProductChange = (event) => {
    const { name, value } = event.target;
    setNewProduct((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const validationError = validateProductImage(file);
    if (validationError) {
      event.target.value = "";
      await Swal.fire({
        icon: "warning",
        title: "Archivo no válido",
        text: validationError,
      });
      return;
    }

    setImageUploading(true);

    try {
      const imagePath = await uploadProductImage(file);
      setNewProduct((previous) => ({
        ...previous,
        imagen: imagePath,
      }));

      await Swal.fire({
        icon: "success",
        title: "Imagen cargada",
        text: "La imagen se cargo correctamente.",
        timer: 1400,
        showConfirmButton: false,
      });
    } catch (uploadError) {
      await Swal.fire({
        icon: "error",
        title: "No se pudo cargar la imagen",
        text: uploadError.message || "Verifica el archivo seleccionado.",
      });
    } finally {
      setImageUploading(false);
      event.target.value = "";
    }
  };

  const handleSaveProduct = async (event) => {
    event.preventDefault();

    const validation = getProductFormValidation(newProduct);
    if (validation) {
      await Swal.fire({
        icon: "warning",
        title: validation.title,
        text: validation.text,
      });
      return;
    }

    const payload = buildProductRequestPayload(newProduct, modalMode);

    setSaving(true);
    try {
      if (modalMode === "edit") {
        await updateProduct(Number(newProduct.idProducto), payload);
      } else {
        await createProduct(payload);
      }

      setShowAddModal(false);

      await Swal.fire({
        icon: "success",
        title: modalMode === "edit" ? "Actualización exitosa" : "Ingreso exitoso",
        text:
          modalMode === "edit"
            ? "El producto se actualizó correctamente."
            : "El producto se agrego correctamente.",
        timer: 1800,
        showConfirmButton: false,
      });

      setProductPage(1);
      loadProducts(1).catch(() => {
        // Si falla la recarga, se muestra error en pantalla principal.
      });
    } catch (createError) {
      await Swal.fire({
        icon: "error",
        title: modalMode === "edit" ? "No se pudo actualizar" : "No se pudo crear",
        text:
          createError.message ||
          (modalMode === "edit"
            ? "Error al actualizar el producto."
            : "Error al crear el producto."),
      });
    } finally {
      setSaving(false);
    }
  };

  // Crea la copia en estado Borrador y abre el formulario con los datos
  // pre-completados para que el vendedor haga los ajustes.
  const handleDuplicateProduct = async (product) => {
    if (operacionEnCursoRef.current) {
      return;
    }

    operacionEnCursoRef.current = true;
    setProductoEnProceso(product.id);

    try {
      const result = await duplicateProduct(product.id);

      if (result?.codigo !== 1) {
        throw new Error(result?.mensaje || "No se pudo duplicar el producto.");
      }

      setProductPage(1);
      const refreshedPage = await loadProducts(1);
      const duplicated = (refreshedPage?.items || []).find(
        (item) => Number(item.idProducto) === Number(result.idProducto)
      );

      await Swal.fire({
        icon: "success",
        title: "Producto duplicado",
        text: "La copia quedo en estado Borrador. Ajusta los datos y guardala.",
        timer: 2000,
        showConfirmButton: false,
      });

      if (duplicated) {
        openEditModal(buildAdminProductViewModel(duplicated, normalizedCategories));
      }
    } catch (duplicateError) {
      await Swal.fire({
        icon: "error",
        title: "No se pudo duplicar",
        text: duplicateError.message || "Error al duplicar el producto.",
      });
    } finally {
      operacionEnCursoRef.current = false;
      setProductoEnProceso(null);
    }
  };

  const handlePublishProduct = async (product) => {
    if (operacionEnCursoRef.current) {
      return;
    }

    operacionEnCursoRef.current = true;

    const confirmation = await Swal.fire({
      icon: "question",
      title: "Publicar producto",
      text: `Deseas publicar ${product.name} en el catalogo?`,
      showCancelButton: true,
      confirmButtonText: "Si, publicar",
      cancelButtonText: "Cancelar",
    });

    if (!confirmation.isConfirmed) {
      operacionEnCursoRef.current = false;
      return;
    }

    setProductoEnProceso(product.id);

    try {
      const payload = {
        ...buildProductRequestPayload(buildProductFormValues(product), "edit"),
        estado: "Activo",
      };

      await updateProduct(Number(product.idProducto), payload);
      await Swal.fire({
        icon: "success",
        title: "Producto publicado",
        text: "El producto ya esta visible en el catalogo.",
        timer: 1800,
        showConfirmButton: false,
      });

      await loadProducts(productPage);
    } catch (publishError) {
      await Swal.fire({
        icon: "error",
        title: "No se pudo publicar",
        text: publishError.message || "Error al publicar el producto.",
      });
    } finally {
      operacionEnCursoRef.current = false;
      setProductoEnProceso(null);
    }
  };

  const handleDeleteProduct = async (product) => {
    if (operacionEnCursoRef.current) {
      return;
    }

    operacionEnCursoRef.current = true;

    const result = await Swal.fire({
      icon: "warning",
      title: "Eliminar producto",
      text: `Deseas eliminar ${product.name}?`,
      showCancelButton: true,
      confirmButtonText: "Si, eliminar",
      cancelButtonText: "Cancelar",
    });

    if (!result.isConfirmed) {
      operacionEnCursoRef.current = false;
      return;
    }

    setProductoEnProceso(product.id);

    try {
      await deleteProduct(product.id);
      await Swal.fire({
        icon: "success",
        title: "Producto eliminado",
        text: "El producto fue eliminado correctamente.",
      });
      await loadProducts(productPage);
    } catch (deleteError) {
      await Swal.fire({
        icon: "error",
        title: "No se pudo eliminar",
        text: deleteError.message || "Error al eliminar el producto.",
      });
    } finally {
      operacionEnCursoRef.current = false;
      setProductoEnProceso(null);
    }
  };

  return (
    <AdminLayout title="Productos"
      subtitle="Crea, edita y duplica las piezas del catálogo.">
      <div className="admin-products-page">
        <div className="admin-products-topbar">
          <div className="admin-products-filters">
            <label className="admin-products-field admin-products-field-search">
              <span>Buscar producto</span>
              <div className="admin-products-search-wrap">
                <Search size={17} aria-hidden="true" />
                <input
                  type="search"
                  placeholder="Nombre del producto..."
                  className="admin-products-search"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setProductPage(1);
                  }}
                />
              </div>
            </label>

            <label className="admin-products-field">
              <span>Categoría</span>
              <select
                className="admin-products-select"
                value={selectedCategoryId}
                onChange={(e) => {
                  setSelectedCategoryId(e.target.value);
                  setProductPage(1);
                }}
              >
                <option value="all">Todas</option>
                {normalizedCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <button className="admin-primary-button admin-products-add-btn" onClick={openAddModal}>
            <Plus size={18} aria-hidden="true" />
            Agregar producto
          </button>
        </div>

        {error && <div className="admin-products-error">{error}</div>}

        <p className="admin-products-count">
          {pagination.totalItems} producto{pagination.totalItems !== 1 ? "s" : ""} encontrado{pagination.totalItems !== 1 ? "s" : ""}
        </p>

        <div className="admin-products-grid">
          {loading && (
            <div className="admin-products-empty">Cargando productos...</div>
          )}

          {!loading && filteredProducts.map((product) => (
            <div className="admin-product-card" key={product.id}>
              <div className="admin-product-media">
                <img
                  src={product.image}
                  alt={product.name}
                  className="admin-product-image"
                  onError={(event) => handleImageFallback(event, product.imageCandidates)}
                />
                <span
                  className={`admin-product-status ${
                    isDraftProduct(product)
                      ? "draft"
                      : product.status === "Activo"
                      ? "active"
                      : "inactive"
                  }`}
                >
                  {product.status}
                </span>
              </div>

              <div className="admin-product-info">
                <span className="admin-product-category">{product.category}</span>
                <h3>{product.name}</h3>
                <p className="admin-product-price">{formatCatalogPrice(product.price)}</p>

                <div className="admin-product-details">
                  <div className="admin-product-detail">
                    <Package size={15} aria-hidden="true" />
                    <span>Stock</span>
                    <strong>{product.stock}</strong>
                  </div>
                  <div className="admin-product-detail">
                    <Tag size={15} aria-hidden="true" />
                    <span>Tipo</span>
                    <strong>{product.typeName}</strong>
                  </div>
                  <div className="admin-product-detail">
                    <Ruler size={15} aria-hidden="true" />
                    <span>Tamaño</span>
                    <strong>{product.tamano}</strong>
                  </div>
                  <div className="admin-product-detail">
                    <Layers size={15} aria-hidden="true" />
                    <span>Material</span>
                    <strong>{product.material}</strong>
                  </div>
                </div>

                <div className="admin-product-actions">
                  <button className="admin-product-btn" onClick={() => openEditModal(product)}>
                    <Pencil size={15} aria-hidden="true" />
                    Editar
                  </button>

                  {isDraftProduct(product) && (
                    <button
                      className="admin-product-icon-btn"
                      title="Publicar en el catálogo"
                      aria-label="Publicar en el catálogo"
                      onClick={() => handlePublishProduct(product)}
                      disabled={productoEnProceso !== null}
                    >
                      <SendHorizontal size={16} aria-hidden="true" />
                    </button>
                  )}

                  <button
                    className="admin-product-icon-btn"
                    title="Ver detalle"
                    aria-label="Ver detalle"
                    onClick={() => openViewModal(product)}
                  >
                    <Eye size={16} aria-hidden="true" />
                  </button>

                  <button
                    className="admin-product-icon-btn"
                    title="Duplicar producto"
                    aria-label="Duplicar producto"
                    onClick={() => handleDuplicateProduct(product)}
                    disabled={productoEnProceso !== null}
                  >
                    <Copy size={16} aria-hidden="true" />
                  </button>

                  <button
                    className="admin-product-icon-btn danger"
                    title="Eliminar producto"
                    aria-label="Eliminar producto"
                    onClick={() => handleDeleteProduct(product)}
                    disabled={productoEnProceso !== null}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          ))}

          {!loading && filteredProducts.length === 0 && (
            <div className="admin-products-empty">
              No se encontraron productos con los filtros seleccionados.
            </div>
          )}
        </div>

        {!loading && !error && pagination.totalItems > ADMIN_PRODUCTS_PAGE_SIZE && (
          <PaginationControls
            pagination={pagination}
            isLoading={loading}
            onPageChange={setProductPage}
          />
        )}

        <Modal
          open={showAddModal}
          onClose={closeAddModal}
          closeOnBackdrop={!saving}
          title={
            modalMode === "edit"
              ? isDraftProduct(newProduct)
                ? "Editar borrador"
                : "Editar producto"
              : "Nuevo producto"
          }
        >
          <form className="admin-modal-form" onSubmit={handleSaveProduct}>
                <label>
                  Nombre
                  <input
                    type="text"
                    name="nombre"
                    value={newProduct.nombre}
                    onChange={handleNewProductChange}
                    required
                  />
                </label>

                <label>
                  Descripción
                  <textarea
                    name="descripcion"
                    value={newProduct.descripcion}
                    onChange={handleNewProductChange}
                    rows="3"
                  />
                </label>

                <div className="admin-modal-grid">
                  <label>
                    Precio
                    <input
                      type="number"
                      name="precio"
                      step="0.01"
                      min="0"
                      value={newProduct.precio}
                      onChange={handleNewProductChange}
                      required
                    />
                  </label>

                  <label>
                    Categoría
                    <select
                      name="idCategoria"
                      value={newProduct.idCategoria}
                      onChange={handleNewProductChange}
                      required
                    >
                      <option value="">Selecciona</option>
                      {normalizedCategories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Tipo de producto
                    <select
                      name="idTipo"
                      value={newProduct.idTipo || ""}
                      onChange={handleTypeChange}
                    >
                      <option value="">Sin tipo</option>
                      {normalizedTypes.map((type) => (
                        <option key={type.id} value={type.id}>
                          {type.name}
                        </option>
                      ))}
                      <option value="__nuevo__">+ Crear tipo nuevo...</option>
                    </select>
                    <small>
                      Los tipos se definen aquí mismo; no necesitan una pantalla aparte.
                    </small>
                  </label>

                  <label>
                    Tamaño
                    <input
                      type="text"
                      name="tamano"
                      list="product-size-options"
                      value={newProduct.tamano}
                      onChange={handleNewProductChange}
                      placeholder="Ej: Mediano"
                    />
                  </label>

                  <label>
                    Material
                    <input
                      type="text"
                      name="material"
                      list="product-material-options"
                      value={newProduct.material}
                      onChange={handleNewProductChange}
                      placeholder="Ej: Ceramica"
                    />
                  </label>

                  <label>
                    Cantidad disponible
                    <input
                      type="number"
                      name="cantidadDisponible"
                      min="0"
                      value={newProduct.cantidadDisponible}
                      onChange={handleNewProductChange}
                      required
                    />
                  </label>

                  <label>
                    Cantidad minima
                    <input
                      type="number"
                      name="cantidadMinima"
                      min="0"
                      value={newProduct.cantidadMinima}
                      onChange={handleNewProductChange}
                      required
                    />
                  </label>

                </div>

                <datalist id="product-size-options">
                  {CATALOG_FILTER_OPTIONS.SIZES.filter((option) => option.value !== "all").map(
                    (option) => (
                      <option key={option.value} value={option.value} />
                    )
                  )}
                </datalist>

                <datalist id="product-material-options">
                  {CATALOG_FILTER_OPTIONS.MATERIALS.filter((option) => option.value !== "all").map(
                    (option) => (
                      <option key={option.value} value={option.value} />
                    )
                  )}
                </datalist>

                <label>
                  Caracteristicas
                  <textarea
                    name="caracteristicas"
                    value={newProduct.caracteristicas}
                    onChange={handleNewProductChange}
                    rows="3"
                    placeholder="Ej: Resistente a la intemperie, apto para exteriores"
                  />
                </label>

                <label>
                  Imagen del producto
                  <input
                    type="text"
                    name="imagen"
                    value={newProduct.imagen}
                    onChange={handleNewProductChange}
                    placeholder="Ej: bugambilia.jpg"
                    required
                  />
                </label>

                <label>
                  Cargar imagen
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                    onChange={handleImageUpload}
                    disabled={imageUploading || saving}
                  />
                </label>

                <div className="admin-modal-actions">
                  <button type="button" className="admin-product-btn secondary" onClick={closeAddModal} disabled={saving}>
                    Cancelar
                  </button>
                  <button type="submit" className="admin-product-btn" disabled={saving || imageUploading}>
                    {imageUploading ? "Cargando imagen..." : (saving ? (modalMode === "edit" ? "Actualizando..." : "Guardando...") : (modalMode === "edit" ? "Actualizar" : "Registrar producto"))}
                  </button>
                </div>
              </form>
        </Modal>

        <Modal
          open={showViewModal && Boolean(viewProduct)}
          onClose={closeViewModal}
          className="admin-view-modal"
          title="Detalle del producto"
        >
          {viewProduct && (
            <div className="admin-view-product">
              <img
                src={viewProduct.image}
                alt={viewProduct.name}
                className="admin-view-product-image"
                onError={(event) => handleImageFallback(event, viewProduct.imageCandidates)}
              />

              <div className="admin-view-product-info">
                <span className="admin-view-product-category">{viewProduct.category || "-"}</span>
                <h3 className="admin-view-product-name">{viewProduct.nombre || "-"}</h3>
                <p className="admin-view-product-price">{formatCatalogPrice(viewProduct.price)}</p>

                {viewProduct.descripcion && (
                  <p className="admin-view-product-description">{viewProduct.descripcion}</p>
                )}

                <dl className="admin-view-product-grid">
                  <div>
                    <dt>Tipo</dt>
                    <dd>{viewProduct.typeName || "-"}</dd>
                  </div>
                  <div>
                    <dt>Tamaño</dt>
                    <dd>{viewProduct.tamano || "-"}</dd>
                  </div>
                  <div>
                    <dt>Material</dt>
                    <dd>{viewProduct.material || "-"}</dd>
                  </div>
                  <div>
                    <dt>Disponible</dt>
                    <dd>{viewProduct.cantidadDisponible}</dd>
                  </div>
                  <div>
                    <dt>Estado</dt>
                    <dd>{viewProduct.estado || "Activo"}</dd>
                  </div>
                  <div>
                    <dt>Archivo de imagen</dt>
                    <dd>{viewProduct.imagen || "-"}</dd>
                  </div>
                </dl>

                {viewProduct.caracteristicas && (
                  <div className="admin-view-product-features">
                    <span>Características</span>
                    <p>{viewProduct.caracteristicas}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </Modal>
      </div>
    </AdminLayout>
  );
}

export default AdminProducts;
