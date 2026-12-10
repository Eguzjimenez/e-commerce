import { selectProductForCart } from "../../services/cartSelectionService";
import "./Home.css";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  Leaf,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
} from "lucide-react";
import Swal from "sweetalert2";
import { PRIVATE_ROUTES, PUBLIC_ROUTES } from "../../routes/routes";
import ProductModal from "../../components/ProductModal/ProductModal";
import AdvisorDialog from "../../components/AdvisorDialog/AdvisorDialog";
import {
  getCatalogCategories,
  getCatalogProducts,
} from "../../services/catalogService";
import { addToCart } from "../../services/cartService";
import heroBotanicalImage from "../../img/Hero-background.png";
import naranjoRoadImage from "../../img/Naranjo_1.png";
import naranjoLandscapeImage from "../../img/Naranjo_2.png";
import naranjoFarmImage from "../../img/Naranjo_3.png";
import {
  buildCatalogModalProduct,
  buildCatalogProductSummary,
  formatCatalogPrice,
  getCatalogProductAvailabilityClass,
  getCatalogProductAvailabilityText,
  getCatalogProductImage,
  getCatalogProductStock,
  getFeaturedCatalogProducts,
  handleCatalogImageFallback,
  normalizeCatalogCategories,
} from "../../services/catalogPresentationService";

const HERO_HIGHLIGHTS = [
  "Fabricación propia en Naranjo",
  "Piezas de concreto de larga duración",
  "Asesoría antes de comprar",
];

const VALUE_ITEMS = [
  {
    Icono: ShieldCheck,
    titulo: "Materiales de alta calidad",
    detalle: "Concreto arquitectónico de larga duración.",
  },
  {
    Icono: Leaf,
    titulo: "Diseños funcionales y estéticos",
    detalle: "Macetas que elevan y transforman tus espacios.",
  },
  {
    Icono: Truck,
    titulo: "Entregas seguras",
    detalle: "Empaque especializado para que llegue en perfectas condiciones.",
  },
  {
    Icono: BadgeCheck,
    titulo: "Asesoría personalizada",
    detalle: "Te acompañamos en cada paso de tu proyecto.",
  },
];

const STORY_PHOTOS = [naranjoRoadImage, naranjoLandscapeImage, naranjoFarmImage];

function getResponseItems(response) {
  if (Array.isArray(response)) {
    return response;
  }

  return Array.isArray(response?.items) ? response.items : [];
}

function Home() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [productsError, setProductsError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const loadCatalog = async () => {
      setIsLoadingProducts(true);
      setProductsError("");

      try {
        const [productResponse, categoryResponse] = await Promise.all([
          getCatalogProducts({
            page: 1,
            pageSize: 60,
            signal: controller.signal,
          }),
          getCatalogCategories().catch(() => []),
        ]);

        setProducts(getResponseItems(productResponse));
        setCategories(normalizeCatalogCategories(categoryResponse));
      } catch (error) {
        if (error?.name !== "AbortError") {
          setProductsError(
            error?.message || "No fue posible cargar el catálogo."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingProducts(false);
        }
      }
    };

    loadCatalog();
    return () => controller.abort();
  }, []);

  const featuredProducts = useMemo(
    () => getFeaturedCatalogProducts(products, 6),
    [products]
  );

  /** Cada colección muestra una pieza real de esa categoría como portada. */
  const collections = useMemo(() => {
    return categories
      .filter((category) => category.estado !== "Inactivo")
      .map((category) => {
        const productosDeCategoria = products.filter(
          (product) => String(product.idCategoria) === String(category.id)
        );

        return {
          ...category,
          total: productosDeCategoria.length,
          portada: productosDeCategoria[0] || null,
        };
      })
      .filter((category) => category.portada)
      .slice(0, 4);
  }, [categories, products]);

  const openProduct = (product) => {
    setSelectedProduct(buildCatalogModalProduct(product));
  };

  const handleAddToCart = async (product) => {
    const selected = await selectProductForCart(product);
    if (!selected) return;
    addToCart(selected, 1);

    await Swal.fire({
      icon: "success",
      title: "Agregado al carrito",
      text: `${product.nombre || product.name} fue agregado correctamente.`,
      timer: 1400,
      showConfirmButton: false,
    });
  };

  return (
    <div className="home-page">
      {/* ---- Portada ---- */}
      <section className="home-hero">
        <img
          className="home-hero-image"
          src={heroBotanicalImage}
          alt=""
          aria-hidden="true"
        />

        <div className="home-hero-inner">
          <div className="home-hero-panel">
          <span className="home-hero-kicker">
            <MapPin size={13} strokeWidth={2} aria-hidden="true" />
            San Miguel Oeste de Naranjo
          </span>
          <h1>Macetas de concreto con presencia</h1>
          <p>
            Piezas fabricadas a mano para interiores, terrazas y proyectos que
            buscan naturaleza sin exceso visual.
          </p>

          <ul className="home-hero-highlights">
            {HERO_HIGHLIGHTS.map((texto) => (
              <li key={texto}>{texto}</li>
            ))}
          </ul>
          </div>
        </div>
      </section>

      {/* ---- Colecciones ---- */}
      {collections.length > 0 && (
        <section className="home-section home-band home-collections">
          <div className="home-section-heading is-centered">
            <span className="home-section-kicker">Colecciones</span>
            <h2>Explora por espacio</h2>
            <p>Cada categoría reúne las piezas pensadas para ese uso.</p>
          </div>

          <div
            className={`home-collection-grid ${
              collections.length === 2 ? "has-two" : ""
            }`.trim()}
          >
            {collections.map((collection) => (
              <Link
                className="home-collection-card"
                key={collection.id}
                to={`${PUBLIC_ROUTES.CATALOG}?categoria=${collection.id}`}
              >
                <span className="home-collection-media">
                  <img
                    src={getCatalogProductImage(collection.portada)}
                    alt=""
                    aria-hidden="true"
                    onError={(event) =>
                      handleCatalogImageFallback(
                        event,
                        collection.portada.imagen
                      )
                    }
                  />
                </span>
                <span className="home-collection-body">
                  <strong>{collection.name}</strong>
                  <small>
                    {collection.total} pieza{collection.total === 1 ? "" : "s"}
                  </small>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ---- Productos destacados ---- */}
      <section className="home-section home-band is-soft home-featured" id="productos-destacados">
        <div className="home-section-heading is-centered">
          <span className="home-section-kicker">Selección destacada</span>
          <h2>Nuestros productos</h2>
          <p>Precio, material y disponibilidad claros desde el primer vistazo.</p>
        </div>

        {isLoadingProducts && (
          <div className="home-product-grid" aria-hidden="true">
            {[0, 1, 2, 3].map((indice) => (
              <div className="home-product-skeleton" key={indice}>
                <span className="home-skeleton-media" />
                <span className="home-skeleton-line" />
                <span className="home-skeleton-line is-short" />
              </div>
            ))}
          </div>
        )}

        {!isLoadingProducts && productsError && (
          <p className="home-state is-error" role="alert">
            {productsError}
          </p>
        )}

        {!isLoadingProducts && !productsError && (
          <div className="home-product-grid">
            {featuredProducts.map((product, index) => (
              <article
                className="home-product-card"
                key={product.idProducto}
                style={{ "--card-index": index }}
                /* Sin role="button": la ficha ya contiene un boton propio y
                   anidar dos controles rompe la semantica. */
                aria-label={`Ver detalle de ${product.nombre}`}
                onClick={() => openProduct(product)}
                tabIndex={0}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    openProduct(product);
                  }
                }}
              >
                <div className="home-product-media">
                  <img
                    src={getCatalogProductImage(product)}
                    alt={product.nombre}
                    onError={(event) =>
                      handleCatalogImageFallback(event, product.imagen)
                    }
                  />

                  {/* El distintivo solo aparece cuando dice algo: existencias
                      bajas o pieza agotada. */}
                  {getCatalogProductAvailabilityClass(product) !==
                    "catalog-stock--in" && (
                    <span
                      className={`home-product-badge ${getCatalogProductAvailabilityClass(
                        product
                      )}`}
                    >
                      {getCatalogProductStock(product) > 0
                        ? "Últimas piezas"
                        : "Agotado"}
                    </span>
                  )}

                  <button
                    type="button"
                    className="home-product-quick"
                    onClick={(event) => {
                      event.stopPropagation();
                      handleAddToCart(product);
                    }}
                    disabled={getCatalogProductStock(product) === 0}
                  >
                    <ShoppingBag size={16} aria-hidden="true" />
                    Agregar al carrito
                  </button>
                </div>

                <div className="home-product-body">
                  <h3>{product.nombre}</h3>
                  {buildCatalogProductSummary(product) && (
                    <p className="home-product-meta">
                      {buildCatalogProductSummary(product)}
                    </p>
                  )}

                  <div className="home-product-footer">
                    <p className="home-product-price">
                      {product.tieneVariantes ? "Desde " : ""}{formatCatalogPrice(product.precioDesde ?? product.precio)}
                    </p>
                    <span
                      className={`home-product-stock ${getCatalogProductAvailabilityClass(
                        product
                      )}`}
                    >
                      {getCatalogProductAvailabilityText(product)}
                    </span>
                  </div>
                </div>
              </article>
            ))}

            {featuredProducts.length === 0 && (
              <p className="home-state">
                No hay productos destacados disponibles.
              </p>
            )}
          </div>
        )}

        <div className="home-section-footer">
          <Link to={PUBLIC_ROUTES.CATALOG} className="home-button-outline">
            Ver todo el catálogo
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* ---- Acompañamiento ---- */}
      <section className="home-section home-band home-tools">
        <article className="home-tool-card">
          <span className="home-tool-icon" aria-hidden="true">
            <Sparkles size={22} strokeWidth={1.7} />
          </span>
          <h3>¿No sabes cuál elegir?</h3>
          <p>
            El asesor inteligente pregunta por el espacio, la luz y el cuidado
            que puedes dar, y propone las piezas que encajan.
          </p>
          <button
            type="button"
            onClick={() => setAdvisorOpen(true)}
            className="home-button-primary"
          >
            Abrir el asesor
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </article>

        <article className="home-tool-card is-dark">
          <h3>Proyectos a medida</h3>
          <p>
            Cantidades grandes, acabados especiales o entregas coordinadas: arma
            tu solicitud y el equipo responde con una cotización formal.
          </p>
          <Link
            to={PRIVATE_ROUTES.MY_QUOTATIONS}
            className="home-button-on-dark"
          >
            Solicitar cotización
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </article>
      </section>

      {/* ---- Origen ---- */}
      <section className="home-section home-band is-soft home-story">
        <div className="home-story-copy">
          <span className="home-section-kicker">Nosotros</span>
          <h2>Hecho en Naranjo, pensado para durar</h2>
          <p>
            Trabajamos el concreto pieza por pieza en San Miguel Oeste. Cada
            maceta se cura, se lija y se revisa antes de salir, para que aguante
            el sol, la lluvia y los años sin perder la forma.
          </p>
          <Link to={PUBLIC_ROUTES.CONTACT} className="home-section-link">
            Conversar con el equipo
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <div className="home-story-gallery">
          {STORY_PHOTOS.map((foto) => (
            <figure key={foto}>
              {/* Decorativas y bajo el pliegue: se cargan cuando se acercan. */}
              <img src={foto} alt="" aria-hidden="true" loading="lazy" decoding="async" />
            </figure>
          ))}
        </div>
      </section>

      {/* ---- Garantías ---- */}
      <section className="home-section home-band home-values" aria-label="Por qué comprar con nosotros">
        {VALUE_ITEMS.map(({ Icono, titulo, detalle }) => (
          <article key={titulo}>
            <Icono size={26} strokeWidth={1.5} aria-hidden="true" />
            <div>
              <strong>{titulo}</strong>
              <p>{detalle}</p>
            </div>
          </article>
        ))}
      </section>

      <AdvisorDialog open={advisorOpen} onClose={() => setAdvisorOpen(false)} />

      <ProductModal
        product={selectedProduct}
        mode="home"
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />
    </div>
  );
}

export default Home;
