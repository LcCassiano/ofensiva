// Emblema de rank desenhado em SVG (sem imagem externa). Um escudo na cor do
// rank, com uma gema central cujo brilho aumenta nos ranks mais altos. O
// parâmetro `tamanho` controla o lado em pixels.
export function Emblema({ rank, tamanho = 96, ativo = true }) {
  const { cor, corEscura, id } = rank;
  const g = ativo ? cor : "#334155";
  const gEsc = ativo ? corEscura : "#1e293b";
  const uid = `em-${id}`;

  // Diamante e Esmeralda ganham facetas extras; do Ouro pra cima, um anel.
  const topo = ["ouro", "platina", "esmeralda", "diamante"].includes(id);
  const facetado = ["esmeralda", "diamante"].includes(id);

  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 100 110" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={g} />
          <stop offset="100%" stopColor={gEsc} />
        </linearGradient>
      </defs>

      {/* anel externo dos ranks altos */}
      {topo && ativo && (
        <path
          d="M50 4 L88 20 V54 C88 78 71 96 50 104 C29 96 12 78 12 54 V20 Z"
          fill="none"
          stroke={g}
          strokeWidth="2"
          opacity="0.35"
        />
      )}

      {/* corpo do escudo */}
      <path
        d="M50 10 L82 24 V54 C82 75 68 90 50 97 C32 90 18 75 18 54 V24 Z"
        fill={`url(#${uid}-g)`}
        stroke={gEsc}
        strokeWidth="2"
      />

      {/* brilho superior */}
      <path
        d="M50 10 L82 24 V40 C70 30 56 27 50 27 C44 27 30 30 18 40 V24 Z"
        fill="#ffffff"
        opacity={ativo ? 0.18 : 0.05}
      />

      {/* gema central */}
      <g transform="translate(50 52)">
        <polygon
          points="0,-16 14,-4 9,14 -9,14 -14,-4"
          fill="#ffffff"
          opacity={ativo ? 0.9 : 0.25}
        />
        <polygon
          points="0,-16 14,-4 0,0 -14,-4"
          fill="#ffffff"
          opacity={ativo ? 0.55 : 0.15}
        />
        {facetado && ativo && (
          <>
            <line x1="0" y1="-16" x2="0" y2="14" stroke={gEsc} strokeWidth="1" opacity="0.4" />
            <line x1="-14" y1="-4" x2="14" y2="-4" stroke={gEsc} strokeWidth="1" opacity="0.4" />
          </>
        )}
      </g>
    </svg>
  );
}
