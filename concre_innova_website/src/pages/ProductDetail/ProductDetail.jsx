import { Link, useParams } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import VisualizadorProducto from "../../components/VisualizadorProducto/VisualizadorProducto";
import {
  getCatalogCategories,
  getCatalogProductById,
  getCatalogProductVariants,
  getRelatedCatalogProducts,
} from "../../services/catalogService";
import { addToCart } from "../../services/cartService";
import {
  buildCatalogModalProduct,
  formatCatalogPrice,
  getCatalogProductAttributeText,
  getCatalogProductAvailabilityClass,
  getCatalogProductAvailabilityText,
  getCatalogProductCategoryName,
  getCatalogProductImage,
  handleCatalogImageFallback,
  normalizeCatalogCategories,
} from "../../services/catalogPresentationService";
import { buildProductDetailRoute, PUBLIC_ROUTES } from "../../routes/routes";
import "./ProductDetail.css";

function ProductDetail() {
  const { idProducto } = useParams();
  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [variants, setVariants] = useState([]);
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(Boolean(idProducto));
  const [error, setError] = useState("");
  const [showVisualizer, setShowVisualizer] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadProductDetail() {
      if (!idProducto) {
        setIsLoading(false);
        setProduct(null);
        setRelatedProducts([]);
        setVariants([]);
        setError("Selecciona un producto desde el catalogo.");
        return;
      }

      setIsLoading(true);
      setError("");

      try {
        const relatedProductsRequest = getRelatedCatalogProducts(idProducto).catch(() => []);
        const variantsRequest = getCatalogProductVariants(idProducto);
        const [
          productResponse,
          categoriesResponse,
          relatedProductsResponse,
          variantsResponse
        ] = await Promise.all([
          getCatalogProductById(idProducto),
          getCatalogCategories(),
          relatedProductsRequest,
          variantsRequest,
        ]);

        if (!isMounted) {
          return;
        }

        if (!productResponse) {
          setProduct(null);
          setRelatedProducts([]);
          setVariants([]);
          setError("No se encontrÃ³ el producto solicitado.");
          return;
        }

        setProduct(productResponse);
        setRelatedProducts(Array.isArray(relatedProductsResponse) ? relatedProductsResponse : []);
        const normalizedVariants = Array.isArray(variantsResponse) ? variantsResponse : [];
        const sortedVariants = [...normalizedVariants].sort((a, b) => Number(a.precio) - Number(b.precio));
        const defaultVariant = sortedVariants.find((variant) => variant.estaDisponible) || sortedVariants[0];
        setVariants(normalizedVariants);
        setSelectedVariantId(defaultVariant ? String(defaultVariant.idVariante) : "");
        setCategories(Array.isArray(categoriesResponse) ? categoriesResponse : []);
      } catch (loadError) {
        if (isMounted) {
          setProduct(null);
          setRelatedProducts([]);
          setVariants([]);
          setError(loadError.message || "No se pudo cargar el detalle del producto.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadProductDetail();

    return () => {
      isMounted = false;
    };
  }, [idProducto]);

  const normalizedCategories = useMemo(
    () => normalizeCatalogCategories(categories),
    [categories]
  );

  const selectedVariant = useMemo(() => {
    return variants.find(
      (variant) => String(variant.idVariante) === String(selectedVariantId)
    ) || null;
  }, [selectedVariantId, variants]);

  const handleAddToCart = async () => {
    if (!product) {
      return;
    }

    if (selectedVariant && !selectedVariant.estaDisponible) {
      await Swal.fire({
        icon: "warning",
        title: "Variante no disponible",
        text: "Selecciona una variante disponible para agregarla al carrito.",
      });
      return;
    }

    const cartProduct = buildCatalogModalProduct(product);
    const selectedCartProduct = selectedVariant
      ? {
          ...cartProduct,
          idVariante: selectedVariant.idVariante,
          nombreVariante: selectedVariant.nombreVariante,
          nombre: `${cartProduct.nombre} - ${selectedVariant.nombreVariante}`,
          precio: Number(selectedVariant.precio) || cartProduct.precio,
          price: Number(selectedVariant.precio) || cartProduct.price,
          imagen: selectedVariant.imagen || cartProduct.imagen,
          imageName: selectedVariant.imagen || cartProduct.imageName,
          tamano: selectedVariant.tamano || cartProduct.tamano,
          material: selectedVariant.material || cartProduct.material,
          stock: selectedVariant.stock,
        }
      : cartProduct;
    addToCart(selectedCartProduct, 1);

    await Swal.fire({
      icon: "success",
      title: "Agregado al carrito",
      text: `${selectedCartProduct.nombre || selectedCartProduct.name} fue agregado correctamente.`,
      timer: 1400,
      showConfirmButton: false,
    });
  };

  const visualizerProduct = useMemo(() => {
    if (!product) {
      return null;
    }

    const variantName = selectedVariant?.nombreVariante
      ? `${product.nombre} - ${selectedVariant.nombreVariante}`
      : product.nombre;
    const variantImage = selectedVariant?.imagen || product.imagen;
    const variantPrice = Number(selectedVariant?.precio) || Number(product.precio) || 0;

    return {
      ...product,
      idVariante: selectedVariant?.idVariante,
      nombreVariante: selectedVariant?.nombreVariante,
      tamano: selectedVariant?.tamano || product.tamano,
      material: selectedVariant?.material || product.material,
      precio: variantPrice,
      nombre: variantName,
      imagen: variantImage,
      Imagen: getCatalogProductImage({ ...product, imagen: variantImage }),
      Nombre: variantName,
      Precio: variantPrice,
    };
  }, [product, selectedVariant]);

  if (isLoading) {
    return (
      <div className="product-detail-page container">
        <p className="product-detail-status">Cargando detalle del producto...</p>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="product-detail-page container product-detail-empty">
        <h1>Producto no disponible</h1>
        <p>{error || "No se pudo mostrar el producto solicitado."}</p>
        <Link to={PUBLIC_ROUTES.CATALOG} className="btn">
          Ver catÃ¡logo
        </Link>
      </div>
    );
  }

  const availabilityClass = getCatalogProductAvailabilityClass(product);

  return (
    <>
      <div className="product-detail-page container">
        {/* La disponibilidad se anuncia junto al precio; repetirla sobre la
            foto solo tapaba parte de la pieza. */}
        <div className="product-detail-media product-visual">
          <img
            src={getCatalogProductImage(product)}
            alt={product.nombre}
            onError={(event) => handleCatalogImageFallback(event, product.imagen)}
          />
        </div>

        {/* Orden de lectura: quiÃ©n es el producto, cuÃ¡nto cuesta, quÃ© opciÃ³n se
            elige y quÃ© se puede hacer. La ficha tÃ©cnica queda al final, como
            consulta, en vez de separar el precio de su producto. */}
        <div className="product-detail-info">
          <Link to={PUBLIC_ROUTES.CATALOG} className="product-detail-back">
            Volver al catÃ¡logo
          </Link>

          <header className="product-detail-intro">
            <h1>{product.nombre}</h1>
            <p className="product-detail-description">
              {product.descripcion || "Producto para interiores y exteriores."}
            </p>
          </header>

          <div className="product-detail-price">
            <strong>{formatCatalogPrice(selectedVariant?.precio ?? product.precio)}</strong>
            <span className={`product-detail-availability ${availabilityClass}`}>
              {getCatalogProductAvailabilityText(product)}
            </span>
            <small>IVA incluido</small>
          </div>

          {variants.length > 0 && (
            <label className="product-detail-variant">
              Elige la variante
              <select
                value={selectedVariantId}
                onChange={(event) => setSelectedVariantId(event.target.value)}
              >
                {variants.map((variant) => (
                  <option
                    key={variant.idVariante}
                    value={variant.idVariante}
                    disabled={!variant.estaDisponible}
                  >
                    {variant.nombreVariante} - {formatCatalogPrice(variant.precio)}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="product-detail-actions">
            <button className="btn" type="button" onClick={handleAddToCart}>
              Agregar al carrito
            </button>

            <button
              className="btn secondary product-visualizer-button"
              type="button"
              onClick={() => setShowVisualizer(true)}
            >
              Visualizar en mi espacio
            </button>
          </div>

          <section className="product-detail-sheet">
            <h2>Ficha tÃ©cnica</h2>
            <dl className="product-detail-specs">
              <div>
                <dt>CategorÃ­a</dt>
                <dd>{getCatalogProductCategoryName(product, normalizedCategories)}</dd>
              </div>
              <div>
                <dt>TamaÃ±o</dt>
                <dd>{getCatalogProductAttributeText(selectedVariant || product, "tamano")}</dd>
              </div>
              <div>
                <dt>Material</dt>
                <dd>{getCatalogProductAttributeText(selectedVariant || product, "material")}</dd>
              </div>
              <div>
                <dt>Referencia</dt>
                <dd>#{product.idProducto}</dd>
              </div>
            </dl>
          </section>
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section className="product-related-section container">
          <div className="product-related-header">
            <h2>Productos relacionados</h2>
            <Link to={PUBLIC_ROUTES.CATALOG}>Ver catÃ¡logo</Link>
          </div>

          <div className="product-related-grid">
            {relatedProducts.map((relatedProduct) => (
              <Link
                className="product-related-card"
                key={relatedProduct.idProducto}
                to={buildProductDetailRoute(relatedProduct.idProducto)}
              >
                <img
                  src={getCatalogProductImage(relatedProduct)}
                  alt={relatedProduct.nombre}
                  onError={(event) => handleCatalogImageFallback(event, relatedProduct.imagen)}
                />
                <div>
                  <span>{getCatalogProductCategoryName(relatedProduct, normalizedCategories)}</span>
                  <h3>{relatedProduct.nombre}</h3>
                  <p>
                    {getCatalogProductAttributeText(relatedProduct, "tamano")} -{" "}
                    {getCatalogProductAttributeText(relatedProduct, "material")}
                  </p>
                  <strong>{formatCatalogPrice(relatedProduct.precio)}</strong>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {showVisualizer && visualizerProduct && (
        <VisualizadorProducto
          producto={visualizerProduct}
          productosRecomendados={relatedProducts}
          onClose={() => setShowVisualizer(false)}
        />
      )}
    </>
  );
}

export default ProductDetail;
