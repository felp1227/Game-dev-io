import React, { useEffect, useRef, useState } from 'react';

interface FlavorDef {
  id: string;
  name: string;
  bestFmt: string;
  reqUpgrade?: string;
}

interface FormatDef {
  id: string;
  name: string;
  mult: number;
  reqUpgrade?: string;
}

interface UpgradeDef {
  id: string;
  name: string;
  icon: string;
  stars: string;
  eff: string;
  base: number;
  rate: number;
  max: number;
  kind: 'shop' | 'res';
  gx?: number;
  gy?: number;
  color?: string;
  accent?: string;
}

interface ReportData {
  name: string;
  desc: string;
  notes: number[];
  avg: number;
  rev: number;
  fansGain: number;
  ideasGain: number;
  note: string;
}

interface DevState {
  active: boolean;
  prog: number;
  stage: number;
  name: string;
  flavor: string;
  format: string;
  sliders: number[];
}

interface GameState {
  money: number;
  gems: number;
  ideas: number;
  ideaCap: number;
  fans: number;
  upgradesBought: number;
  taskTarget: number;
  taskReward: number;
  levels: Record<string, number>;
  lastCombo: string;
  lastReport: ReportData | null;
  speed: number;
  dev: DevState;
}

interface TapPop {
  id: number;
  x: number;
  y: number;
  born: number;
}

const FLAVORS: FlavorDef[] = [
  { id: 'morango', name: 'Morango Cremoso', bestFmt: 'creme' },
  { id: 'cafe', name: 'Café Gelado', bestFmt: 'drink' },
  { id: 'cacau', name: 'Chocolate Belga', bestFmt: 'combo', reqUpgrade: 'r_cacau' },
  { id: 'limao', name: 'Limão Siciliano', bestFmt: 'drink', reqUpgrade: 'r_limao' },
  { id: 'matcha', name: 'Matchá Especial', bestFmt: 'creme', reqUpgrade: 'r_matcha' }
];

const FORMATS: FormatDef[] = [
  { id: 'drink', name: 'Copo / Drink', mult: 1.0 },
  { id: 'creme', name: 'Bowl Cremoso', mult: 1.35 },
  { id: 'combo', name: 'Box Especial', mult: 1.85, reqUpgrade: 'r_combo' }
];

const GREAT_COMBOS = new Set([
  'morango|creme',
  'cafe|drink',
  'cacau|combo',
  'limao|drink',
  'matcha|creme'
]);

const STAGE_TITLES = [
  'Etapa 1/3: Receita & Base',
  'Etapa 2/3: Preparo & Ponto',
  'Etapa 3/3: Visual & Embalagem'
];

const SLIDER_LABELS = [
  'Sabor', 'Execução', 'Fórmula',
  'Textura', 'Ponto/Calda', 'Criatividade',
  'Visual', 'Embalagem', 'Aroma'
];

const CRITICS = ['Paladar Urbano', 'Doce & Café', 'Crítica Express', 'Clube Gourmet'];

const UPGRADES: UpgradeDef[] = [
  { id: 'desk', name: 'Bancada & Terminal', icon: '💻', stars: '★☆☆', eff: 'Velocidade +18%', base: 140, rate: 1.4, max: 3, kind: 'shop', gx: 1.6, gy: 1.5, color: '#94a3b8', accent: '#38bdf8' },
  { id: 'shelf', name: 'Estante de Insumos', icon: '🗄️', stars: '★★☆', eff: 'Limite Ideias +15', base: 360, rate: 1.45, max: 3, kind: 'shop', gx: 3.1, gy: 1.0, color: '#a16207', accent: '#fde047' },
  { id: 'coffee', name: 'Máquina Profissional', icon: '☕', stars: '★★☆', eff: 'Nota +0.45 & Precisão', base: 780, rate: 1.5, max: 3, kind: 'shop', gx: 3.3, gy: 2.6, color: '#3b82f6', accent: '#bfdbfe' },
  { id: 'poster', name: 'Vitrine & Balcão', icon: '✨', stars: '★★★', eff: 'Renda Contínua +$3/s', base: 1450, rate: 1.55, max: 3, kind: 'shop', gx: 1.1, gy: 2.9, color: '#f59e0b', accent: '#fef08a' },
  { id: 'r_cacau', name: 'Pesquisa: Chocolate Belga', icon: '🍫', stars: '★★★', eff: 'Novo Sabor', base: 20, rate: 1, max: 1, kind: 'res' },
  { id: 'r_limao', name: 'Pesquisa: Limão Siciliano', icon: '🍋', stars: '★★☆', eff: 'Novo Sabor', base: 35, rate: 1, max: 1, kind: 'res' },
  { id: 'r_matcha', name: 'Pesquisa: Matchá Especial', icon: '🍵', stars: '★★★', eff: 'Novo Sabor', base: 55, rate: 1, max: 1, kind: 'res' },
  { id: 'r_combo', name: 'Pesquisa: Box Especial', icon: '🎁', stars: '★★★', eff: 'Novo Formato (1.85x)', base: 70, rate: 1, max: 1, kind: 'res' }
];

const SAVE_KEY = 'studio_tycoon_v1_1_save';
let memoryFallbackSave = '';

function createInitialState(): GameState {
  const levels: Record<string, number> = {};
  UPGRADES.forEach((u) => {
    levels[u.id] = 0;
  });
  levels.desk = 1;

  return {
    money: 120,
    gems: 0,
    ideas: 10,
    ideaCap: 30,
    fans: 5,
    upgradesBought: 0,
    taskTarget: 2,
    taskReward: 180,
    levels,
    lastCombo: '',
    lastReport: null,
    speed: 1,
    dev: {
      active: false,
      prog: 0,
      stage: 0,
      name: '',
      flavor: 'morango',
      format: 'creme',
      sliders: [55, 55, 55, 55, 55, 55, 55, 55, 55]
    }
  };
}

function loadInitialState(): GameState {
  const base = createInitialState();
  let raw = memoryFallbackSave;
  try {
    raw = window.localStorage.getItem(SAVE_KEY) || raw;
  } catch {
    // Fallback em memória
  }
  if (!raw) return base;
  try {
    const parsed = JSON.parse(raw) as Partial<GameState>;
    return {
      ...base,
      ...parsed,
      levels: { ...base.levels, ...(parsed.levels || {}) },
      dev: { ...base.dev, ...(parsed.dev || {}) }
    };
  } catch {
    return base;
  }
}

function fmtMoney(n: number): string {
  if (!Number.isFinite(n) || n < 0) return '$0';
  if (n < 1000) return '$' + Math.floor(n);
  const suffixes = ['', 'K', 'M', 'B', 'T', 'Qa'];
  const tier = Math.min(suffixes.length - 1, Math.floor(Math.log10(n) / 3));
  return '$' + (n / Math.pow(10, tier * 3)).toFixed(2).replace(/\.00$/, '') + suffixes[tier];
}

export default function App() {
  const [game, setGame] = useState<GameState>(loadInitialState);
  const [activeRail, setActiveRail] = useState<'create' | 'office' | 'research' | 'team'>('create');
  const [activeSlot, setActiveSlot] = useState<0 | 1 | 2>(2);
  const [modalType, setModalType] = useState<'report' | 'config' | null>(null);
  const [prodName, setProdName] = useState('');
  const [tapPops, setTapPops] = useState<TapPop[]>([]);

  const gameRef = useRef(game);
  gameRef.current = game;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tapIdRef = useRef(1);

  const persist = (next: GameState) => {
    const serialized = JSON.stringify(next);
    memoryFallbackSave = serialized;
    try {
      window.localStorage.setItem(SAVE_KEY, serialized);
    } catch {
      // Fallback em memória
    }
  };

  useEffect(() => {
    persist(game);
  }, [game]);

  const prodCost = 65 + game.upgradesBought * 25;
  const passivePerSec = (game.levels.poster || 0) * 3 + game.fans * 0.12;
  const isCreateMode = activeRail === 'create' || activeSlot === 2;

  const finalizeProduction = (prev: GameState): GameState => {
    const flavorObj = FLAVORS.find((f) => f.id === prev.dev.flavor) || FLAVORS[0];
    const formatObj = FORMATS.find((m) => m.id === prev.dev.format) || FORMATS[0];
    const comboKey = `${flavorObj.id}|${formatObj.id}`;
    const isGreat = GREAT_COMBOS.has(comboKey);
    const repeatPenalty = prev.lastCombo === comboKey ? -1.4 : 0;

    const avgSlider = prev.dev.sliders.reduce((a, b) => a + b, 0) / prev.dev.sliders.length;
    const balanceBonus = 1 - Math.abs(avgSlider - 65) / 120;
    const coffeeBonus = (prev.levels.coffee || 0) * 0.45;
    const baseScore = 5.0 + (isGreat ? 1.8 : 0.35) + (balanceBonus - 0.5) * 1.6 + coffeeBonus + repeatPenalty;

    const notes = CRITICS.map(() => {
      const n = Math.max(1.0, Math.min(10.0, Number((baseScore + (Math.random() * 1.2 - 0.6)).toFixed(1))));
      return n;
    });
    const avg = Number((notes.reduce((a, b) => a + b, 0) / notes.length).toFixed(1));

    const rev = Math.round((55 + prev.fans * 2.2) * (avg / 5) * formatObj.mult * (isGreat ? 1.25 : 1));
    const fansGain = Math.max(1, Math.round((avg - 4.0) * 4));
    const ideasGain = Math.max(3, Math.round(avg * 1.5));

    const report: ReportData = {
      name: prev.dev.name || `${flavorObj.name.split(' ')[0]} ${formatObj.name.split(' ')[0]}`,
      desc: `${flavorObj.name} • ${formatObj.name}`,
      notes,
      avg,
      rev,
      fansGain,
      ideasGain,
      note: isGreat
        ? 'Combo excelente! Público adorou a mistura.'
        : repeatPenalty < 0
        ? 'Repetiu o mesmo combo em seguida (-nota).'
        : 'Bom lançamento para o estúdio.'
    };

    const nextState: GameState = {
      ...prev,
      money: prev.money + rev,
      fans: prev.fans + fansGain,
      ideas: Math.min(prev.ideaCap, prev.ideas + ideasGain),
      lastCombo: comboKey,
      lastReport: report,
      dev: {
        ...prev.dev,
        active: false,
        prog: 0,
        stage: 0
      }
    };
    persist(nextState);
    return nextState;
  };

  useEffect(() => {
    let lastTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const cur = gameRef.current;
      const dt = Math.min(0.25, ((now - lastTime) / 1000) * cur.speed);
      lastTime = now;

      const pInc = ((cur.levels.poster || 0) * 3 + cur.fans * 0.12) * dt;
      let nextProg = cur.dev.prog;
      let shouldFinish = false;

      if (cur.dev.active) {
        const spd = 0.16 + (cur.levels.desk || 0) * 0.05;
        nextProg = cur.dev.prog + dt * spd;
        if (nextProg >= 1) {
          shouldFinish = true;
        }
      }

      if (pInc > 0 || cur.dev.active) {
        setGame((prev) => {
          const updatedMoney = prev.money + pInc;
          if (!prev.dev.active) {
            return pInc > 0 ? { ...prev, money: updatedMoney } : prev;
          }
          if (shouldFinish) {
            return finalizeProduction({ ...prev, money: updatedMoney, dev: { ...prev.dev, prog: 1 } });
          }
          const nextStage = nextProg >= 0.66 ? 2 : nextProg >= 0.33 ? 1 : 0;
          return {
            ...prev,
            money: updatedMoney,
            dev: { ...prev.dev, prog: nextProg, stage: nextStage }
          };
        });
      }

      setTapPops((prev) => (prev.length ? prev.filter((p) => now - p.born < 650) : prev));

      const canvas = canvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        if (canvas.width !== Math.floor(rect.width) || canvas.height !== Math.floor(rect.height)) {
          canvas.width = Math.max(260, Math.floor(rect.width));
          canvas.height = Math.max(180, Math.floor(rect.height));
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          const bgGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
          bgGrad.addColorStop(0, '#f9edd4');
          bgGrad.addColorStop(1, '#ebd4a8');
          ctx.fillStyle = bgGrad;
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          const ox = canvas.width * 0.46;
          const oy = canvas.height * 0.34;
          const tw = Math.min(82, canvas.width * 0.115);
          const th = tw * 0.5;
          const wallH = 92;
          const gridSize = 4;

          const toIso = (gx: number, gy: number, z = 0) => ({
            x: ox + (gx - gy) * (tw * 0.5),
            y: oy + (gx + gy) * (th * 0.5) - z
          });

          const p0 = toIso(0, 0);
          const p1 = toIso(gridSize, 0);
          const p2 = toIso(gridSize, gridSize);
          const p3 = toIso(0, gridSize);

          // Parede esquerda
          ctx.fillStyle = '#e2c598';
          ctx.beginPath();
          ctx.moveTo(p3.x, p3.y);
          ctx.lineTo(p0.x, p0.y);
          ctx.lineTo(p0.x, p0.y - wallH);
          ctx.lineTo(p3.x, p3.y - wallH);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#574a3c';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Parede direita
          ctx.fillStyle = '#edd5ad';
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineTo(p1.x, p1.y - wallH);
          ctx.lineTo(p0.x, p0.y - wallH);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Rodapé nas paredes
          ctx.strokeStyle = '#8c6d46';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(p3.x, p3.y - 4);
          ctx.lineTo(p0.x, p0.y - 4);
          ctx.lineTo(p1.x, p1.y - 4);
          ctx.stroke();

          // Janela decorativa na parede esquerda
          const wA = toIso(1.2, 0, 56);
          const wB = toIso(2.3, 0, 56);
          const wC = toIso(2.3, 0, 26);
          const wD = toIso(1.2, 0, 26);
          ctx.fillStyle = '#bae6fd';
          ctx.beginPath();
          ctx.moveTo(wA.x, wA.y);
          ctx.lineTo(wB.x, wB.y);
          ctx.lineTo(wC.x, wC.y);
          ctx.lineTo(wD.x, wD.y);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#78552b';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Piso isométrico em ladrilhos alternados
          for (let ix = 0; ix < gridSize; ix++) {
            for (let iy = 0; iy < gridSize; iy++) {
              const c0 = toIso(ix, iy);
              const c1 = toIso(ix + 1, iy);
              const c2 = toIso(ix + 1, iy + 1);
              const c3 = toIso(ix, iy + 1);
              ctx.fillStyle = (ix + iy) % 2 === 0 ? '#d8d2c7' : '#c6bfb2';
              ctx.beginPath();
              ctx.moveTo(c0.x, c0.y);
              ctx.lineTo(c1.x, c1.y);
              ctx.lineTo(c2.x, c2.y);
              ctx.lineTo(c3.x, c3.y);
              ctx.closePath();
              ctx.fill();
              ctx.strokeStyle = '#9c9282';
              ctx.lineWidth = 1;
              ctx.stroke();
            }
          }

          // Contorno externo do piso
          ctx.strokeStyle = '#3f362c';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.lineTo(p3.x, p3.y);
          ctx.closePath();
          ctx.stroke();

          // Móveis / equipamentos comprados
          UPGRADES.filter((u) => u.kind === 'shop').forEach((u, idx) => {
            const lvl = cur.levels[u.id] || 0;
            if (lvl <= 0 || u.gx === undefined || u.gy === undefined) return;
            const pos = toIso(u.gx, u.gy);
            const pulse = cur.dev.active ? Math.sin(now / 160 + idx) * 1.4 : 0;

            // Sombra no chão
            ctx.fillStyle = 'rgba(30, 24, 18, 0.22)';
            ctx.beginPath();
            ctx.ellipse(pos.x, pos.y + 2, 18, 9, 0, 0, Math.PI * 2);
            ctx.fill();

            // Base 3D do móvel
            ctx.fillStyle = u.color || '#64748b';
            ctx.fillRect(pos.x - 16, pos.y - 22 + pulse, 32, 18);
            ctx.fillStyle = u.accent || '#e2e8f0';
            ctx.fillRect(pos.x - 13, pos.y - 19 + pulse, 26, 6);
            ctx.strokeStyle = '#2b221a';
            ctx.lineWidth = 1.6;
            ctx.strokeRect(pos.x - 16, pos.y - 22 + pulse, 32, 18);

            ctx.font = '13px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(u.icon, pos.x, pos.y - 6 + pulse);

            ctx.font = 'bold 9px sans-serif';
            ctx.fillStyle = '#241c15';
            ctx.fillText(`Nv.${lvl}`, pos.x, pos.y - 25 + pulse);
          });

          // Função para desenhar personagem estilizado parado (com respiro sutil)
          const drawCharacter = (
            gx: number,
            gy: number,
            shirtColor: string,
            hairColor: string,
            phase: number
          ) => {
            const pos = toIso(gx, gy);
            const breathe = Math.sin(now / 420 + phase) * 1.1;

            // Sombra
            ctx.fillStyle = 'rgba(28, 22, 16, 0.25)';
            ctx.beginPath();
            ctx.ellipse(pos.x, pos.y + 2, 11, 5.5, 0, 0, Math.PI * 2);
            ctx.fill();

            // Pernas
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(pos.x - 3.5, pos.y - 9);
            ctx.lineTo(pos.x - 3.5, pos.y);
            ctx.moveTo(pos.x + 3.5, pos.y - 9);
            ctx.lineTo(pos.x + 3.5, pos.y);
            ctx.stroke();

            // Tronco / avental do estúdio
            ctx.fillStyle = shirtColor;
            ctx.strokeStyle = '#1f1914';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(pos.x - 7, pos.y - 21 + breathe, 14, 13, 3);
            ctx.fill();
            ctx.stroke();

            // Cabeça
            ctx.fillStyle = '#f3c69f';
            ctx.beginPath();
            ctx.arc(pos.x, pos.y - 27 + breathe, 6.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Cabelo
            ctx.fillStyle = hairColor;
            ctx.beginPath();
            ctx.arc(pos.x, pos.y - 29 + breathe, 6.3, Math.PI, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          };

          // Personagem principal parado perto da bancada
          drawCharacter(2.05, 1.55, '#ef4444', '#292524', 0);

          // Segundo personagem parado quando o estúdio ganha fãs/nível
          if (cur.fans >= 15 || (cur.levels.coffee || 0) > 0) {
            drawCharacter(2.65, 2.25, '#0ea5e9', '#451a03', 1.7);
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleSceneTap = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const id = tapIdRef.current++;
    const born = performance.now();

    setTapPops((prev) => [...prev.slice(-14), { id, x, y, born }]);
    setGame((prev) => ({
      ...prev,
      money: prev.money + 1
    }));
  };

  const startProduction = () => {
    if (game.dev.active || game.money < prodCost) return;
    const fObj = FLAVORS.find((f) => f.id === game.dev.flavor) || FLAVORS[0];
    const mObj = FORMATS.find((m) => m.id === game.dev.format) || FORMATS[0];
    const finalName = prodName.trim() || `${fObj.name.split(' ')[0]} ${mObj.name.split(' ')[0]}`;
    setProdName('');
    setGame((prev) => ({
      ...prev,
      money: prev.money - prodCost,
      dev: {
        ...prev.dev,
        active: true,
        prog: 0,
        stage: 0,
        name: finalName
      }
    }));
  };

  const boostProduction = () => {
    if (!game.dev.active) return;
    setGame((prev) => {
      const nextProg = prev.dev.prog + 0.12;
      if (nextProg >= 1) {
        return finalizeProduction({ ...prev, dev: { ...prev.dev, prog: 1 } });
      }
      const nextStage = nextProg >= 0.66 ? 2 : nextProg >= 0.33 ? 1 : 0;
      return { ...prev, dev: { ...prev.dev, prog: nextProg, stage: nextStage } };
    });
  };

  const buyUpgrade = (def: UpgradeDef) => {
    const curLvl = game.levels[def.id] || 0;
    if (curLvl >= def.max) return;
    const cost = Math.round(def.base * Math.pow(def.rate, curLvl));
    const canPay = def.kind === 'res' ? game.ideas >= cost : game.money >= cost;
    if (!canPay) return;

    setGame((prev) => {
      const nextLevels = { ...prev.levels, [def.id]: curLvl + 1 };
      const nextCap = 30 + (nextLevels.shelf || 0) * 15;
      return {
        ...prev,
        money: def.kind === 'shop' ? prev.money - cost : prev.money,
        ideas: def.kind === 'res' ? prev.ideas - cost : prev.ideas,
        ideaCap: nextCap,
        upgradesBought: prev.upgradesBought + 1,
        levels: nextLevels
      };
    });
  };

  const claimTask = () => {
    if (game.upgradesBought < game.taskTarget) return;
    setGame((prev) => ({
      ...prev,
      money: prev.money + prev.taskReward,
      fans: prev.fans + 5,
      taskTarget: prev.taskTarget + 2,
      taskReward: Math.round(prev.taskReward * 1.35)
    }));
  };

  const availFlavors = FLAVORS.filter((f) => !f.reqUpgrade || (game.levels[f.reqUpgrade] || 0) > 0);
  const availFormats = FORMATS.filter((m) => !m.reqUpgrade || (game.levels[m.reqUpgrade] || 0) > 0);
  const drawerItems = UPGRADES.filter((u) => (activeRail === 'research' ? u.kind === 'res' : u.kind === 'shop'));
  const pct = game.dev.active ? Math.min(100, Math.floor(game.dev.prog * 100)) : 0;
  const taskReady = game.upgradesBought >= game.taskTarget;
  const rankLevel = Math.floor(game.fans / 20) + 1;

  return (
    <div className="w-screen h-screen overflow-hidden grid grid-cols-1 md:grid-cols-[1.42fr_1fr] bg-[#f6e7c8] text-[#2b241d] select-none">
      <div
        onPointerDown={handleSceneTap}
        className="relative w-full h-[52vh] md:h-full overflow-hidden cursor-pointer"
      >
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute top-2.5 left-2.5 z-10 flex flex-col gap-1.5"
        >
          <div className="flex items-center gap-2 bg-[#ebe2d0]/95 border-2 border-[#8d7f6b] rounded-lg px-2.5 py-1 text-xs font-black shadow-sm">
            <span>💵</span>
            <span className="text-[#15803d]">{fmtMoney(game.money)}</span>
            <span className="text-[10px] text-[#5c5247]">(+{fmtMoney(passivePerSec)}/s)</span>
          </div>
          <div className="flex items-center gap-2 bg-[#ebe2d0]/95 border-2 border-[#8d7f6b] rounded-lg px-2.5 py-1 text-xs font-black shadow-sm">
            <span>💎</span>
            <span className="text-[#7e22ce]">{game.gems}</span>
          </div>
          <div className="flex items-center gap-2 bg-[#ebe2d0]/95 border-2 border-[#8d7f6b] rounded-lg px-2.5 py-1 text-xs font-black shadow-sm">
            <span>💡</span>
            <span className="text-[#0284c7]">{game.ideas}/{game.ideaCap}</span>
          </div>
        </div>

        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute top-2.5 left-1/2 -translate-x-1/2 z-10 w-[min(260px,50vw)] text-center"
        >
          <div className="bg-[#e9e4d8] border-2 border-[#3c352e] rounded-md px-2.5 py-1 leading-tight">
            <div className="text-xs font-black truncate">
              {game.dev.active ? game.dev.name.toUpperCase() : 'ESTÚDIO PRONTO'}
            </div>
            <div className="text-[10px] font-bold text-[#5c5247] truncate">
              {game.dev.active ? STAGE_TITLES[game.dev.stage] : `${game.fans} fãs • Tap = +$1`}
            </div>
          </div>
          <div className="mt-1 h-4 bg-[#f5d0d0] border-2 border-[#3c352e] rounded relative overflow-hidden">
            <div className="h-full bg-[#ef233c] transition-all duration-75" style={{ width: `${pct}%` }} />
            <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-[#1d1814]">
              {pct}%
            </span>
          </div>
        </div>

        <canvas ref={canvasRef} className="w-full h-full block" />

        {tapPops.map((pop) => (
          <div
            key={pop.id}
            style={{ left: `${pop.x}px`, top: `${pop.y}px` }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full z-20 text-xs font-black text-[#15803d] bg-[#fef08a]/95 border border-[#a16207] rounded-full px-1.5 py-0.5 shadow animate-bounce"
          >
            +$1
          </div>
        ))}

        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute right-2 top-[16%] z-10 flex flex-col gap-1.5"
        >
          <button
            type="button"
            onClick={() => {
              setActiveRail('create');
              setActiveSlot(2);
            }}
            className={`w-11 h-11 rounded-lg border-2 border-[#2f2a24] bg-[#93c5fd] font-black text-base shadow ${
              isCreateMode ? 'ring-2 ring-[#f59e0b]' : ''
            }`}
            title="Criar Produto"
          >
            🎮
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveRail('office');
              setActiveSlot(0);
            }}
            className={`w-11 h-11 rounded-lg border-2 border-[#2f2a24] bg-[#67e8f9] font-black text-xs shadow ${
              !isCreateMode && activeRail === 'office' ? 'ring-2 ring-[#f59e0b]' : ''
            }`}
            title="Equipamentos"
          >
            &gt;_
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveRail('research');
              setActiveSlot(1);
            }}
            className={`w-11 h-11 rounded-lg border-2 border-[#2f2a24] bg-[#fde68a] font-black text-base shadow ${
              !isCreateMode && activeRail === 'research' ? 'ring-2 ring-[#f59e0b]' : ''
            }`}
            title="Pesquisa"
          >
            📦
          </button>
          <button
            type="button"
            onClick={() => setModalType('report')}
            className="w-11 h-11 rounded-lg border-2 border-[#2f2a24] bg-[#86efac] font-black text-base shadow"
            title="Relatório"
          >
            📋
          </button>
        </div>

        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="hidden sm:flex absolute left-2.5 bottom-12 z-10 flex-col gap-1.5 max-w-[230px]"
        >
          <button
            type="button"
            onClick={claimTask}
            className={`text-left rounded-lg border-2 px-2.5 py-1.5 text-[11px] font-extrabold shadow ${
              taskReady ? 'bg-[#bbf7d0] border-[#15803d] cursor-pointer' : 'bg-[#efe6d5] border-[#4a4238]'
            }`}
          >
            <div>
              {taskReady ? '✔ Coletar: ' : 'Tarefa: '}
              Melhorias {Math.min(game.upgradesBought, game.taskTarget)}/{game.taskTarget}
            </div>
            <div className="text-[#15803d]">Recompensa: {fmtMoney(game.taskReward)}</div>
          </button>

          <div className="bg-[#e7e5e0] border-2 border-[#4a4238] rounded-lg px-2.5 py-1 text-[11px] font-black">
            <div>Estúdio • Nível {rankLevel}</div>
            <div className="mt-1 h-2 bg-[#cbd5e1] border border-[#475569] rounded overflow-hidden">
              <div className="h-full bg-[#4ade80]" style={{ width: `${((game.fans % 20) / 20) * 100}%` }} />
            </div>
          </div>
        </div>

        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute left-2.5 bottom-2 z-10 flex gap-2"
        >
          <button
            type="button"
            onClick={() => setModalType('report')}
            className="w-9 h-9 rounded-full border-2 border-[#3c352e] bg-[#e5dfd3] font-black text-sm shadow"
            title="Última Avaliação"
          >
            📋
          </button>
          <button
            type="button"
            onClick={() => setModalType('config')}
            className="w-9 h-9 rounded-full border-2 border-[#3c352e] bg-[#e5dfd3] font-black text-sm shadow"
            title="Velocidade & Configurações"
          >
            ⚙️
          </button>
        </div>
      </div>

      <div className="h-[48vh] md:h-full bg-[#f6e29c] border-t-2 md:border-t-0 md:border-l-2 border-[#3c352e] flex flex-col overflow-hidden">
        <div className="bg-[#f5d36c] border-b-2 border-[#c99b2e] px-3 py-1.5 text-center">
          <div className="text-sm font-black text-[#2b241d]">
            {isCreateMode ? 'Criar Receita' : activeRail === 'research' ? 'Pesquisa' : 'Office'}
          </div>
          <div className="mt-1 grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => {
                setActiveSlot(0);
                setActiveRail('office');
              }}
              className={`py-1 rounded border-2 text-[11px] font-black ${
                !isCreateMode && activeRail === 'office'
                  ? 'bg-[#fef08a] border-[#2b241d]'
                  : 'bg-[#e6be58] border-[#b58922] text-[#3b2d12]'
              }`}
            >
              Estúdio
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveSlot(1);
                setActiveRail('research');
              }}
              className={`py-1 rounded border-2 text-[11px] font-black ${
                !isCreateMode && activeRail === 'research'
                  ? 'bg-[#fef08a] border-[#2b241d]'
                  : 'bg-[#e6be58] border-[#b58922] text-[#3b2d12]'
              }`}
            >
              Pesquisa
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveSlot(2);
                setActiveRail('create');
              }}
              className={`py-1 rounded border-2 text-[11px] font-black ${
                isCreateMode
                  ? 'bg-[#fef08a] border-[#2b241d]'
                  : 'bg-[#e6be58] border-[#b58922] text-[#3b2d12]'
              }`}
            >
              ⚡ Criar
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-2">
          {isCreateMode ? (
            <div className="bg-[#fef08a] border-2 border-[#ca8a04] rounded-lg p-2.5 text-xs font-extrabold space-y-2">
              <div className="flex justify-between items-center">
                <span>NOVO PRODUTO</span>
                <span className="text-[#15803d]">Custo: {fmtMoney(prodCost)}</span>
              </div>

              <input
                type="text"
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
                placeholder="Nome do produto (opcional)"
                maxLength={22}
                className="w-full px-2 py-1 rounded border border-[#a16207] bg-white text-xs font-bold"
              />

              <div className="grid grid-cols-2 gap-1.5">
                <select
                  value={game.dev.flavor}
                  onChange={(e) => setGame((prev) => ({ ...prev, dev: { ...prev.dev, flavor: e.target.value } }))}
                  className="px-2 py-1 rounded border border-[#a16207] bg-white text-xs font-bold"
                >
                  {availFlavors.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
                <select
                  value={game.dev.format}
                  onChange={(e) => setGame((prev) => ({ ...prev, dev: { ...prev.dev, format: e.target.value } }))}
                  className="px-2 py-1 rounded border border-[#a16207] bg-white text-xs font-bold"
                >
                  {availFormats.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-[#fde68a] border border-[#d99b26] rounded p-2 space-y-1">
                <div className="text-[11px] text-[#92400e]">{STAGE_TITLES[game.dev.stage]}</div>
                {[0, 1, 2].map((offset) => {
                  const idx = game.dev.stage * 3 + offset;
                  const val = game.dev.sliders[idx] ?? 50;
                  return (
                    <div key={idx} className="flex items-center gap-2 text-[11px]">
                      <span className="w-20 truncate">{SLIDER_LABELS[idx]}</span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={val}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setGame((prev) => {
                            const nextSliders = [...prev.dev.sliders];
                            nextSliders[idx] = v;
                            return { ...prev, dev: { ...prev.dev, sliders: nextSliders } };
                          });
                        }}
                        className="flex-1"
                      />
                      <span className="w-8 text-right">{val}%</span>
                    </div>
                  );
                })}
              </div>

              <div className="flex gap-1.5">
                <button
                  type="button"
                  disabled={game.dev.active || game.money < prodCost}
                  onClick={startProduction}
                  className="flex-1 py-2 rounded-lg border-2 border-[#15803d] bg-[#22c55e] text-white font-black text-xs shadow disabled:bg-[#9ca3af] disabled:border-[#6b7280]"
                >
                  {game.dev.active ? `PRODUZINDO ${pct}%` : '▶ PRODUZIR'}
                </button>
                <button
                  type="button"
                  disabled={!game.dev.active}
                  onClick={boostProduction}
                  className="px-3 py-2 rounded-lg border-2 border-[#b45309] bg-[#f59e0b] text-[#1c1917] font-black text-xs shadow disabled:opacity-45"
                >
                  ⚡ +12%
                </button>
              </div>
            </div>
          ) : (
            drawerItems.map((u) => {
              const cur = game.levels[u.id] || 0;
              const maxed = cur >= u.max;
              const cost = Math.round(u.base * Math.pow(u.rate, cur));
              const canAfford = u.kind === 'res' ? game.ideas >= cost : game.money >= cost;
              const barPct = Math.round((cur / u.max) * 100);

              return (
                <div
                  key={u.id}
                  className="bg-[#fde68a] border-2 border-[#d99b26] rounded-lg px-2 py-1.5 grid grid-cols-[46px_1fr_auto] gap-2 items-center shadow-sm"
                >
                  <div className="w-[46px] h-[46px] bg-[#fffbeb] border border-[#c2881b] rounded-md flex flex-col items-center justify-center">
                    <span className="text-lg leading-none">{u.icon}</span>
                    <span className="text-[8px] text-[#d97706] leading-none mt-0.5">{u.stars}</span>
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-black truncate">{u.name}</div>
                    <div className="text-[10px] font-extrabold text-[#0f766e] truncate">{u.eff}</div>
                    <div className="mt-1 h-2.5 bg-[#d6c39a] border border-[#8a7346] rounded overflow-hidden relative">
                      <div className="h-full bg-[#facc15]" style={{ width: `${barPct}%` }} />
                      <span className="absolute inset-0 flex items-center justify-center text-[8px] font-black text-[#1f1a15]">
                        {cur}/{u.max}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={maxed || !canAfford}
                    onClick={() => buyUpgrade(u)}
                    className="bg-[#22c55e] border-2 border-[#15803d] rounded-lg text-white font-black text-xs px-2.5 py-2 min-w-[78px] shadow disabled:bg-[#9ca3af] disabled:border-[#6b7280]"
                  >
                    {maxed ? 'MAX' : u.kind === 'res' ? `${cost} 💡` : fmtMoney(cost)}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {modalType && (
        <div
          onClick={() => setModalType(null)}
          className="fixed inset-0 bg-black/55 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#fffdf9] border-2 border-[#3c352e] rounded-xl max-w-sm w-full p-3.5 text-xs space-y-2"
          >
            {modalType === 'report' ? (
              game.lastReport ? (
                <>
                  <div className="flex justify-between items-center font-black text-sm">
                    <span>{game.lastReport.name}</span>
                    <span className="bg-[#2b241d] text-[#fde047] px-2 py-0.5 rounded">
                      ★ {game.lastReport.avg.toFixed(1)}
                    </span>
                  </div>
                  <div className="text-[#5c5247] font-bold">{game.lastReport.desc}</div>
                  <div className="grid grid-cols-2 gap-1">
                    {game.lastReport.notes.map((n, i) => (
                      <div key={CRITICS[i]} className="bg-[#f5ebd8] border border-[#cbb694] rounded px-2 py-1 font-bold">
                        {CRITICS[i]}: <strong>{n.toFixed(1)}</strong>
                      </div>
                    ))}
                  </div>
                  <div className="font-black text-[#15803d]">
                    Receita: {fmtMoney(game.lastReport.rev)} • +{game.lastReport.fansGain} fãs • +{game.lastReport.ideasGain} 💡
                  </div>
                  <div className="text-[#5c5247]">{game.lastReport.note}</div>
                </>
              ) : (
                <div className="font-bold">Nenhum produto lançado ainda. Crie seu primeiro na aba Criar!</div>
              )
            ) : (
              <>
                <div className="font-black text-sm">Velocidade & Teste</div>
                <div className="flex gap-1.5">
                  {[1, 2, 4].map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => setGame((prev) => ({ ...prev, speed: sp }))}
                      className={`px-3 py-1 rounded border font-black ${
                        game.speed === sp ? 'bg-[#f59e0b] border-[#b45309]' : 'bg-[#f5ebd8] border-[#cbb694]'
                      }`}
                    >
                      {sp}x
                    </button>
                  ))}
                </div>
                <div className="pt-1 flex gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setGame((prev) => ({
                        ...prev,
                        money: prev.money + 500,
                        ideas: prev.ideaCap
                      }))
                    }
                    className="px-2.5 py-1.5 rounded bg-[#22c55e] text-white font-black"
                  >
                    + $500 & Ideias
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const reset = createInitialState();
                      persist(reset);
                      setGame(reset);
                    }}
                    className="px-2.5 py-1.5 rounded bg-[#ef4444] text-white font-black"
                  >
                    Resetar Save
                  </button>
                </div>
              </>
            )}
            <button
              type="button"
              onClick={() => setModalType(null)}
              className="w-full py-1.5 rounded bg-[#e5dfd3] border border-[#3c352e] font-black"
            >
              Fechar
            </button>
          </div>
        </div>
      )}
    </div>
  );
                                                               }
                                      
