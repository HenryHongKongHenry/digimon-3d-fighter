import type { DigimonFormConfig, DigimonId, DigimonSpec, DigimonStage } from '../types/game';

function createAvatarSvg(
  bgStart: string,
  bgEnd: string,
  accent: string,
  motif: string
): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${bgStart}"/>
          <stop offset="100%" stop-color="${bgEnd}"/>
        </linearGradient>
      </defs>
      <rect width="96" height="96" rx="14" fill="url(#bg)"/>
      <path d="M8 72 L24 88 H8 Z M88 24 L72 8 H88 Z" fill="${accent}" opacity="0.28"/>
      <rect x="4" y="4" width="88" height="88" rx="11" fill="none" stroke="${accent}" stroke-opacity="0.55" stroke-width="2"/>
      ${motif}
    </svg>`
  )}`;
}

/**
 * 初代 8 隻數碼暴龍模組化資料表：
 * 每隻角色分為 rookie（成長期）與 mega（究極體）兩個完整形態配置，
 * 涵蓋名稱、顏色主題、體型縮放、移動速度、基礎攻擊力、必殺技與投射物外觀參數，
 * 並統一對應 public/assets/ 下的 modelPath（.glb）與 portraitPath（頭像圖檔），
 * 檔案尚未放入前會自動 Fallback 使用內建幾何體模型與 SVG 頭像。
 */
export const DIGIMON_ROSTER: readonly DigimonSpec[] = [
  // 1. 亞古獸 -> 戰鬥暴龍獸
  {
    id: 'agumon',
    crestName: '勇氣',
    attribute: '疫苗種',
    roleTag: '全能近戰',
    maxHp: 1000,
    avatarSvg: createAvatarSvg(
      '#451a03',
      '#9a3412',
      '#fb923c',
      `
        <polygon points="22,68 32,30 62,26 76,46 68,68" fill="#f59e0b"/>
        <polygon points="56,34 78,44 74,56 54,52" fill="#fbbf24"/>
        <circle cx="46" cy="42" r="5" fill="#10b981"/>
        <circle cx="47" cy="41" r="2" fill="#0f172a"/>
        <polygon points="62,56 66,62 70,56" fill="#fff"/>
        <polygon points="22,74 34,64 46,74" fill="#ea580c"/>
      `
    ),
    rookie: {
      stage: 'rookie',
      name: '亞古獸',
      englishName: 'Agumon',
      colorTheme: {
        primary: '#f59e0b',
        secondary: '#fde047',
        accent: '#ea580c',
        eye: '#10b981',
        aura: '#fb923c',
      },
      scale: 1.0,
      moveSpeed: 9.2,
      jumpForce: 13.8,
      baseAttack: 46,
      special: {
        name: '小型火焰',
        damage: 92,
        epCost: 16,
        cooldown: 1.7,
        projectile: {
          style: 'fireball',
          color: '#f97316',
          coreColor: '#fef08a',
          radius: 0.78,
          speed: 19.5,
          scale: 1.0,
          homingStrength: 2.35,
        },
      },
      modelPath: './assets/models/rookie/agumon.glb',
      portraitPath: './assets/portraits/agumon.png',
    },
    mega: {
      stage: 'mega',
      name: '戰鬥暴龍獸',
      englishName: 'WarGreymon',
      colorTheme: {
        primary: '#d97706',
        secondary: '#facc15',
        accent: '#dc2626',
        eye: '#38bdf8',
        aura: '#fb923c',
      },
      scale: 1.24,
      moveSpeed: 10.9,
      jumpForce: 15.0,
      baseAttack: 65,
      special: {
        name: '蓋亞能量炮',
        damage: 148,
        epCost: 0,
        cooldown: 1.45,
        projectile: {
          style: 'fireball',
          color: '#ea580c',
          coreColor: '#fffbeb',
          radius: 1.32,
          speed: 23.0,
          scale: 1.85,
          homingStrength: 2.6,
        },
      },
      modelPath: './assets/models/mega/wargreymon.glb',
      portraitPath: './assets/portraits/wargreymon.png',
    },
  },

  // 2. 加布獸 -> 鋼鐵加魯魯獸
  {
    id: 'gabumon',
    crestName: '友情',
    attribute: '資料種',
    roleTag: '高速連擊',
    maxHp: 960,
    avatarSvg: createAvatarSvg(
      '#0c4a6e',
      '#1e3a8a',
      '#38bdf8',
      `
        <polygon points="22,68 28,28 50,24 72,38 70,68" fill="#e2e8f0"/>
        <path d="M26 32 L46 26 L68 38 L52 46 Z" fill="#0284c7"/>
        <polygon points="44,14 52,28 40,28" fill="#facc15"/>
        <circle cx="52" cy="46" r="4.5" fill="#ef4444"/>
        <rect x="30" y="58" width="34" height="10" rx="3" fill="#fde047"/>
      `
    ),
    rookie: {
      stage: 'rookie',
      name: '加布獸',
      englishName: 'Gabumon',
      colorTheme: {
        primary: '#38bdf8',
        secondary: '#f8fafc',
        accent: '#facc15',
        eye: '#ef4444',
        aura: '#38bdf8',
      },
      scale: 0.98,
      moveSpeed: 10.1,
      jumpForce: 14.2,
      baseAttack: 44,
      special: {
        name: '爆炎火焰彈',
        damage: 94,
        epCost: 16,
        cooldown: 1.6,
        projectile: {
          style: 'frost_flame',
          color: '#38bdf8',
          coreColor: '#e0f2fe',
          radius: 0.76,
          speed: 21.0,
          scale: 1.0,
          homingStrength: 2.45,
        },
      },
      modelPath: './assets/models/rookie/gabumon.glb',
      portraitPath: './assets/portraits/gabumon.png',
    },
    mega: {
      stage: 'mega',
      name: '鋼鐵加魯魯獸',
      englishName: 'MetalGarurumon',
      colorTheme: {
        primary: '#1d4ed8',
        secondary: '#cbd5e1',
        accent: '#38bdf8',
        eye: '#facc15',
        aura: '#7dd3fc',
      },
      scale: 1.22,
      moveSpeed: 12.2,
      jumpForce: 15.4,
      baseAttack: 60,
      special: {
        name: '絕對冷凍氣',
        damage: 142,
        epCost: 0,
        cooldown: 1.3,
        projectile: {
          style: 'frost_flame',
          color: '#0ea5e9',
          coreColor: '#f0f9ff',
          radius: 1.18,
          speed: 26.0,
          scale: 1.65,
          homingStrength: 2.9,
        },
      },
      modelPath: './assets/models/mega/metalgarurumon.glb',
      portraitPath: './assets/portraits/metalgarurumon.png',
    },
  },

  // 3. 比丘獸 -> 鳳凰獸
  {
    id: 'biyomon',
    crestName: '愛心',
    attribute: '疫苗種',
    roleTag: '空戰靈巧',
    maxHp: 910,
    avatarSvg: createAvatarSvg(
      '#831843',
      '#be185d',
      '#f9a8d4',
      `
        <circle cx="46" cy="50" r="22" fill="#f472b6"/>
        <polygon points="42,14 54,28 38,30" fill="#2563eb"/>
        <polygon points="62,46 80,52 62,58" fill="#f59e0b"/>
        <circle cx="52" cy="44" r="4.5" fill="#0284c7"/>
        <path d="M20 58 Q30 42 40 62 Z" fill="#ec4899"/>
      `
    ),
    rookie: {
      stage: 'rookie',
      name: '比丘獸',
      englishName: 'Biyomon',
      colorTheme: {
        primary: '#f472b6',
        secondary: '#fbcfe8',
        accent: '#2563eb',
        eye: '#38bdf8',
        aura: '#f472b6',
      },
      scale: 0.94,
      moveSpeed: 10.3,
      jumpForce: 15.6,
      baseAttack: 40,
      special: {
        name: '魔法火焰',
        damage: 90,
        epCost: 15,
        cooldown: 1.5,
        projectile: {
          style: 'spiral_flame',
          color: '#22c55e',
          coreColor: '#dcfce7',
          radius: 0.78,
          speed: 20.5,
          scale: 1.02,
          homingStrength: 2.65,
        },
      },
      modelPath: './assets/models/rookie/biyomon.glb',
      portraitPath: './assets/portraits/biyomon.png',
    },
    mega: {
      stage: 'mega',
      name: '鳳凰獸',
      englishName: 'Phoenixmon',
      colorTheme: {
        primary: '#f59e0b',
        secondary: '#fef08a',
        accent: '#ef4444',
        eye: '#38bdf8',
        aura: '#fde047',
      },
      scale: 1.28,
      moveSpeed: 12.1,
      jumpForce: 17.2,
      baseAttack: 58,
      special: {
        name: '星光爆破',
        damage: 140,
        epCost: 0,
        cooldown: 1.25,
        projectile: {
          style: 'spiral_flame',
          color: '#facc15',
          coreColor: '#ffffff',
          radius: 1.22,
          speed: 25.5,
          scale: 1.7,
          homingStrength: 3.1,
        },
      },
      modelPath: './assets/models/mega/phoenixmon.glb',
      portraitPath: './assets/portraits/phoenixmon.png',
    },
  },

  // 4. 甲蟲獸 -> 力神比多獸
  {
    id: 'tentomon',
    crestName: '知識',
    attribute: '疫苗種',
    roleTag: '遠程電擊',
    maxHp: 980,
    avatarSvg: createAvatarSvg(
      '#450a0a',
      '#7f1d1d',
      '#4ade80',
      `
        <ellipse cx="48" cy="54" rx="24" ry="20" fill="#dc2626"/>
        <path d="M48 34 V74" stroke="#1e293b" stroke-width="3"/>
        <circle cx="38" cy="48" r="7" fill="#4ade80"/>
        <circle cx="58" cy="48" r="7" fill="#4ade80"/>
        <path d="M36 32 L28 18 M60 32 L68 18" stroke="#f97316" stroke-width="4" stroke-linecap="round"/>
      `
    ),
    rookie: {
      stage: 'rookie',
      name: '甲蟲獸',
      englishName: 'Tentomon',
      colorTheme: {
        primary: '#dc2626',
        secondary: '#94a3b8',
        accent: '#22c55e',
        eye: '#4ade80',
        aura: '#4ade80',
      },
      scale: 0.96,
      moveSpeed: 9.0,
      jumpForce: 14.5,
      baseAttack: 42,
      special: {
        name: '飛翼閃電',
        damage: 102,
        epCost: 17,
        cooldown: 1.75,
        projectile: {
          style: 'lightning',
          color: '#4ade80',
          coreColor: '#fef9c3',
          radius: 0.8,
          speed: 23.0,
          scale: 1.05,
          homingStrength: 2.2,
        },
      },
      modelPath: './assets/models/rookie/tentomon.glb',
      portraitPath: './assets/portraits/tentomon.png',
    },
    mega: {
      stage: 'mega',
      name: '力神比多獸',
      englishName: 'HerculesKabuterimon',
      colorTheme: {
        primary: '#eab308',
        secondary: '#fef08a',
        accent: '#f97316',
        eye: '#22c55e',
        aura: '#facc15',
      },
      scale: 1.32,
      moveSpeed: 10.6,
      jumpForce: 15.5,
      baseAttack: 64,
      special: {
        name: '千兆爆破',
        damage: 156,
        epCost: 0,
        cooldown: 1.5,
        projectile: {
          style: 'lightning',
          color: '#facc15',
          coreColor: '#ffffff',
          radius: 1.28,
          speed: 27.5,
          scale: 1.75,
          homingStrength: 2.4,
        },
      },
      modelPath: './assets/models/mega/herculeskabuterimon.glb',
      portraitPath: './assets/portraits/herculeskabuterimon.png',
    },
  },

  // 5. 巴魯獸 -> 薔薇獸
  {
    id: 'palmon',
    crestName: '純真',
    attribute: '資料種',
    roleTag: '牽制控制',
    maxHp: 940,
    avatarSvg: createAvatarSvg(
      '#052e16',
      '#166534',
      '#86efac',
      `
        <circle cx="48" cy="58" r="19" fill="#22c55e"/>
        <polygon points="48,14 58,34 38,34" fill="#ec4899"/>
        <polygon points="28,24 44,36 30,42" fill="#f472b6"/>
        <polygon points="68,24 52,36 66,42" fill="#f472b6"/>
        <circle cx="48" cy="34" r="6" fill="#facc15"/>
        <circle cx="40" cy="56" r="3.5" fill="#0f172a"/>
        <circle cx="56" cy="56" r="3.5" fill="#0f172a"/>
      `
    ),
    rookie: {
      stage: 'rookie',
      name: '巴魯獸',
      englishName: 'Palmon',
      colorTheme: {
        primary: '#22c55e',
        secondary: '#86efac',
        accent: '#ec4899',
        eye: '#0f172a',
        aura: '#4ade80',
      },
      scale: 0.95,
      moveSpeed: 9.4,
      jumpForce: 13.8,
      baseAttack: 43,
      special: {
        name: '毒蔓藤',
        damage: 94,
        epCost: 15,
        cooldown: 1.55,
        projectile: {
          style: 'vine_orb',
          color: '#22c55e',
          coreColor: '#f472b6',
          radius: 0.8,
          speed: 19.2,
          scale: 1.0,
          homingStrength: 2.75,
        },
      },
      modelPath: './assets/models/rookie/palmon.glb',
      portraitPath: './assets/portraits/palmon.png',
    },
    mega: {
      stage: 'mega',
      name: '薔薇獸',
      englishName: 'Rosemon',
      colorTheme: {
        primary: '#e11d48',
        secondary: '#fef08a',
        accent: '#fb7185',
        eye: '#38bdf8',
        aura: '#f43f5e',
      },
      scale: 1.14,
      moveSpeed: 11.6,
      jumpForce: 15.2,
      baseAttack: 61,
      special: {
        name: '禁斷誘惑',
        damage: 144,
        epCost: 0,
        cooldown: 1.3,
        projectile: {
          style: 'vine_orb',
          color: '#f43f5e',
          coreColor: '#ffe4e6',
          radius: 1.16,
          speed: 24.5,
          scale: 1.62,
          homingStrength: 3.3,
        },
      },
      modelPath: './assets/models/mega/rosemon.glb',
      portraitPath: './assets/portraits/rosemon.png',
    },
  },

  // 6. 哥瑪獸 -> 維京獸
  {
    id: 'gomamon',
    crestName: '誠實',
    attribute: '疫苗種',
    roleTag: '重裝坦攻',
    maxHp: 1080,
    avatarSvg: createAvatarSvg(
      '#0f172a',
      '#155e75',
      '#67e8f9',
      `
        <ellipse cx="48" cy="54" rx="25" ry="20" fill="#f8fafc"/>
        <polygon points="42,20 50,36 36,36" fill="#f97316"/>
        <polygon points="50,18 58,34 46,34" fill="#fb923c"/>
        <circle cx="38" cy="50" r="4" fill="#0284c7"/>
        <circle cx="58" cy="50" r="4" fill="#0284c7"/>
        <ellipse cx="48" cy="60" rx="8" ry="4" fill="#94a3b8"/>
      `
    ),
    rookie: {
      stage: 'rookie',
      name: '哥瑪獸',
      englishName: 'Gomamon',
      colorTheme: {
        primary: '#f1f5f9',
        secondary: '#cbd5e1',
        accent: '#f97316',
        eye: '#0ea5e9',
        aura: '#38bdf8',
      },
      scale: 1.05,
      moveSpeed: 8.6,
      jumpForce: 13.2,
      baseAttack: 50,
      special: {
        name: '魚群大暴走',
        damage: 96,
        epCost: 17,
        cooldown: 1.8,
        projectile: {
          style: 'aqua_wave',
          color: '#06b6d4',
          coreColor: '#ecfeff',
          radius: 0.86,
          speed: 18.8,
          scale: 1.08,
          homingStrength: 2.3,
        },
      },
      modelPath: './assets/models/rookie/gomamon.glb',
      portraitPath: './assets/portraits/gomamon.png',
    },
    mega: {
      stage: 'mega',
      name: '維京獸',
      englishName: 'Vikemon',
      colorTheme: {
        primary: '#64748b',
        secondary: '#f8fafc',
        accent: '#06b6d4',
        eye: '#f97316',
        aura: '#67e8f9',
      },
      scale: 1.34,
      moveSpeed: 10.2,
      jumpForce: 14.4,
      baseAttack: 70,
      special: {
        name: '極寒暴風雪',
        damage: 152,
        epCost: 0,
        cooldown: 1.5,
        projectile: {
          style: 'aqua_wave',
          color: '#22d3ee',
          coreColor: '#ffffff',
          radius: 1.35,
          speed: 22.8,
          scale: 1.8,
          homingStrength: 2.5,
        },
      },
      modelPath: './assets/models/mega/vikemon.glb',
      portraitPath: './assets/portraits/vikemon.png',
    },
  },

  // 7. 巴達獸 -> 熾天使獸
  {
    id: 'patamon',
    crestName: '希望',
    attribute: '資料種',
    roleTag: '機動砲擊',
    maxHp: 930,
    avatarSvg: createAvatarSvg(
      '#7c2d12',
      '#b45309',
      '#fde047',
      `
        <ellipse cx="22" cy="40" rx="12" ry="20" transform="rotate(-24 22 40)" fill="#fb923c"/>
        <ellipse cx="74" cy="40" rx="12" ry="20" transform="rotate(24 74 40)" fill="#fb923c"/>
        <ellipse cx="48" cy="56" rx="21" ry="18" fill="#fdba74"/>
        <ellipse cx="48" cy="63" rx="15" ry="10" fill="#fff7ed"/>
        <circle cx="40" cy="50" r="4.5" fill="#0284c7"/>
        <circle cx="56" cy="50" r="4.5" fill="#0284c7"/>
      `
    ),
    rookie: {
      stage: 'rookie',
      name: '巴達獸',
      englishName: 'Patamon',
      colorTheme: {
        primary: '#fb923c',
        secondary: '#fff7ed',
        accent: '#38bdf8',
        eye: '#0284c7',
        aura: '#fde047',
      },
      scale: 0.9,
      moveSpeed: 9.8,
      jumpForce: 15.8,
      baseAttack: 41,
      special: {
        name: '空氣炮',
        damage: 98,
        epCost: 15,
        cooldown: 1.55,
        projectile: {
          style: 'air_bubble',
          color: '#38bdf8',
          coreColor: '#f0f9ff',
          radius: 0.84,
          speed: 20.8,
          scale: 1.06,
          homingStrength: 2.5,
        },
      },
      modelPath: './assets/models/rookie/patamon.glb',
      portraitPath: './assets/portraits/patamon.png',
    },
    mega: {
      stage: 'mega',
      name: '熾天使獸',
      englishName: 'Seraphimon',
      colorTheme: {
        primary: '#2563eb',
        secondary: '#facc15',
        accent: '#e0f2fe',
        eye: '#38bdf8',
        aura: '#fef08a',
      },
      scale: 1.24,
      moveSpeed: 11.4,
      jumpForce: 16.8,
      baseAttack: 62,
      special: {
        name: '七重天堂',
        damage: 150,
        epCost: 0,
        cooldown: 1.35,
        projectile: {
          style: 'air_bubble',
          color: '#fde047',
          coreColor: '#ffffff',
          radius: 1.26,
          speed: 25.0,
          scale: 1.72,
          homingStrength: 2.95,
        },
      },
      modelPath: './assets/models/mega/seraphimon.glb',
      portraitPath: './assets/portraits/seraphimon.png',
    },
  },

  // 8. 迪路獸 -> 神聖天女獸
  {
    id: 'gatomon',
    crestName: '光明',
    attribute: '疫苗種',
    roleTag: '高速反擊',
    maxHp: 950,
    avatarSvg: createAvatarSvg(
      '#1e293b',
      '#334155',
      '#fde047',
      `
        <polygon points="26,22 38,40 24,46" fill="#f8fafc"/>
        <polygon points="70,22 58,40 72,46" fill="#f8fafc"/>
        <circle cx="48" cy="52" r="20" fill="#f8fafc"/>
        <circle cx="40" cy="50" r="4.5" fill="#0ea5e9"/>
        <circle cx="56" cy="50" r="4.5" fill="#0ea5e9"/>
        <circle cx="72" cy="70" r="9" fill="#facc15" stroke="#f43f5e" stroke-width="2.5"/>
      `
    ),
    rookie: {
      stage: 'rookie',
      name: '迪路獸',
      englishName: 'Gatomon',
      colorTheme: {
        primary: '#f8fafc',
        secondary: '#fde047',
        accent: '#f43f5e',
        eye: '#0ea5e9',
        aura: '#fef08a',
      },
      scale: 0.92,
      moveSpeed: 10.6,
      jumpForce: 14.8,
      baseAttack: 47,
      special: {
        name: '貓眼衝擊波',
        damage: 96,
        epCost: 16,
        cooldown: 1.6,
        projectile: {
          style: 'light_beam',
          color: '#fde047',
          coreColor: '#ffffff',
          radius: 0.78,
          speed: 22.0,
          scale: 1.02,
          homingStrength: 2.6,
        },
      },
      modelPath: './assets/models/rookie/gatomon.glb',
      portraitPath: './assets/portraits/gatomon.png',
    },
    mega: {
      stage: 'mega',
      name: '神聖天女獸',
      englishName: 'Ophanimon',
      colorTheme: {
        primary: '#14b8a6',
        secondary: '#facc15',
        accent: '#f8fafc',
        eye: '#fde047',
        aura: '#5eead4',
      },
      scale: 1.18,
      moveSpeed: 12.0,
      jumpForce: 16.0,
      baseAttack: 64,
      special: {
        name: '伊甸園標槍',
        damage: 148,
        epCost: 0,
        cooldown: 1.32,
        projectile: {
          style: 'light_beam',
          color: '#2dd4bf',
          coreColor: '#fef9c3',
          radius: 1.2,
          speed: 27.0,
          scale: 1.68,
          homingStrength: 2.85,
        },
      },
      modelPath: './assets/models/mega/ophanimon.glb',
      portraitPath: './assets/portraits/ophanimon.png',
    },
  },
];

export const DIGIMON_MAP: Record<DigimonId, DigimonSpec> = DIGIMON_ROSTER.reduce(
  (acc, spec) => {
    acc[spec.id] = spec;
    return acc;
  },
  {} as Record<DigimonId, DigimonSpec>
);

export function getDigimonSpec(id: DigimonId): DigimonSpec {
  return DIGIMON_MAP[id];
}

export function getDigimonForm(spec: DigimonSpec, stage: DigimonStage): DigimonFormConfig {
  return stage === 'mega' ? spec.mega : spec.rookie;
}

export function getActiveDigimonForm(spec: DigimonSpec, isMega: boolean): DigimonFormConfig {
  return isMega ? spec.mega : spec.rookie;
}
