// Marca de la tienda: un hexagono que enmarca una maceta de concreto con
// una planta creciendo. Vectorial para verse nitida en cualquier tamano
// (navbar, favicon futuro, etc.), sin fondo propio para convivir con
// cualquier superficie donde se coloque.
function Logo({ size = 36, className = "" }) {
  return (
    <svg
      className={`brand-logo ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 40 40"
      role="img"
      aria-label="Concre Innova"
    >
      <path
        d="M20 3.2 L34.4 11.1 V28.9 L20 36.8 L5.6 28.9 V11.1 Z"
        fill="none"
        stroke="var(--laurel)"
        strokeWidth="1.5"
      />

      <path d="M13.5 20.5 L20 17 L26.5 20.5 V29.8 L20 33.3 L13.5 29.8 Z" fill="#d6d2c6" />
      <path d="M20 17 L26.5 20.5 V29.8 L20 33.3 Z" fill="#adaa9c" />

      <path
        d="M20 20.2c-2.4-2.9-2-6.2 0.3-8.9 1.7 2.9 1.8 6.3-0.3 8.9z"
        fill="var(--laurel)"
      />
      <path
        d="M20 20.2c2.5-2.2 5.4-2.5 7.6-0.7-1.9 2.3-5 2.8-7.6 0.7z"
        fill="var(--sage)"
      />
      <path
        d="M20 20.2c-2.5-1.6-5.5-1.5-7.4 0.6 2.1 1.9 5.1 1.8 7.4-0.6z"
        fill="var(--sage)"
      />
    </svg>
  );
}

export default Logo;
