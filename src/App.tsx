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
  { id: 'desk', name: 'Bancada & Terminal', icon: '💻', stars: '★☆☆', eff: 'Velocidade +18%', base: 120, rate: 1.35, max: 3, kind: 'shop', gx: 1.6, gy: 1.7, color: '#b8b2a6' },
  { id: 'shelf', name: 'Estante de Insumos', icon: '🗄️', stars: '★★☆', eff: 'Limite Ideias +15', base: 340, rate: 1.4, max: 3, kind: 'shop', gx: 3.1, gy: 1.2, color: '#8c7a65' },
  { id: 'coffee', name: 'Máquina Profissional', icon: '☕', stars: '★★☆', eff: 'Nota +0.45 & Precisão', base: 750, rate: 1.45, max: 3, kind: 'shop', gx: 3.3, gy: 2.6, color: '#5b79c6' },
  { id: 'poster', name: 'Vitrine & Balcão', icon: '✨', stars: '★★★', eff: 'Renda Contínua +$22/s', base: 1400, rate: 1.5, max: 3, kind: 'shop', gx: 1.1, gy: 2.9, color: '#f59e0b' },
  { id: 'r_cacau', name: 'Pesquisa: Chocolate Belga', icon: '🍫', stars: '★★★', eff: 'Novo Sabor', base: 20, rate: 1, max: 1, kind: 'res' },
  { id: 'r_limao', name: 'Pesquisa: Limão Siciliano', icon: '🍋', stars: '★★☆', eff: 'Novo Sabor', base: 35, rate: 1, max: 1, kind: 'res' },
  { id: 'r_matcha', name: 'Pesquisa: Matchá Especial', icon: '🍵', stars: '★★★', eff: 'Novo Sabor', base: 55, rate: 1, max: 1, kind: 'res' },
  { id: 'r_combo', name: 'Pesquisa: Box Especial', icon: '🎁', stars: '★★★', eff: 'Novo Formato (1.85x)', base: 70, rate: 1, max: 1, kind: 'res' }
];

const SAVE_KEY = 'studio_tycoon_v1_0_save';
let memoryFallbackSave = '';

function createInitialState(): GameState {
  const levels: Record<string, number> = {};
  UPGRADES.forEach((u) => {
    levels[u.id] = 0;
  });
  levels.desk = 1;

  return {
    money: 500,
    gems: 0,
    ideas: 12,
    ideaCap: 30,
    fans: 12,
    upgradesBought: 0,
    taskTarget: 2,
    taskReward: 450,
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

  const gameRef = useRef(game);
  gameRef.current = game;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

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

  const prodCost = 80 + game.upgradesBought * 30;
  const passivePerSec = (game.levels.poster || 0) * 22 + game.fans * 0.75;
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

    const rev = Math.round((150 + prev.fans * 9) * (avg / 5) * formatObj.mult * (isGreat ? 1.35 : 1));
    const fansGain = Math.max(2, Math.round((avg - 3.8) * 7));
    const ideasGain = Math.max(4, Math.round(avg * 2));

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

      const pInc = ((cur.levels.poster || 0) * 22 + cur.fans * 0.75) * dt;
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
          ctx.fillStyle = '#f6e7c8';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          const ox = canvas.width * 0.44;
          const oy = canvas.height * 0.34;
          const tw = Math.min(80, canvas.width * 0.11);
          const th = tw * 0.5;
          const wallH = 88;
          const n = 4.2;

          const toIso = (gx: number, gy: number, z = 0) => ({
            x: ox + (gx - gy) * (tw * 0.5),
            y: oy + (gx + gy) * (th * 0.5) - z
          });

          const p0 = toIso(0, 0);
          const p1 = toIso(n, 0);
          const p2 = toIso(n, n);
          const p3 = toIso(0, n);

          ctx.fillStyle = '#e5cfa8';
          ctx.beginPath();
          ctx.moveTo(p3.x, p3.y);
          ctx.lineTo(p0.x, p0.y);
          ctx.lineTo(p0.x, p0.y - wallH);
          ctx.lineTo(p3.x, p3.y - wallH);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#5c5144';
          ctx.lineWidth = 2.2;
          ctx.stroke();

          ctx.fillStyle = '#ebd9b7';
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineTo(p1.x, p1.y - wallH);
          ctx.lineTo(p0.x, p0.y - wallH);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#aba8a2';
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.lineTo(p3.x, p3.y);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#4a4238';
          ctx.stroke();

          UPGRADES.filter((u) => u.kind === 'shop').forEach((u, idx) => {
            const lvl = cur.levels[u.id] || 0;
            if (lvl <= 0 || u.gx === undefined || u.gy === undefined) return;
            const pos = toIso(u.gx, u.gy);
            const bob = cur.dev.active ? Math.sin(now / 130 + idx) * 2.2 : 0;
            ctx.fillStyle = u.color || '#3b82f6';
            ctx.fillRect(pos.x - 15, pos.y - 20 + bob, 30, 18);
            ctx.strokeStyle = '#2b241d';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(pos.x - 15, pos.y - 20 + bob, 30, 18);
            ctx.font = '13px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(u.icon, pos.x, pos.y - 6 + bob);
            ctx.font = 'bold 9px sans-serif';
            ctx.fillStyle = '#1f1a15';
            ctx.fillText(`Nv.${lvl}`, pos.x, pos.y - 23 + bob);
          });

          const wx = 1.9 + Math.cos(now / 850) * 0.55;
          const wy = 1.9 + Math.sin(now / 850) * 0.55;
          const wp = toIso(wx, wy, Math.abs(Math.sin(now / 150)) * 2.5);
          ctx.fillStyle = '#292524';
          ctx.beginPath();
          ctx.arc(wp.x, wp.y - 10, 6.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#eab386';
          ctx.beginPath();
          ctx.arc(wp.x, wp.y - 19, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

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
      fans: prev.fans + 10,
      taskTarget: prev.taskTarget + 2,
      taskReward: Math.round(prev.taskReward * 1.6)
    }));
  };

  const availFlavors = FLAVORS.filter((f) => !f.reqUpgrade || (game.levels[f.reqUpgrade] || 0) > 0);
  const availFormats = FORMATS.filter((m) => !m.reqUpgrade || (game.levels[m.reqUpgrade] || 0) > 0);
  const drawerItems = UPGRADES.filter((u) => (activeRail === 'research' ? u.kind === 'res' : u.kind === 'shop'));
  const pct = game.dev.active ? Math.min(100, Math.floor(game.dev.prog * 100)) : 0;
  const taskReady = game.upgradesBought >= game.taskTarget;
  const rankLevel = Math.floor(game.fans / 20) + 1;

  return (
    <div className="w-screen h-screen overflow-hidden grid grid-cols-1 md:grid-cols-[1.42fr_1fr] bg-[#f6e7c8] text-[#2b241d]">
      <div className="relative w-full h-[52vh] md:h-full overflow-hidden">
        <div className="absolute top-2.5 left-2.5 z-10 flex flex-col gap-1.5">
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

        <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-10 w-[min(260px,50vw)] text-center">
          <div className="bg-[#e9e4d8] border-2 border-[#3c352e] rounded-md px-2.5 py-1 leading-tight">
            <div className="text-xs font-black truncate">
              {game.dev.active ? game.dev.name.toUpperCase() : 'ESTÚDIO PRONTO'}
            </div>
            <div className="text-[10px] font-bold text-[#5c5247] truncate">
              {game.dev.active ? STAGE_TITLES[game.dev.stage] : `${game.fans} fãs • ${game.speed}x`}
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

        <div className="absolute right-2 top-[16%] z-10 flex flex-col gap-1.5">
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

        <div className="hidden sm:flex absolute left-2.5 bottom-12 z-10 flex-col gap-1.5 max-w-[230px]">
          <button
            type="button"
            onClick={claimTask}
            className={`text-left rounded-lg border-2 px-2.5 py-1.5 text-[11px] font-extrabold shadow ${
              taskReady ? 'bg-[#bbf7d0] border-[#15803d] cursor-pointer' : 'bg-[#efe6d5] border-[#4a4238]'
            }`}
          >
            <div>
              {taskReady ? '✔ Coletar: ' : 'Tarefa: '}
              Melhorias {Math.min(game.upgradesBought, game.taskTarget)}/{game.ta
