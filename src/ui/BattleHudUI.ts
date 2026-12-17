import { resolvePortraitUrl } from '../engine/AssetLoader';
import type { BattleHudSnapshot, FighterHudState, FighterSlot } from '../types/game';

export interface BattleHudCallbacks {
  onRematch: () => void;
  onReturnToSelect: () => void;
}

interface FighterHudEls {
  avatarWrap: HTMLElement;
  avatarImg: HTMLImageElement;
  slotTag: HTMLElement;
  nameText: HTMLElement;
  hpText: HTMLElement;
  hpFill: HTMLElement;
  hpTrail: HTMLElement;
  epFill: HTMLElement;
  epLabel: HTMLElement;
  subStatus: HTMLElement;
  comboEl: HTMLElement;
}

export class BattleHudUI {
  private readonly host: HTMLElement;
  private readonly callbacks: BattleHudCallbacks;

  private p1Els: FighterHudEls | null = null;
  private p2Els: FighterHudEls | null = null;
  private timerEl: HTMLElement | null = null;
  private introEl: HTMLElement | null = null;
  private bannerEl: HTMLElement | null = null;
  private resultOverlayEl: HTMLElement | null = null;
  private controlsEl: HTMLElement | null = null;

  private lastBannerId = -1;
  private resultShown = false;

  constructor(host: HTMLElement, callbacks: BattleHudCallbacks) {
    this.host = host;
    this.callbacks = callbacks;
  }

  public mount(is2PMode: boolean): void {
    this.resultShown = false;
    this.lastBannerId = -1;

    this.host.innerHTML = `
      <div class="battle-hud">
        <header class="hud-top">
          ${this.renderFighterHudMarkup('p1', '1P')}

          <div class="hud-timer-box">
            <div class="timer-plate" aria-label="剩餘時間">
              <div id="hud-timer" class="timer-num">99</div>
            </div>
            <button type="button" id="btn-back-select" class="hud-menu-btn interactive">
              返回選角
            </button>
          </div>

          ${this.renderFighterHudMarkup('p2', is2PMode ? '2P' : 'AI')}
        </header>

        <div class="hud-middle">
          <div id="combo-p1" class="combo-counter p1"></div>
          <div id="combo-p2" class="combo-counter p2"></div>
          <div id="hud-intro" class="intro-callout"></div>
          <div id="hud-evo-banner" class="evo-banner" style="display: none;"></div>
        </div>

        <footer id="hud-controls" class="controls-bar">
          <span class="key-item"><kbd class="key-cap">W A S D</kbd> 3D 移動</span>
          <span class="key-item"><kbd class="key-cap">Space</kbd> 跳躍 / 雙擊衝刺閃避</span>
          <span class="key-item"><kbd class="key-cap">J</kbd> 輕攻擊三連擊</span>
          <span class="key-item"><kbd class="key-cap">K</kbd> 遠程必殺技</span>
          <span class="key-item"><kbd class="key-cap">L</kbd> 防禦減傷</span>
          <span class="key-item"><kbd class="key-cap">E</kbd> 究極進化 (EP 100%)</span>
          ${
            is2PMode
              ? '<span class="key-item"><kbd class="key-cap">2P</kbd> 方向鍵 + 右Shift + U/I/O/P</span>'
              : ''
          }
        </footer>
      </div>
      <div id="hud-result-root"></div>
    `;

    this.p1Els = this.queryFighterEls('p1');
    this.p2Els = this.queryFighterEls('p2');
    this.timerEl = this.host.querySelector('#hud-timer');
    this.introEl = this.host.querySelector('#hud-intro');
    this.bannerEl = this.host.querySelector('#hud-evo-banner');
    this.resultOverlayEl = this.host.querySelector('#hud-result-root');
    this.controlsEl = this.host.querySelector('#hud-controls');

    this.host.querySelector('#btn-back-select')?.addEventListener('click', () => {
      this.callbacks.onReturnToSelect();
    });
  }

  public unmount(): void {
    this.host.innerHTML = '';
    this.p1Els = null;
    this.p2Els = null;
    this.timerEl = null;
    this.introEl = null;
    this.bannerEl = null;
    this.resultOverlayEl = null;
    this.controlsEl = null;
  }

  private renderFighterHudMarkup(slot: FighterSlot, defaultTag: string): string {
    return `
      <section class="fighter-hud ${slot}" aria-label="${defaultTag} 狀態欄">
        <div id="hud-avatar-wrap-${slot}" class="hud-avatar-wrap">
          <img id="hud-avatar-${slot}" alt="${defaultTag}" />
          <span id="hud-slot-tag-${slot}" class="hud-slot-tag">${defaultTag}</span>
        </div>
        <div class="hud-bars">
          <div class="hud-name-row">
            <div id="hud-name-${slot}" class="hud-name"></div>
            <div id="hud-hp-text-${slot}" class="hud-hp-text"></div>
          </div>
          <div class="hp-bar-outer">
            <div id="hud-hp-trail-${slot}" class="hp-bar-trail"></div>
            <div id="hud-hp-fill-${slot}" class="hp-bar-fill"></div>
          </div>
          <div class="ep-row">
            <div class="ep-bar-outer">
              <div id="hud-ep-fill-${slot}" class="ep-bar-fill"></div>
            </div>
            <span id="hud-ep-label-${slot}" class="ep-label">EP 0/100</span>
          </div>
          <div id="hud-sub-${slot}" class="hud-sub-status"></div>
        </div>
      </section>
    `;
  }

  private queryFighterEls(slot: FighterSlot): FighterHudEls {
    return {
      avatarWrap: this.host.querySelector(`#hud-avatar-wrap-${slot}`) as HTMLElement,
      avatarImg: this.host.querySelector(`#hud-avatar-${slot}`) as HTMLImageElement,
      slotTag: this.host.querySelector(`#hud-slot-tag-${slot}`) as HTMLElement,
      nameText: this.host.querySelector(`#hud-name-${slot}`) as HTMLElement,
      hpText: this.host.querySelector(`#hud-hp-text-${slot}`) as HTMLElement,
      hpFill: this.host.querySelector(`#hud-hp-fill-${slot}`) as HTMLElement,
      hpTrail: this.host.querySelector(`#hud-hp-trail-${slot}`) as HTMLElement,
      epFill: this.host.querySelector(`#hud-ep-fill-${slot}`) as HTMLElement,
      epLabel: this.host.querySelector(`#hud-ep-label-${slot}`) as HTMLElement,
      subStatus: this.host.querySelector(`#hud-sub-${slot}`) as HTMLElement,
      comboEl: this.host.querySelector(`#combo-${slot}`) as HTMLElement,
    };
  }

  public update(snapshot: BattleHudSnapshot): void {
    if (!this.p1Els || !this.p2Els || !this.timerEl) return;

    this.updateFighter(this.p1Els, snapshot.p1);
    this.updateFighter(this.p2Els, snapshot.p2);

    this.timerEl.textContent = String(snapshot.timerSeconds).padStart(2, '0');
    this.timerEl.classList.toggle('urgent', snapshot.timerSeconds <= 15);

    if (this.introEl) {
      this.introEl.textContent = snapshot.introText;
    }

    if (this.bannerEl) {
      if (snapshot.banner) {
        if (snapshot.banner.id !== this.lastBannerId) {
          this.lastBannerId = snapshot.banner.id;
          this.bannerEl.innerHTML = `
            <h3>${snapshot.banner.title}</h3>
            <p>${snapshot.banner.subtitle}</p>
          `;
        }
        this.bannerEl.style.display = 'block';
      } else {
        this.bannerEl.style.display = 'none';
      }
    }

    if (snapshot.result && !this.resultShown && this.resultOverlayEl) {
      this.resultShown = true;
      if (this.controlsEl) this.controlsEl.style.opacity = '0.3';
      const title = snapshot.result.reason === 'ko' ? 'K.O.!' : 'TIME UP!';
      const winnerLabel =
        snapshot.result.winnerSlot === 'draw'
          ? '雙方平手！'
          : `${snapshot.result.winnerSlot === 'p1' ? '1P' : snapshot.p2.isAI ? 'AI' : '2P'} ${snapshot.result.winnerName} 獲勝！`;

      this.resultOverlayEl.innerHTML = `
        <div class="result-modal-backdrop interactive">
          <div class="result-modal">
            <div class="result-kicker">${title}</div>
            <div class="result-winner">${winnerLabel}</div>
            <p class="result-sub">
              ${
                snapshot.result.winnerSlot === 'draw'
                  ? '勢均力敵的精彩數碼對決！'
                  : `終結對手：${snapshot.result.loserName}`
              }
            </p>
            <div class="result-actions">
              <button type="button" id="btn-rematch" class="btn-primary">再戰一場</button>
              <button type="button" id="btn-result-select" class="btn-secondary">返回選角</button>
            </div>
          </div>
        </div>
      `;

      this.resultOverlayEl.querySelector('#btn-rematch')?.addEventListener('click', () => {
        this.resultShown = false;
        if (this.resultOverlayEl) this.resultOverlayEl.innerHTML = '';
        if (this.controlsEl) this.controlsEl.style.opacity = '1';
        this.callbacks.onRematch();
      });

      this.resultOverlayEl.querySelector('#btn-result-select')?.addEventListener('click', () => {
        this.callbacks.onReturnToSelect();
      });
    }
  }

  private updateFighter(els: FighterHudEls, state: FighterHudState): void {
    const resolvedPortrait = resolvePortraitUrl(state.portraitPath, state.avatarSvg);
    if (els.avatarImg.dataset.desiredSrc !== resolvedPortrait) {
      els.avatarImg.dataset.desiredSrc = resolvedPortrait;
      els.avatarImg.onerror = () => {
        if (els.avatarImg.src !== state.avatarSvg) {
          els.avatarImg.src = state.avatarSvg;
        }
      };
      els.avatarImg.src = resolvedPortrait;
      els.avatarImg.alt = state.displayName;
    }

    els.avatarWrap.classList.toggle('mega', state.isMega);
    els.slotTag.textContent = state.slot === 'p1' ? '1P' : state.isAI ? 'AI' : '2P';

    els.nameText.innerHTML = state.isMega
      ? `${state.displayName} <span class="mega-tag">究極體</span>`
      : state.displayName;

    els.hpText.textContent = `${state.hp} / ${state.maxHp}`;

    const hpPct = Math.max(0, Math.min(100, (state.hp / state.maxHp) * 100));
    els.hpFill.style.width = `${hpPct}%`;
    els.hpTrail.style.width = `${hpPct}%`;
    els.hpFill.classList.toggle('mid', hpPct <= 50 && hpPct > 25);
    els.hpFill.classList.toggle('low', hpPct <= 25);

    const epPct = Math.max(0, Math.min(100, (state.ep / state.maxEp) * 100));
    els.epFill.style.width = `${epPct}%`;
    els.epFill.classList.toggle('full', !state.isMega && state.ep >= 100);
    els.epFill.classList.toggle('mega', state.isMega);
    els.epLabel.textContent = `EP ${state.ep}/100`;

    const specialCooling = state.specialCooldownRatio > 0.02;
    const specialKey = state.slot === 'p1' ? 'K' : state.isAI ? '技' : 'I';
    const evolveKey = state.slot === 'p1' ? 'E' : state.isAI ? 'E' : 'P';

    const badges: string[] = [
      `<span class="special-chip ${specialCooling ? 'cooling' : ''}">[${specialKey}] ${state.specialName}</span>`,
    ];

    if (!state.isMega && state.ep >= 100) {
      badges.push(`<span class="mega-ready-chip">[${evolveKey}] 究極進化 READY!</span>`);
    } else if (state.isMega) {
      badges.push(`<span class="mega-ready-chip">究極進化中</span>`);
    } else if (state.isGuarding) {
      badges.push(`<span class="special-chip">防禦中</span>`);
    }

    els.subStatus.innerHTML = badges.join('');

    if (state.comboCount >= 2) {
      els.comboEl.textContent = `${state.comboCount} HITS!`;
      els.comboEl.classList.add('visible');
    } else {
      els.comboEl.classList.remove('visible');
    }
  }
}
