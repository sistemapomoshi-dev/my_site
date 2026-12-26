import type { MoreProject } from '../types';

export function renderRdDiagram(kind: MoreProject['diagram']): string {
  const base = 'width="100%" viewBox="0 0 320 120" fill="none" aria-hidden="true"';
  switch (kind) {
    case 'route':
      return `<svg ${base}>
        <rect width="320" height="120" rx="10" fill="#EFECE5"/>
        <path d="M36 86C84 86 92 38 144 38C196 38 206 78 284 42" stroke="#17191C" stroke-width="2" stroke-dasharray="5 5"/>
        <circle cx="36" cy="86" r="6" fill="#B84A27"/>
        <circle cx="144" cy="38" r="5" fill="#FFFFFF" stroke="#17191C" stroke-width="2"/>
        <circle cx="284" cy="42" r="6" fill="#2B6E4F"/>
        <text x="28" y="106" font-family="IBM Plex Mono, monospace" font-size="10" fill="#555B63">МАРШРУТ</text>
        <text x="116" y="25" font-family="IBM Plex Mono, monospace" font-size="10" fill="#555B63">ПРОГРАММА</text>
        <text x="242" y="64" font-family="IBM Plex Mono, monospace" font-size="10" fill="#555B63">ЗАЯВКА</text>
      </svg>`;
    case 'audio':
      return `<svg ${base}>
        <rect width="320" height="120" rx="10" fill="#EFECE5"/>
        <g stroke="#17191C" stroke-width="3" stroke-linecap="round">
          <line x1="34" y1="54" x2="34" y2="66"/>
          <line x1="48" y1="40" x2="48" y2="80"/>
          <line x1="62" y1="48" x2="62" y2="72"/>
          <line x1="76" y1="28" x2="76" y2="92" stroke="#B84A27"/>
          <line x1="90" y1="36" x2="90" y2="84" stroke="#B84A27"/>
          <line x1="104" y1="50" x2="104" y2="70"/>
          <line x1="118" y1="42" x2="118" y2="78"/>
        </g>
        <path d="M138 60H168" stroke="#555B63" stroke-width="1.6"/>
        <path d="M162 54L169 60L162 66" stroke="#555B63" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="182" y="28" width="110" height="64" rx="8" fill="#FFFFFF" stroke="#C9C2B5"/>
        <line x1="196" y1="46" x2="262" y2="46" stroke="#17191C" stroke-width="2.4" stroke-linecap="round"/>
        <line x1="196" y1="60" x2="274" y2="60" stroke="#9E3C1D" stroke-width="2" stroke-linecap="round"/>
        <line x1="196" y1="74" x2="248" y2="74" stroke="#555B63" stroke-width="2" stroke-linecap="round"/>
        <text x="182" y="108" font-family="IBM Plex Mono, monospace" font-size="10" fill="#555B63">TXT · SRT · JSON</text>
      </svg>`;
    case 'desk':
      return `<svg ${base}>
        <rect width="320" height="120" rx="10" fill="#EFECE5"/>
        <rect x="28" y="20" width="264" height="80" rx="8" fill="#FFFFFF" stroke="#C9C2B5"/>
        <line x1="28" y1="40" x2="292" y2="40" stroke="#E2DDD3"/>
        <circle cx="42" cy="30" r="3" fill="#B84A27"/>
        <circle cx="53" cy="30" r="3" fill="#C9C2B5"/>
        <circle cx="64" cy="30" r="3" fill="#2B6E4F"/>
        <rect x="42" y="52" width="66" height="36" rx="5" fill="#F6F4EF" stroke="#E2DDD3"/>
        <rect x="118" y="52" width="76" height="16" rx="4" fill="#F4E6DF"/>
        <rect x="118" y="74" width="112" height="14" rx="4" fill="#EFECE5"/>
        <rect x="240" y="52" width="38" height="36" rx="5" fill="#E5F0EA"/>
        <text x="48" y="74" font-family="IBM Plex Mono, monospace" font-size="9" fill="#17191C">УЧЕНИКИ</text>
        <text x="247" y="74" font-family="IBM Plex Mono, monospace" font-size="9" fill="#2B6E4F">OK</text>
      </svg>`;
    case 'shield':
      return `<svg ${base}>
        <rect width="320" height="120" rx="10" fill="#EFECE5"/>
        <rect x="40" y="24" width="84" height="72" rx="8" fill="#FFFFFF" stroke="#C9C2B5"/>
        <rect x="52" y="38" width="60" height="30" rx="4" fill="#F6F4EF" stroke="#E2DDD3"/>
        <text x="64" y="57" font-family="IBM Plex Mono, monospace" font-size="11" fill="#17191C">PC</text>
        <line x1="68" y1="84" x2="96" y2="84" stroke="#555B63" stroke-width="2" stroke-linecap="round"/>
        <path d="M134 60H186" stroke="#B84A27" stroke-width="2" stroke-dasharray="4 4"/>
        <rect x="196" y="18" width="84" height="84" rx="12" fill="#FFFFFF" stroke="#17191C" stroke-width="1.6"/>
        <rect x="210" y="34" width="56" height="18" rx="4" fill="#E5F0EA"/>
        <rect x="210" y="60" width="56" height="24" rx="4" fill="#B84A27"/>
        <text x="220" y="47" font-family="IBM Plex Mono, monospace" font-size="9" fill="#2B6E4F">+30 МИН</text>
        <text x="222" y="75" font-family="IBM Plex Mono, monospace" font-size="9" fill="#FFFFFF">ПАУЗА</text>
      </svg>`;
    case 'video':
    default:
      return `<svg ${base}>
        <rect width="320" height="120" rx="10" fill="#EFECE5"/>
        <rect x="34" y="22" width="128" height="76" rx="8" fill="#17191C"/>
        <polygon points="88,46 88,74 112,60" fill="#B84A27"/>
        <rect x="180" y="26" width="106" height="14" rx="4" fill="#FFFFFF" stroke="#C9C2B5"/>
        <rect x="180" y="48" width="84" height="14" rx="4" fill="#F4E6DF"/>
        <rect x="180" y="70" width="98" height="14" rx="4" fill="#E5F0EA"/>
        <text x="180" y="106" font-family="IBM Plex Mono, monospace" font-size="10" fill="#555B63">REMOTION · 60 FPS</text>
      </svg>`;
  }
}
