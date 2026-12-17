# 數碼暴龍 3D 格鬥競技場（Digimon 3D Fighter）

以 **Vite + TypeScript + Three.js** 打造的初代 8 隻數碼暴龍 3D 格鬥遊戲原型，支援 **1P vs AI** 單機對戰並預留 **1P vs 2P** 本地雙人架構。

## 功能特色

1. **選角畫面（Character Select）**：
   - 收錄初代 8 隻數碼暴龍（港譯）及其對應究極體：
     - 亞古獸 ➔ 戰鬥暴龍獸（蓋亞能量炮）
     - 加布獸 ➔ 鋼鐵加魯魯獸（絕對冷凍氣）
     - 比丘獸 ➔ 鳳凰獸（星光爆破）
     - 甲蟲獸 ➔ 力神比多獸（千兆爆破）
     - 巴魯獸 ➔ 薔薇獸（禁斷誘惑）
     - 哥瑪獸 ➔ 維京獸（極寒暴風雪）
     - 巴達獸 ➔ 熾天使獸（七重天堂）
     - 迪路獸 ➔ 神聖天女獸（伊甸園標槍）
   - 支援即時 3D 競技場選角預覽與 `1P vs AI` / `1P vs 2P` 模式切換。
2. **3D 數碼世界擂台與動態鏡頭**：
   - 圓形數碼世界競技場，具清晰能量防護牆與邊界回彈限制。
   - 仿《火影忍者 終極風暴》／《龍珠 Z》動態 3D 鏡頭，會自動跟隨雙方位置調整距離，並支援受擊震動與究極進化特寫。
3. **戰鬥系統與 HUD**：
   - 3D 鏡頭相對移動、跳躍／衝刺閃避無敵幀、三連擊近戰、微追蹤遠程必殺技、防禦護盾、EP 滿 100% 究極進化變身。
   - 戰鬥 HUD 顯示雙方頭像、名稱（隨究極進化更新）、HP 血條、EP 0–100 能量條、連擊數與 99 秒倒數計時。

## 鍵盤操作

### 1P 操作
- `W / A / S / D`：3D 空間移動
- `Space`：跳躍（雙擊或 `左 Shift`／`L + Space`：衝刺閃避）
- `J`：輕攻擊（三連擊）
- `K`：遠程必殺技
- `L`：按住防禦（減傷）
- `E`：EP 達 100% 時發動**究極進化**

### 2P 操作（預留本地雙人模式）
- `方向鍵`：移動
- `右 Shift` / `Numpad 0`：跳躍／雙擊衝刺
- `U / I / O / P`（或 `Numpad 1 / 2 / 3 / 4`）：輕攻／必殺／防禦／究極進化

## 專案結構

```text
public/
└── assets/
    ├── models/
    │   ├── rookie/       # 成長期 .glb 模型（如 agumon.glb）
    │   └── mega/         # 究極體 .glb 模型（如 wargreymon.glb）
    ├── portraits/        # 角色頭像圖檔（如 agumon.png / wargreymon.png）
    ├── audio/
    │   ├── bgm/          # 背景音樂
    │   └── sfx/          # 戰鬥音效
    └── textures/         # 場地與特效貼圖
src/
├── controllers/          # 輸入抽象層（1P/2P KeyboardController、AIController）
├── data/
│   └── digimonRoster.ts  # 初代 8 隻數碼暴龍成長期 + 究極體資料（統一對應 ./assets/ 路徑）
├── engine/
│   ├── ArenaBuilder.ts        # 3D 數碼世界圓形競技場與邊界
│   ├── AssetLoader.ts         # GLB 模型與頭像載入器（未放檔前自動無報錯 Fallback）
│   ├── BattleEngine.ts        # 戰鬥主迴圈、碰撞判定與 99 秒計時
│   ├── DigimonModelFactory.ts # 3D 幾何體佔位模型 + 外部 .glb 自動替換
│   ├── DynamicCamera.ts       # 動態 3D 格鬥鏡頭
│   ├── FighterEntity.ts       # 角色物理、連擊、防禦與究極進化狀態機
│   ├── ProjectileSystem.ts    # 遠程必殺技投射物系統
│   └── VfxSystem.ts           # 擊中火花、防禦波紋與進化光柱特效
├── styles/main.css
├── types/game.ts
├── ui/
│   ├── BattleHudUI.ts
│   └── CharacterSelectUI.ts
└── main.ts
```

> **資源自動 Fallback**：在尚未放入 `.glb` 模型或頭像圖檔前，系統會自動使用內建 3D 幾何體與 SVG 頭像渲染，不會出現 404 或執行錯誤；放入對應檔名後即可自動載入顯示。

## 本機執行

```bash
npm install
npm run dev
```

建置生產版本：

```bash
npm run build
```
