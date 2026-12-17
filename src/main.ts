import './styles/main.css';
import { BattleEngine } from './engine/BattleEngine';
import { BattleHudUI } from './ui/BattleHudUI';
import { CharacterSelectUI } from './ui/CharacterSelectUI';
import type { MatchConfig } from './types/game';

const stageContainer = document.getElementById('canvas-stage');
const uiLayer = document.getElementById('ui-layer');

if (!stageContainer || !uiLayer) {
  throw new Error('Missing #canvas-stage or #ui-layer root containers.');
}

let inBattle = false;

const battleHud = new BattleHudUI(uiLayer, {
  onRematch: () => {
    engine.rematch();
  },
  onReturnToSelect: () => {
    showCharacterSelect();
  },
});

const engine = new BattleEngine(stageContainer, (snapshot) => {
  if (inBattle) {
    battleHud.update(snapshot);
  }
});

const charSelect = new CharacterSelectUI(uiLayer, {
  onSelectionChange: (p1Id, p2Id) => {
    if (!inBattle) {
      engine.setPreviewFighters(p1Id, p2Id);
    }
  },
  onStartMatch: (config: MatchConfig) => {
    startBattle(config);
  },
});

function showCharacterSelect(): void {
  inBattle = false;
  battleHud.unmount();
  engine.returnToSelectPreview();
  charSelect.mount();
}

function startBattle(config: MatchConfig): void {
  inBattle = true;
  charSelect.unmount();
  battleHud.mount(config.mode === '1p_vs_2p');
  engine.startMatch(config);
}

// Launch directly into Character Select over the live 3D Digital World arena
showCharacterSelect();
