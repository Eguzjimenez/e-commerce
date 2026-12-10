import Swal from "sweetalert2";
import { getCatalogProductVariants } from "./catalogService";
import { formatCatalogPrice } from "./catalogPresentationService";

// Every quick purchase uses an actual variant; cancelling leaves the cart untouched.
export async function selectProductForCart(product) {
  if (product.idVariante) return product;
  try {
    const variants = await getCatalogProductVariants(product.idProducto ?? product.id);
    if (!Array.isArray(variants)) throw new Error("No se pudieron consultar las presentaciones.");
    if (!variants.length) return product;
    const available = variants.filter(variant => variant.estaDisponible);
    if (!available.length) throw new Error("No hay presentaciones disponibles para este producto.");
    const result = await Swal.fire({
      titleText: `Elige la presentación de ${product.nombre || product.name}`,
      input: "select",
      inputOptions: Object.fromEntries(available.map(variant => [String(variant.idVariante), `${variant.nombreVariante} - ${formatCatalogPrice(variant.precio)}`])),
      inputPlaceholder: "Selecciona una presentación",
      inputValidator: value => !value ? "Selecciona una presentación." : undefined,
      showCancelButton: true, confirmButtonText: "Agregar", cancelButtonText: "Cancelar",
    });
    if (!result.isConfirmed) return null;
    const variant = available.find(item => String(item.idVariante) === String(result.value));
    if (!variant) return null;
    return { ...product, idVariante: variant.idVariante, nombreVariante: variant.nombreVariante,
      nombre: `${product.nombre || product.name} - ${variant.nombreVariante}`, precio: Number(variant.precio),
      tamano: variant.tamano, material: variant.material, imagen: variant.imagen || product.imagen };
  } catch (error) {
    await Swal.fire({icon:"error",title:"No se pudo agregar el producto",text:error.message});
    return null;
  }
}
