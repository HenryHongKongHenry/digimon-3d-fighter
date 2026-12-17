import { DIGIMON_ROSTER, getDigimonSpec } from '../data/digimonRoster';
import { resolvePortraitUrl } from '../engine/AssetLoader';
import type { DigimonId, DigimonSpec, FighterSlot, GameMode, MatchConfig } from '../types/game';

export interface CharacterSelectCallbacks {
  onSelectionChange: (p1Id: DigimonId, p2Id: DigimonId) => void;
  onStartMatch: (config: MatchConfig) => void;
}

export class CharacterSelectUI {
  private readonly host: HTMLElement;
  private readonly callbacks: CharacterSelectCallbacks;

  private mode: GameMode = '1p_vs_ai';
  private p1Id: DigimonId = 'agumon';
  private p2Id: DigimonId = 'gabumon';
  private activePickSlot: FighterSlot = 'p1';

  constructor(host: HTMLElement, callbacks: CharacterSelectCallbacks) {
    this.host = host;
    this.callbacks = callbacks;
  }

  public mount(): void {
    this.render();
    this.callbacks.onSelectionChange(this.p1Id, this.p2Id);
  }

  public unmount(): void {
    this.host.innerHTML = '';
  }

  private renderStatPercent(value: number, min: number, max: number): number {
    return Math.round(Math.max(15, Math.min(100, ((value - min) / (max - min)) * 100)));
  }

  private renderSlotCard(slot: FighterSlot, spec: DigimonSpec): string {
    const isP1 = slot === 'p1';
    const isPicking = this.activePickSlot === slot;
    const slotTitle = isP1 ? '1P 玩家' : this.mode === '1p_vs_2p' ? '2P 玩家' : 'AI 對手';
    const portraitSrc = resolvePortraitUrl(spec.rookie.portraitPath, spec.avatarSvg);
    const hpPct = this.renderStatPercent(spec.maxHp, 850, 1120);
    const spdPct = this.renderStatPercent(spec.rookie.moveSpeed, 8.0, 11.0);
    const atkPct = this.renderStatPercent(
      spec.rookie.baseAttack + spec.rookie.special.damage * 0.45,
      75,
      100
    );

    return `
      <section
        class="fighter-slot-card interactive ${isPicking ? 'picking' : ''}"
        id="slot-card-${slot}"
        data-slot="${slot}"
        role="button"
        tabindex="0"
        aria-label="切換選擇 ${slotTitle}"
      >
        <div class="slot-header">
          <span class="slot-badge ${slot}">${slotTitle}</span>
          <span class="slot-pick-hint">${isPicking ? '▼ 正在選擇此欄位' : '點擊切換重選'}</span>
        </div>
        <div class="slot-main">
          <img
            class="slot-avatar"
            src="${portraitSrc}"
            data-fallback-src="${spec.avatarSvg}"
            alt="${spec.rookie.name}"
          />
          <div class="slot-meta">
            <h2>${spec.rookie.name}</h2>
            <div class="slot-tags">${spec.crestName}紋章 · ${spec.attribute} · ${spec.roleTag}</div>
          </div>
        </div>
        <div class="slot-skills">
          <div class="skill-item">
            <span>成長期必殺 [K]</span>
            <strong>${spec.rookie.special.name}</strong>
          </div>
          <div class="skill-item">
            <span>究極體 [E]・${spec.mega.name}</span>
            <strong>${spec.mega.special.name}</strong>
          </div>
        </div>
        <div class="stat-bars">
          <div class="stat-row">
            <span>體力</span>
            <div class="stat-track"><div class="stat-fill ${slot}" style="width: ${hpPct}%"></div></div>
            <span>${spec.maxHp}</span>
          </div>
          <div class="stat-row">
            <span>速度</span>
            <div class="stat-track"><div class="stat-fill ${slot}" style="width: ${spdPct}%"></div></div>
            <span>${Math.round(spec.rookie.moveSpeed * 10)}</span>
          </div>
          <div class="stat-row">
            <span>火力</span>
            <div class="stat-track"><div class="stat-fill ${slot}" style="width: ${atkPct}%"></div></div>
            <span>${spec.mega.special.damage}</span>
          </div>
        </div>
      </section>
    `;
  }

  private render(): void {
    const p1Spec = getDigimonSpec(this.p1Id);
    const p2Spec = getDigimonSpec(this.p2Id);
    const oppLabel = this.mode === '1p_vs_2p' ? '2P 對手' : 'AI 對手';

    const rosterCards = DIGIMON_ROSTER.map((spec) => {
      const isP1 = spec.id === this.p1Id;
      const isP2 = spec.id === this.p2Id;
      const portraitSrc = resolvePortraitUrl(spec.rookie.portraitPath, spec.avatarSvg);
      const cls =
        isP1 && isP2
          ? 'selected-p1 selected-p2 selected-both'
          : isP1
            ? 'selected-p1'
            : isP2
              ? 'selected-p2'
              : '';
      const markers = `
        <div class="roster-markers">
          ${isP1 ? '<span class="marker-chip p1">1P</span>' : ''}
          ${isP2 ? `<span class="marker-chip p2">${this.mode === '1p_vs_2p' ? '2P' : 'AI'}</span>` : ''}
        </div>
      `;

      return `
        <button
          type="button"
          class="roster-card interactive ${cls}"
          id="roster-${spec.id}"
          data-digimon-id="${spec.id}"
        >
          ${markers}
          <img
            src="${portraitSrc}"
            data-fallback-src="${spec.avatarSvg}"
            alt="${spec.rookie.name}"
          />
          <span class="digi-name">${spec.rookie.name}</span>
          <span class="digi-crest">${spec.mega.name}</span>
        </button>
      `;
    }).join('');

    this.host.innerHTML = `
      <div class="select-screen">
        <header class="select-header">
          <div class="brand-block">
            <h1>數碼暴龍 3D 格鬥競技場</h1>
            <p class="brand-sub">初代八大拍檔集結 · 動態 3D 擂台對決</p>
          </div>
          <div class="mode-switch interactive" role="group" aria-label="對戰模式">
            <button
              type="button"
              id="mode-1p-ai"
              class="mode-btn ${this.mode === '1p_vs_ai' ? 'active' : ''}"
            >
              1P vs AI 單機對戰
            </button>
            <button
              type="button"
              id="mode-1p-2p"
              class="mode-btn ${this.mode === '1p_vs_2p' ? 'active' : ''}"
            >
              1P vs 2P 本地雙人（預留架構）
            </button>
          </div>
        </header>

        <div class="matchup-row">
          ${this.renderSlotCard('p1', p1Spec)}
          ${this.renderSlotCard('p2', p2Spec)}
        </div>

        <footer class="select-footer">
          <div class="roster-guide">
            <span>
              目前選擇：<strong>${this.activePickSlot === 'p1' ? '1P 角色' : oppLabel}</strong>（點擊下方數碼暴龍頭像即可指派）
            </span>
            <span>${
              this.mode === '1p_vs_2p'
                ? '2P 操作：方向鍵移動 · 右Shift跳/衝 · U/I/O/P 攻/技/防/進化'
                : '1P 操作：WASD移動 · Space跳/雙擊衝刺 · J輕攻 · K必殺 · L防禦 · E究極進化'
            }</span>
          </div>

          <div class="roster-grid" aria-label="初代 8 隻數碼暴龍選角清單">
            ${rosterCards}
          </div>

          <div class="action-bar interactive">
            <button type="button" id="btn-random-match" class="btn-secondary">隨機配對</button>
            <button type="button" id="btn-start-battle" class="btn-primary">進入 3D 競技場</button>
          </div>
        </footer>
      </div>
    `;

    this.bindEvents();
  }

  private bindEvents(): void {
    this.host.querySelectorAll<HTMLImageElement>('img[data-fallback-src]').forEach((img) => {
      img.addEventListener('error', () => {
        const fallback = img.dataset.fallbackSrc;
        if (fallback && img.src !== fallback) {
          img.src = fallback;
        }
      });
    });

    this.host.querySelector('#mode-1p-ai')?.addEventListener('click', () => {
      this.mode = '1p_vs_ai';
      this.render();
    });

    this.host.querySelector('#mode-1p-2p')?.addEventListener('click', () => {
      this.mode = '1p_vs_2p';
      this.render();
    });

    this.host.querySelector('#slot-card-p1')?.addEventListener('click', () => {
      this.activePickSlot = 'p1';
      this.render();
    });

    this.host.querySelector('#slot-card-p2')?.addEventListener('click', () => {
      this.activePickSlot = 'p2';
      this.render();
    });

    this.host.querySelectorAll<HTMLButtonElement>('.roster-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.digimonId as DigimonId | undefined;
        if (!id) return;

        if (this.activePickSlot === 'p1') {
          this.p1Id = id;
          this.activePickSlot = 'p2';
        } else {
          this.p2Id = id;
        }

        this.callbacks.onSelectionChange(this.p1Id, this.p2Id);
        this.render();
      });
    });

    this.host.querySelector('#btn-random-match')?.addEventListener('click', () => {
      const ids = DIGIMON_ROSTER.map((d) => d.id);
      const p1Idx = Math.floor(Math.random() * ids.length);
      let p2Idx = Math.floor(Math.random() * ids.length);
      if (p2Idx === p1Idx) p2Idx = (p2Idx + 1) % ids.length;
      this.p1Id = ids[p1Idx];
      this.p2Id = ids[p2Idx];
      this.callbacks.onSelectionChange(this.p1Id, this.p2Id);
      this.render();
    });

    this.host.querySelector('#btn-start-battle')?.addEventListener('click', () => {
      this.callbacks.onStartMatch({
        mode: this.mode,
        p1Id: this.p1Id,
        p2Id: this.p2Id,
      });
    });
  }
}
