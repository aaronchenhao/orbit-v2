import React, { useState, useEffect, useRef, useCallback } from "react";
import { createRoot } from "react-dom/client";

// --- Game Constants & Types ---
type Stage = 1 | 2 | 3 | 4;
type GameState = "MENU" | "PLAYING" | "PAUSED" | "GAME_OVER" | "STAGE_CLEAR" | "VICTORY";
type ControlMode = "NORMAL" | "INVERTED" | "SWAP";
type Language = "CN" | "EN";

// --- Logic Config (Independent of Language) ---
const STAGE_LOGIC = {
  1: { duration: 60, color: "#00d2ff", mode: "NORMAL" },
  2: { duration: 60, color: "#ff9900", mode: "INVERTED" },
  3: { duration: 60, color: "#ff0055", mode: "SWAP" },
  4: { duration: 180, color: "#9d00ff", mode: "RANDOM" }, 
};

// --- Localization System ---

const TRANSLATIONS = {
    CN: {
        ui: {
            title: "深空·逃逸",
            subtitle: "绝境规避协议", 
            locked: "未解锁",
            lockedDesc: "权限不足",
            start: "执行任务",
            achievements: "成就列表",
            manual: "关于游戏", 
            faq: "常见问题",
            protocols: "操作协议",
            intel: "关卡情报",
            howToPlay: [
                "1. 拖动屏幕任意位置移动球体。",
                "2. 躲避所有飞来的障碍物。",
                "3. 存活 60 秒以解锁下一阶段。",
                "警告: 密切监视底部的控制系统状态。"
            ],
            paused: "系统挂起",
            resume: "恢复连接",
            restart: "重置模拟",
            quit: "断开连接",
            score: "同步率",
            stagePrefix: "阶段",
            stageComplete: "阶段完成",
            crash: "信号丢失",
            next: "下一阶段:",
            continue: "继续",
            replay: "重试",
            legend: "传说",
            finalScore: "最终同步率",
            playAgain: "再次挑战",
            controlSystem: "控制系统",
            achievementUnlocked: "成就解锁",
            close: "关闭",
            // Footer & Legal
            disclaimer: "免责声明",
            morePlatforms: "更多平台",
            copyright: "Copyright © 2024 Orbit Evasion Studio. All Rights Reserved.",
            icp: "ICP: 88888888",
            bgmOn: "背景音乐：开",
            bgmOff: "背景音乐：关",
            legal: {
                title: "免责声明",
                content: `**风险提示与免责声明**
                
本软件（《深空·逃逸》）按“现状”提供，不包含任何形式的保证。

**1. 健康警告**
- 本游戏包含快速移动和闪烁的图像。
- 患有光敏性癫痫或其他光敏感症状的用户，请在咨询医生后谨慎使用。
- 若游戏中出现头晕、恶心或视觉模糊，请立即停止游戏。

**2. 设备与行为免责**
- 游戏难度较高，可能引发挫败感。请保持冷静，理性游戏。
- 开发者不对因玩家情绪激动导致的设备损坏（如摔手机、砸屏幕）承担任何责任。
- 也不对因高强度触控操作导致的手指抽筋或屏幕涂层磨损负责。`
            },
            faqContent: [
                { q: "存档会丢失吗？", a: "不会。系统采用本地神经记忆（LocalStorage），进度实时自动保存。但请勿清理浏览器缓存。" },
                { q: "为什么没有声音？", a: "请检查设备静音开关（尤其是 iOS 用户），或尝试点击屏幕任意位置以激活音频链路。" },
                { q: "画面卡顿？", a: "建议使用 Chrome 或 Safari 浏览器，并关闭“省电模式”以确保渲染引擎全功率运行。" },
                { q: "会有新模式吗？", a: "绝境规避协议正在持续进化，更多异常状态即将上线。" }
            ]
        },
        stages: {
            1: { name: "共鸣", tag: "神经连接建立", desc: "保持直觉。这是最初的试炼，躲避一切。" },
            2: { name: "镜像", tag: "视觉信号反转", desc: "上下左右全部反转。你的肌肉记忆是最大的敌人。" },
            3: { name: "错位", tag: "空间坐标崩坏", desc: "X 轴与 Y 轴互换。向上的指令会让你向左，向右的指令让你向下。" },
            4: { name: "熵增", tag: "系统完全接管", desc: "控制模式随时间随机切换。真正的地狱，只有最强的大脑才能存活。" }
        },
        modes: {
            "NORMAL": { label: "正常连接", sub: "标准控制" },
            "INVERTED": { label: "反转模式", sub: "输入反向" },
            "SWAP": { label: "轴向互换", sub: "X / Y 调换" }
        },
        flavor: {
            start: ["神经链路连接中...", "准备好接管控制权了吗？", "系统自检完成。开始。"],
            earlyDeath: ["你的手指是刚借来的吗？", "这就结束了？我还没开始计时。", "重力是个无情的对手。", "这也是一种天赋... 速死的天赋。"],
            midGameDeath: ["差点就成功了。", "你的大脑打结了吗？", "即使是 AI 也会对此感到遗憾。", "反直觉，这就是我们要的。"],
            stageClear: ["还不错，对于人类来说。", "这只是热身。", "你的小脑正在进化。", "下一关会让你想摔设备。"],
            victory: ["你是个传说！", "甚至我都无法计算出这条路径。", "测试结束。你自由了。"]
        },
        achievements: {
            'first_blood': { title: '第一滴血', desc: '首次死亡。一切的开始。' },
            'inverse_thinker': { title: '逆向思维', desc: '抵达阶段 2。' },
            'brain_twisted': { title: '脑力扭曲', desc: '抵达阶段 3。' },
            'hell_survivor': { title: '混沌行者', desc: '在熵增模式存活 30 秒。' },
            'legend': { title: '深空传说', desc: '通关所有阶段。' },
            'persistence': { title: '毅力', desc: '累计死亡 20 次。' }
        }
    },
    EN: {
        ui: {
            title: "ORBIT",
            subtitle: "Evasion Protocol",
            locked: "LOCKED",
            lockedDesc: "ACCESS DENIED",
            start: "INITIATE",
            achievements: "ACHIEVEMENTS",
            manual: "ABOUT", 
            faq: "FAQ",
            protocols: "PROTOCOLS",
            intel: "INTEL",
            howToPlay: [
                "1. DRAG anywhere to move the ball.",
                "2. AVOID the incoming spheres.",
                "3. SURVIVE 60s to unlock next stage.",
                "WARNING: Observe the control HUD."
            ],
            paused: "SYSTEM PAUSED",
            resume: "RESUME LINK",
            restart: "RESET SIM",
            quit: "DISCONNECT",
            score: "SYNC RATE",
            stagePrefix: "PHASE",
            stageComplete: "SEQUENCE COMPLETE",
            crash: "SIGNAL LOST",
            next: "NEXT:",
            continue: "PROCEED",
            replay: "RETRY",
            legend: "LEGEND",
            finalScore: "FINAL SYNC",
            playAgain: "RE-INITIATE",
            controlSystem: "CONTROL SYSTEM",
            achievementUnlocked: "ACHIEVEMENT UNLOCKED",
            close: "CLOSE SYSTEM",
            // Footer & Legal
            disclaimer: "DISCLAIMER",
            morePlatforms: "PLATFORMS",
            copyright: "Copyright © 2024 Orbit Evasion Studio. All Rights Reserved.",
            icp: "ICP: 88888888",
            bgmOn: "BGM: ON",
            bgmOff: "BGM: OFF",
            legal: {
                title: "Disclaimer",
                content: `**Risk Warning & Disclaimer**

This software is provided "as is" without warranty of any kind.

**1. Health Warning**
- Contains fast-moving and flashing images.
- Please consult a doctor before playing if you have photosensitive epilepsy.
- Stop immediately if you experience dizziness or nausea.

**2. Liability**
- This game is designed to be difficult. Please play rationally.
- The developer is not responsible for device damage caused by rage-quitting.
- We are not liable for finger cramps or screen coating wear from intense gameplay.`
            },
            faqContent: [
                { q: "Will I lose my save?", a: "No. The system uses local neural memory (LocalStorage). Progress is saved automatically. Do not clear browser cache." },
                { q: "Why is there no sound?", a: "Check your device mute switch (especially iOS). Tap anywhere to engage the audio link." },
                { q: "Laggy graphics?", a: "Use Chrome or Safari. Disable 'Low Power Mode' to ensure full rendering engine power." },
                { q: "New modes coming?", a: "The Evasion Protocol is evolving. More anomalies are approaching." }
            ]
        },
        stages: {
            1: { name: "RESONANCE", tag: "NEURAL LINK ESTABLISHED", desc: "Trust your instincts. Dodge everything. The baseline test." },
            2: { name: "MIRROR", tag: "VISUAL INPUT INVERTED", desc: "Up is Down. Left is Right. Your muscle memory is the enemy." },
            3: { name: "GLITCH", tag: "SPATIAL COORDS CORRUPTED", desc: "X and Y inputs are swapped. Up moves Left. Right moves Down." },
            4: { name: "ENTROPY", tag: "SYSTEM OVERRIDE", desc: "Control modes shift randomly over time. True hell awaits." }
        },
        modes: {
            "NORMAL": { label: "NORMAL LINK", sub: "Standard Controls" },
            "INVERTED": { label: "INVERTED", sub: "Inputs Reversed" },
            "SWAP": { label: "AXIS SWAP", sub: "X / Y Interchanged" }
        },
        flavor: {
            start: ["Establishing neural link...", "Breathe. This is the easy part.", "System ready. Initiate."],
            earlyDeath: ["Did you just borrow those fingers?", "Over already? I haven't started counting.", "Gravity is a heartless mistress.", "A talent for dying quickly."],
            midGameDeath: ["Almost made it.", "Is your brain knotted yet?", "Even an AI feels pity for this.", "Counter-intuitive. That's the point."],
            stageClear: ["Not bad, for a human.", "Just a warm-up.", "Your cerebellum is evolving.", "The next one will hurt."],
            victory: ["You are a LEGEND!", "Even I couldn't calculate that path.", "Simulation complete. You are free."]
        },
        achievements: {
            'first_blood': { title: 'First Blood', desc: 'First death. It begins.' },
            'inverse_thinker': { title: 'Inverse Thinker', desc: 'Reach Stage 2.' },
            'brain_twisted': { title: 'Brain Twisted', desc: 'Reach Stage 3.' },
            'hell_survivor': { title: 'Chaos Walker', desc: 'Survive 30s in Chaos Mode.' },
            'legend': { title: 'Legend', desc: 'Clear all stages.' },
            'persistence': { title: 'Persistence', desc: 'Die 20 times total.' }
        }
    }
};

const MODE_COLORS: Record<ControlMode, string> = {
    "NORMAL": "#00d2ff",
    "INVERTED": "#ff9900",
    "SWAP": "#ff0055"
};

// --- Audio System (Synthesized) ---
let AudioCtx: AudioContext | null = null;

const getAudioCtx = () => {
    if (!AudioCtx) {
        AudioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (AudioCtx.state === 'suspended') {
        AudioCtx.resume();
    }
    return AudioCtx;
};

// Procedural Ambient Music Generator (Refined: Heartbeat Drone)
class AmbientMusic {
    private ctx: AudioContext | null = null;
    private nodes: AudioNode[] = [];
    private isPlaying: boolean = false;

    start() {
        if (this.isPlaying) return;
        this.ctx = getAudioCtx();
        this.isPlaying = true;

        const masterGain = this.ctx.createGain();
        masterGain.gain.value = 0;
        masterGain.connect(this.ctx.destination);
        this.nodes.push(masterGain);

        // Fade In
        masterGain.gain.linearRampToValueAtTime(0.4, this.ctx.currentTime + 3);

        // 1. Deep Sub Bass (The "Floor")
        this.createOsc(35, 'sine', 0.6, masterGain);
        
        // 2. Mid Drone (The "Texture")
        const drone = this.createOsc(110, 'triangle', 0.1, masterGain);
        
        // 3. Heartbeat LFO (Modulates the Drone Volume)
        // Creates a slow "breathing" or "engine idle" effect
        const lfo = this.ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = 0.2; // Very slow cycle (5 seconds)
        const lfoGain = this.ctx.createGain();
        lfoGain.gain.value = 0.3; // Depth of modulation
        
        lfo.connect(lfoGain);
        // Connect LFO to the drone's gain to pulse it
        
        // Rhythmic Pulse Layer
        const pulseOsc = this.ctx.createOscillator();
        pulseOsc.type = 'sine';
        pulseOsc.frequency.value = 220;
        const pulseGain = this.ctx.createGain();
        pulseGain.gain.value = 0; 
        pulseOsc.connect(pulseGain);
        pulseGain.connect(masterGain);
        pulseOsc.start();
        
        lfo.connect(pulseGain.gain); // LFO controls volume of this layer
        lfo.start();

        this.nodes.push(lfo, lfoGain, pulseOsc, pulseGain);
    }

    createOsc(freq: number, type: OscillatorType, vol: number, dest: AudioNode) {
        if (!this.ctx) return null;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        gain.gain.value = vol;
        osc.connect(gain);
        gain.connect(dest);
        osc.start();
        this.nodes.push(osc, gain);
        return gain;
    }

    stop() {
        if (!this.isPlaying || !this.ctx) return;
        // Fade out
        const master = this.nodes[0] as GainNode;
        if (master && master.gain) {
             master.gain.cancelScheduledValues(this.ctx.currentTime);
             master.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 2);
        }
        
        setTimeout(() => {
            this.nodes.forEach(n => {
                try { (n as any).stop && (n as any).stop(); } catch(e){}
                n.disconnect();
            });
            this.nodes = [];
            this.isPlaying = false;
        }, 2100);
    }
}

const BGM = new AmbientMusic();

const Sound = {
  playTone: (freq: number, type: OscillatorType, duration: number, vol: number = 0.1, slide: boolean = false) => {
    try {
      const ctx = getAudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slide) {
          osc.frequency.exponentialRampToValueAtTime(freq / 2, ctx.currentTime + duration);
      }
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {
      // Ignore audio errors
    }
  },
  playCrash: () => {
    Sound.playTone(150, 'sawtooth', 0.6, 0.4, true);
    Sound.playTone(100, 'square', 0.8, 0.4, true);
  },
  playStart: () => {
    Sound.playTone(400, 'sine', 0.2, 0.1);
    setTimeout(() => Sound.playTone(600, 'sine', 0.4, 0.1), 150);
  },
  playLevelClear: () => {
    Sound.playTone(600, 'sine', 0.2, 0.1);
    setTimeout(() => Sound.playTone(800, 'sine', 0.2, 0.1), 150);
    setTimeout(() => Sound.playTone(1200, 'sine', 0.6, 0.1), 300);
  },
  playUnlock: () => {
    Sound.playTone(1200, 'triangle', 0.3, 0.1);
    setTimeout(() => Sound.playTone(1800, 'triangle', 0.6, 0.1), 100);
  },
  playModeSwitch: () => {
    Sound.playTone(300, 'square', 0.1, 0.1);
    setTimeout(() => Sound.playTone(150, 'square', 0.4, 0.2, true), 100);
  }
};

// --- Achievement System ---
type AchievementDef = { id: string; check: (stats: GameStats) => boolean };
type GameStats = {
    totalDeaths: number;
    maxStage: number;
    hellModeTime: number;
    totalPlayTime: number;
};

const ACHIEVEMENTS_LOGIC: AchievementDef[] = [
    { id: 'first_blood', check: (s) => s.totalDeaths >= 1 },
    { id: 'inverse_thinker', check: (s) => s.maxStage >= 2 },
    { id: 'brain_twisted', check: (s) => s.maxStage >= 3 },
    { id: 'hell_survivor', check: (s) => s.hellModeTime >= 30 },
    { id: 'legend', check: (s) => s.maxStage > 4 }, 
    { id: 'persistence', check: (s) => s.totalDeaths >= 20 },
];

// --- Physics & Canvas Logic ---

class GameEngine {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  width: number = 0;
  height: number = 0;
  
  // Game State
  player = { x: 0, y: 0, vx: 0, vy: 0, radius: 12, trail: [] as {x: number, y: number, alpha: number}[] };
  obstacles: { x: number; y: number; vx: number; vy: number; radius: number; color: string }[] = [];
  particles: { x: number; y: number; vx: number; vy: number; life: number; color: string }[] = [];
  
  // Settings
  stage: Stage = 1;
  controlMode: ControlMode = "NORMAL";
  hellModeTimer: number = 0;
  
  // Input
  input = { active: false, x: 0, y: 0, lastX: 0, lastY: 0 };
  
  // Loop
  running = false;
  paused = false;
  timeElapsed = 0;
  score = 0;
  animationFrameId: number = 0;
  
  // Callbacks
  callbacks: {
    onGameOver: (score: number, time: number) => void;
    onTimeUp: () => void;
    onScoreUpdate: (score: number) => void;
    onModeChange: (mode: ControlMode) => void;
  };

  // Bound methods
  private boundResize: () => void;
  private boundHandleStart: (e: TouchEvent | MouseEvent) => void;
  private boundHandleMove: (e: TouchEvent | MouseEvent) => void;
  private boundHandleEnd: () => void;

  constructor(canvas: HTMLCanvasElement, callbacks: any) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d")!;
    this.callbacks = callbacks;
    
    // Bind methods once
    this.boundResize = this.resize.bind(this);
    this.boundHandleStart = this.handleStart.bind(this);
    this.boundHandleMove = this.handleMove.bind(this);
    this.boundHandleEnd = this.handleEnd.bind(this);

    this.resize();
    
    window.addEventListener('resize', this.boundResize);
    canvas.addEventListener('touchstart', this.boundHandleStart, { passive: false });
    canvas.addEventListener('touchmove', this.boundHandleMove, { passive: false });
    canvas.addEventListener('touchend', this.boundHandleEnd);
    canvas.addEventListener('mousedown', this.boundHandleStart);
    canvas.addEventListener('mousemove', this.boundHandleMove);
    canvas.addEventListener('mouseup', this.boundHandleEnd);
    
    // Initial draw
    this.draw();
  }

  destroy() {
    this.stop();
    window.removeEventListener('resize', this.boundResize);
    this.canvas.removeEventListener('touchstart', this.boundHandleStart);
    this.canvas.removeEventListener('touchmove', this.boundHandleMove);
    this.canvas.removeEventListener('touchend', this.boundHandleEnd);
    this.canvas.removeEventListener('mousedown', this.boundHandleStart);
    this.canvas.removeEventListener('mousemove', this.boundHandleMove);
    this.canvas.removeEventListener('mouseup', this.boundHandleEnd);
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    if (!this.running) {
        this.player.x = this.width / 2;
        this.player.y = this.height / 2;
        this.draw();
    }
  }

  start(stage: Stage) {
    this.stage = stage;
    this.running = true;
    this.paused = false;
    this.timeElapsed = 0;
    this.score = 0;
    this.obstacles = [];
    this.particles = [];
    this.player.x = this.width / 2;
    this.player.y = this.height * 0.8;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.trail = [];
    this.hellModeTimer = 0;

    this.setControlModeForStage(stage);
    
    // Force callback on start to ensure UI matches state
    this.callbacks.onModeChange(this.controlMode);
    
    Sound.playStart();
    this.loop();
  }

  pause() {
      this.paused = true;
  }

  resume() {
      if (this.paused) {
          this.paused = false;
          this.loop();
      }
  }

  setControlModeForStage(stage: Stage) {
    if (stage === 1) this.controlMode = "NORMAL";
    else if (stage === 2) this.controlMode = "INVERTED";
    else if (stage === 3) this.controlMode = "SWAP";
    else if (stage === 4) {
      this.controlMode = "NORMAL";
    }
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.animationFrameId);
  }

  handleStart(e: TouchEvent | MouseEvent) {
    if (this.paused) return;
    e.preventDefault();
    this.input.active = true;
    const { x, y } = this.getPos(e);
    this.input.lastX = x;
    this.input.lastY = y;
  }

  handleMove(e: TouchEvent | MouseEvent) {
    if (this.paused) return;
    e.preventDefault();
    if (!this.input.active) return;
    
    const { x, y } = this.getPos(e);
    let dx = x - this.input.lastX;
    let dy = y - this.input.lastY;

    let forceMultiplier = 1.8; 

    if (this.controlMode === "INVERTED") {
      dx = -dx;
      dy = -dy;
    } else if (this.controlMode === "SWAP") {
      const temp = dx;
      dx = dy; 
      dy = temp; 
    }

    this.player.vx += dx * 0.15 * forceMultiplier;
    this.player.vy += dy * 0.15 * forceMultiplier;

    this.input.lastX = x;
    this.input.lastY = y;
  }

  handleEnd() {
    this.input.active = false;
  }

  getPos(e: any) {
    if (e.touches) {
      return { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
    return { x: e.clientX, y: e.clientY };
  }

  loop() {
    if (!this.running) return;
    if (this.paused) return; // Stop loop if paused

    this.update();
    this.draw();
    this.animationFrameId = requestAnimationFrame(this.loop.bind(this));
  }

  update() {
    const dt = 1/60;
    this.timeElapsed += dt;
    this.score = Math.floor(this.timeElapsed * 100);
    this.callbacks.onScoreUpdate(this.score);

    if (this.stage === 4) {
      this.hellModeTimer += dt;
      if (this.hellModeTimer > 10) { 
        this.hellModeTimer = 0;
        const modes: ControlMode[] = ["NORMAL", "INVERTED", "SWAP"];
        const nextMode = modes[Math.floor(Math.random() * modes.length)];
        
        if (nextMode !== this.controlMode) {
             this.controlMode = nextMode;
             this.callbacks.onModeChange(this.controlMode);
             Sound.playModeSwitch();
             this.createExplosion(this.width/2, this.height/2, "#9d00ff", 30, 20);
        }
      }
    }

    const maxTime = STAGE_LOGIC[this.stage].duration;
    if (this.timeElapsed >= maxTime) {
      this.running = false;
      this.callbacks.onTimeUp();
      return;
    }

    this.player.x += this.player.vx;
    this.player.y += this.player.vy;
    this.player.vx *= 0.92;
    this.player.vy *= 0.92;

    if (this.player.x < this.player.radius) { this.player.x = this.player.radius; this.player.vx *= -0.5; }
    if (this.player.x > this.width - this.player.radius) { this.player.x = this.width - this.player.radius; this.player.vx *= -0.5; }
    if (this.player.y < this.player.radius) { this.player.y = this.player.radius; this.player.vy *= -0.5; }
    if (this.player.y > this.height - this.player.radius) { this.player.y = this.height - this.player.radius; this.player.vy *= -0.5; }

    this.player.trail.push({ x: this.player.x, y: this.player.y, alpha: 1.0 });
    if (this.player.trail.length > 15) this.player.trail.shift();
    this.player.trail.forEach(t => t.alpha -= 0.08);

    const difficultyMultiplier = 1 + (this.timeElapsed / 40); 
    const spawnChance = 0.06 * difficultyMultiplier; 
    
    if (Math.random() < spawnChance && this.obstacles.length < 60) {
      const size = Math.random() * 25 + 10;
      const speed = Math.random() * 3 + 2;
      const angle = Math.random() * Math.PI * 2;
      
      let sx, sy;
      if (Math.random() < 0.5) {
        sx = Math.random() < 0.5 ? -50 : this.width + 50;
        sy = Math.random() * this.height;
      } else {
        sx = Math.random() * this.width;
        sy = Math.random() < 0.5 ? -50 : this.height + 50;
      }

      this.obstacles.push({
        x: sx,
        y: sy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: size,
        color: this.stage === 4 ? `hsl(${Math.random() * 360}, 70%, 60%)` : '#fff'
      });
    }

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.x += obs.vx;
      obs.y += obs.vy;

      if (obs.x < -100 || obs.x > this.width + 100 || obs.y < -100 || obs.y > this.height + 100) {
        this.obstacles.splice(i, 1);
        continue;
      }

      const dx = this.player.x - obs.x;
      const dy = this.player.y - obs.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Collision detection - No Safe Zone
      if (dist < this.player.radius + obs.radius - 2) {
        this.createExplosion(this.player.x, this.player.y, "#fff", 50);
        this.running = false;
        Sound.playCrash();
        this.callbacks.onGameOver(this.score, this.timeElapsed);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.04;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  createExplosion(x: number, y: number, color: string, count: number = 20, speedMult: number = 1) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 5 * speedMult;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1.0,
        color
      });
    }
  }

  draw() {
    this.ctx.fillStyle = 'rgba(5, 5, 8, 0.25)';
    this.ctx.fillRect(0, 0, this.width, this.height);

    this.ctx.globalCompositeOperation = 'lighter';

    this.ctx.beginPath();
    for (let i = 0; i < this.player.trail.length - 1; i++) {
      const p1 = this.player.trail[i];
      const p2 = this.player.trail[i+1];
      this.ctx.strokeStyle = `rgba(0, 210, 255, ${p1.alpha * 0.5})`;
      this.ctx.lineWidth = this.player.radius * (i / this.player.trail.length);
      this.ctx.lineTo(p2.x, p2.y);
      this.ctx.stroke();
      this.ctx.beginPath();
      this.ctx.moveTo(p2.x, p2.y);
    }

    const playerColor = MODE_COLORS[this.controlMode];
    
    const pGrad = this.ctx.createRadialGradient(this.player.x, this.player.y, 0, this.player.x, this.player.y, this.player.radius);
    pGrad.addColorStop(0, "#fff");
    pGrad.addColorStop(0.4, playerColor);
    pGrad.addColorStop(1, "rgba(0,0,0,0)");

    this.ctx.beginPath();
    this.ctx.arc(this.player.x, this.player.y, this.player.radius, 0, Math.PI * 2);
    this.ctx.fillStyle = pGrad;
    this.ctx.fill();

    this.ctx.fillStyle = "rgba(255,255,255,0.8)";
    this.ctx.beginPath();
    this.ctx.arc(this.player.x + this.player.vx * 3, this.player.y + this.player.vy * 3, 3, 0, Math.PI * 2);
    this.ctx.fill();

    this.obstacles.forEach(obs => {
      const grad = this.ctx.createRadialGradient(obs.x - obs.radius*0.3, obs.y - obs.radius*0.3, 0, obs.x, obs.y, obs.radius);
      grad.addColorStop(0, "#fff");
      grad.addColorStop(0.5, obs.color);
      grad.addColorStop(1, "rgba(0,0,0,0)");

      this.ctx.beginPath();
      this.ctx.arc(obs.x, obs.y, obs.radius, 0, Math.PI * 2);
      this.ctx.fillStyle = grad;
      this.ctx.fill();
    });

    this.particles.forEach(p => {
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
      this.ctx.fillStyle = p.color;
      this.ctx.globalAlpha = p.life;
      this.ctx.fill();
      this.ctx.globalAlpha = 1;
    });
    
    this.ctx.globalCompositeOperation = 'source-over';
  }
}

// --- React Components ---

const FlashWarning = ({ mode, lang }: { mode: ControlMode | null, lang: Language }) => {
    const [visible, setVisible] = useState(false);
    
    useEffect(() => {
        if (mode) {
            setVisible(true);
            const timer = setTimeout(() => setVisible(false), 2000);
            return () => clearTimeout(timer);
        }
    }, [mode]);

    if (!mode || !visible) return null;

    const config = TRANSLATIONS[lang].modes[mode];
    const color = MODE_COLORS[mode];

    return (
        <>
            {/* Screen Border Pulse */}
            <div className="absolute inset-0 pointer-events-none z-30 animate-pulse-border" style={{ '--color': color } as React.CSSProperties}></div>
            
            {/* Top Text Alert */}
            <div className="absolute top-24 left-0 w-full flex justify-center pointer-events-none z-40 animate-fade-in-out">
                 <div className="text-center opacity-80 backdrop-blur-sm bg-black/20 p-2 rounded">
                     <h1 className="text-3xl font-black italic tracking-widest" style={{ color: color }}>
                         {config.label}
                     </h1>
                     <p className="text-white text-sm font-bold uppercase tracking-[0.3em]">
                         {config.sub}
                     </p>
                 </div>
            </div>
        </>
    );
}

// LangToggle Component for Modals
const LangToggle = ({ lang, toggleLang }: { lang: Language, toggleLang: () => void }) => (
    <button 
        onClick={toggleLang}
        className="text-sm font-bold tracking-widest text-gray-500 hover:text-white transition-colors"
    >
        <span className={lang === 'CN' ? 'text-white' : ''}>CN</span> / <span className={lang === 'EN' ? 'text-white' : ''}>EN</span>
    </button>
);

const LegalModal = ({ onClose, lang }: { onClose: () => void, lang: Language }) => {
    const t = TRANSLATIONS[lang];
    const parseContent = (text: string) => {
        return text.split('\n').map((line, i) => {
            if (line.startsWith('**')) {
                // Main Headers
                return <h3 key={i} className="text-cyan-400 font-bold mt-6 mb-3 text-base tracking-widest uppercase border-b border-cyan-900/30 pb-1">{line.replace(/\*\*/g, '')}</h3>
            }
            if (line.startsWith('- **')) {
                 // Sub lists
                 const parts = line.replace('- **', '').split('**: ');
                 return <li key={i} className="ml-4 mb-2 text-gray-300 list-none flex gap-2">
                    <span className="text-cyan-500">›</span>
                    <span><strong className="text-white">{parts[0]}</strong>: {parts[1]}</span>
                 </li>
            }
            if (line.trim().startsWith('-')) {
                 // Standard bullets
                 return <li key={i} className="ml-4 mb-1 text-gray-400 list-none flex gap-2">
                    <span className="text-gray-600">›</span>
                    <span>{line.replace('-', '').trim()}</span>
                 </li>
            }
            if (line.trim() === "") return <br key={i}/>
            return <p key={i} className="text-gray-400 mb-1 leading-relaxed">{line}</p>
        })
    }
    
    return (
        <div className="absolute inset-0 bg-black/95 z-50 flex flex-col items-center justify-center p-6 animate-fade-in">
             <div className="w-full max-w-lg border border-white/20 rounded bg-gray-900/50 flex flex-col h-[70vh]">
                 <div className="p-4 border-b border-white/10 flex justify-between items-center bg-white/5">
                     <h2 className="text-lg font-bold tracking-widest text-white">{t.ui.legal.title}</h2>
                     <button onClick={onClose} className="text-gray-400 hover:text-white px-2">✕</button>
                 </div>
                 <div className="p-6 overflow-y-auto flex-1 font-mono text-sm leading-relaxed text-gray-300">
                     {parseContent(t.ui.legal.content)}
                     <div className="mt-8 pt-4 border-t border-dashed border-white/10 text-[10px] text-gray-600 text-center uppercase tracking-widest">
                         System Compliance Verified // {new Date().getFullYear()}
                     </div>
                 </div>
                 <div className="p-4 border-t border-white/10 flex justify-end bg-white/5">
                      <button 
                        onClick={onClose}
                        className="py-2 px-6 bg-white text-black font-bold rounded hover:bg-gray-200 text-sm tracking-wider"
                      >
                        {t.ui.close}
                      </button>
                 </div>
             </div>
        </div>
    );
}

const FAQModal = ({ onClose, lang }: { onClose: () => void, lang: Language }) => {
    const t = TRANSLATIONS[lang];
    return (
        <div className="absolute inset-0 bg-black/95 z-50 flex flex-col items-center justify-center p-6 animate-fade-in">
             <div className="w-full max-w-lg border border-white/20 rounded bg-gray-900/50 flex flex-col h-[70vh]">
                 <div className="p-4 border-b border-white/10 flex justify-between items-center bg-white/5">
                     <h2 className="text-lg font-bold tracking-widest text-white">{t.ui.faq}</h2>
                     <button onClick={onClose} className="text-gray-400 hover:text-white px-2">✕</button>
                 </div>
                 <div className="p-6 overflow-y-auto flex-1 space-y-6">
                     {t.ui.faqContent.map((item, i) => (
                         <div key={i} className="border-b border-white/5 pb-4 last:border-0">
                             <h3 className="text-cyan-400 font-bold mb-2 tracking-wide text-sm">Q: {item.q}</h3>
                             <p className="text-gray-300 text-sm leading-relaxed">A: {item.a}</p>
                         </div>
                     ))}
                 </div>
                 <div className="p-4 border-t border-white/10 flex justify-end bg-white/5">
                      <button 
                        onClick={onClose}
                        className="py-2 px-6 bg-white text-black font-bold rounded hover:bg-gray-200 text-sm tracking-wider"
                      >
                        {t.ui.close}
                      </button>
                 </div>
             </div>
        </div>
    );
}

const AchievementsModal = ({ stats, onClose, lang }: { stats: GameStats, onClose: () => void, lang: Language }) => {
    const t = TRANSLATIONS[lang];
    return (
        <div className="absolute inset-0 bg-black/95 z-50 flex flex-col items-center justify-center p-6 animate-fade-in overflow-y-auto">
            <div className="w-full max-w-md flex justify-between items-center mb-6">
                 <h2 className="text-3xl font-bold text-yellow-400 tracking-widest">{t.ui.achievements}</h2>
                 <button onClick={onClose} className="text-gray-400 hover:text-white px-2">✕</button>
            </div>
            
            <div className="w-full max-w-md space-y-4">
                {ACHIEVEMENTS_LOGIC.map(achLogic => {
                    const unlocked = achLogic.check(stats);
                    const achText = t.achievements[achLogic.id as keyof typeof t.achievements];
                    return (
                        <div key={achLogic.id} className={`p-4 border rounded-lg flex justify-between items-center ${unlocked ? 'border-yellow-500 bg-yellow-900/20' : 'border-gray-800 bg-gray-900 opacity-50'}`}>
                            <div>
                                <h3 className={`font-bold ${unlocked ? 'text-white' : 'text-gray-500'}`}>{achText.title}</h3>
                                <p className="text-xs text-gray-400">{achText.desc}</p>
                            </div>
                            {unlocked && <span className="text-2xl">🏆</span>}
                        </div>
                    )
                })}
            </div>
             <button 
              onClick={onClose}
              className="mt-8 py-3 px-8 border border-white/20 hover:bg-white/10 text-white rounded font-bold"
            >
              {t.ui.close}
            </button>
        </div>
    );
};

const ManualModal = ({ onClose, lang }: { onClose: () => void, lang: Language }) => {
    const t = TRANSLATIONS[lang];
    const [tab, setTab] = useState<'PROTOCOLS' | 'INTEL'>('PROTOCOLS');

    return (
        <div className="absolute inset-0 bg-black/95 z-50 flex flex-col items-center p-6 animate-fade-in overflow-y-auto">
            <div className="w-full max-w-md flex justify-between items-center mb-4">
                <h2 className="text-3xl font-bold text-cyan-400 tracking-widest uppercase">{t.ui.manual}</h2>
                <button onClick={onClose} className="text-gray-400 hover:text-white px-2">✕</button>
            </div>
            
            {/* Tabs */}
            <div className="flex gap-4 mb-6 border-b border-white/20 w-full max-w-md justify-center">
                <button 
                    onClick={() => setTab('PROTOCOLS')}
                    className={`pb-2 px-4 text-sm font-bold tracking-widest transition-colors ${tab === 'PROTOCOLS' ? 'text-white border-b-2 border-cyan-400' : 'text-gray-500 hover:text-gray-300'}`}
                >
                    {t.ui.protocols}
                </button>
                <button 
                    onClick={() => setTab('INTEL')}
                    className={`pb-2 px-4 text-sm font-bold tracking-widest transition-colors ${tab === 'INTEL' ? 'text-white border-b-2 border-cyan-400' : 'text-gray-500 hover:text-gray-300'}`}
                >
                    {t.ui.intel}
                </button>
            </div>

            <div className="w-full max-w-md space-y-6 flex-1">
                {tab === 'PROTOCOLS' && (
                    <div className="space-y-4 animate-fade-in">
                        <div className="p-4 border border-white/10 rounded bg-white/5">
                             {t.ui.howToPlay.map((line: string, i: number) => (
                                <p key={i} className={`mb-2 text-sm ${i === t.ui.howToPlay.length - 1 ? "text-yellow-500 font-bold mt-4" : "text-gray-300"}`}>{line}</p>
                            ))}
                        </div>
                        <div className="text-xs text-gray-500 text-center italic mt-8 border-t border-white/10 pt-4">
                            <p>SYSTEM VERSION 1.0.3 // EVASION_CORE</p>
                            <p className="mt-1">Designed by Orbit Evasion Studio</p>
                        </div>
                    </div>
                )}

                {tab === 'INTEL' && (
                    <div className="space-y-4 animate-fade-in">
                        {[1, 2, 3, 4].map((s) => {
                            const stageInfo = t.stages[s as Stage];
                            const config = STAGE_LOGIC[s as Stage];
                            return (
                                <div key={s} className="p-4 border border-white/10 rounded bg-white/5">
                                    <div className="flex justify-between items-center mb-1">
                                        <h3 className="font-bold text-lg" style={{ color: config.color }}>{stageInfo.name}</h3>
                                        <span className="text-[10px] font-mono px-1 py-0.5 rounded bg-white/10 text-gray-300 border border-white/10">
                                            {config.duration}s
                                        </span>
                                    </div>
                                    <div className="text-xs font-bold text-gray-400 mb-2 tracking-wider">[{stageInfo.tag}]</div>
                                    <p className="text-sm text-gray-300">{stageInfo.desc}</p>
                                </div>
                            )
                        })}
                    </div>
                )}
            </div>

            <button 
              onClick={onClose}
              className="mt-8 py-3 px-8 border border-white/20 hover:bg-white/10 text-white rounded font-bold"
            >
              {t.ui.close}
            </button>
        </div>
    );
};


const UIOverlay = ({ 
  gameState, 
  stage, 
  score, 
  time, 
  onStart, 
  onNextStage, 
  unlockedStage,
  flavorText,
  stats,
  showAchievements,
  toggleAchievements,
  activeControlMode,
  selectedStage,
  setSelectedStage,
  flashMode,
  onResume,
  onRestart,
  onQuit,
  onPause,
  lang,
  toggleLang,
  bgmOn,
  toggleBgm
}: any) => {

  const t = TRANSLATIONS[lang as Language];
  const [showManual, setShowManual] = useState(false);
  const [showLegal, setShowLegal] = useState(false);
  const [showFAQ, setShowFAQ] = useState(false);

  const MenuButton = ({ onClick, children, primary = false, disabled = false, active = false, className = "", fontSize = "text-lg" }: any) => (
    <button 
      onClick={onClick}
      disabled={disabled}
      className={`w-full mb-3 rounded-lg font-bold ${fontSize} tracking-widest transition-all transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed border
        ${primary 
          ? 'py-4 px-6 bg-white text-black border-transparent shadow-[0_0_20px_rgba(255,255,255,0.4)] hover:bg-gray-200' 
          : active 
             ? 'py-3 px-6 border-cyan-400 text-cyan-400 bg-cyan-900/20 shadow-[0_0_15px_rgba(34,211,238,0.3)]'
             : 'py-3 px-6 border-white/20 bg-black/50 text-gray-400 hover:text-white hover:bg-white/10 hover:border-white/50'
        } ${className}`}
    >
      {children}
    </button>
  );

  if (showAchievements) {
      return <AchievementsModal stats={stats} onClose={toggleAchievements} lang={lang} />;
  }
  
  if (showManual) {
      return <ManualModal onClose={() => setShowManual(false)} lang={lang} />;
  }

  if (showLegal) {
      return <LegalModal onClose={() => setShowLegal(false)} lang={lang} />;
  }

  if (showFAQ) {
      return <FAQModal onClose={() => setShowFAQ(false)} lang={lang} />;
  }

  // --- PAUSE MENU ---
  if (gameState === "PAUSED") {
      return (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-md p-8 text-center z-50 animate-fade-in">
            <h2 className="text-4xl font-bold text-white mb-8 tracking-widest">{t.ui.paused}</h2>
            <div className="w-full max-w-sm">
                <MenuButton primary onClick={onResume}>{t.ui.resume}</MenuButton>
                <MenuButton onClick={onRestart}>{t.ui.restart}</MenuButton>
                <MenuButton onClick={onQuit}>{t.ui.quit}</MenuButton>
            </div>
        </div>
      );
  }

  // --- PLAYING STATE ---
  if (gameState === "PLAYING") {
    const progress = Math.min(100, (time / STAGE_LOGIC[stage as Stage].duration) * 100);
    const modeInfo = t.modes[activeControlMode as ControlMode];
    const modeColor = MODE_COLORS[activeControlMode as ControlMode];
    const stageName = t.stages[stage as Stage].name;

    return (
      <>
        {/* Flash Warning Overlay */}
        <FlashWarning mode={flashMode} lang={lang} />

        {/* Top HUD */}
        <div className="absolute top-0 left-0 w-full p-6 flex justify-between items-start pointer-events-none text-white select-none z-30">
          <div>
            <h1 className="text-4xl font-bold tracking-widest leading-none text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">{score.toString().padStart(5, '0')}</h1>
            
            {/* Design Spec Update: Tactical Micro-HUD Style for Stage Display */}
            <p className="text-xs font-bold mt-2 tracking-[0.3em] text-cyan-400/80 uppercase">
                {t.ui.stagePrefix} {stage.toString().padStart(2, '0')} // {stageName}
            </p>
          </div>
          
          <div className="flex gap-4 items-center pointer-events-auto">
             {/* Pause Button */}
             <button 
                onClick={onPause}
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 flex items-center justify-center backdrop-blur-sm transition-colors"
             >
                 <svg width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                    <path d="M5.5 3.5A1.5 1.5 0 0 1 7 5v6a1.5 1.5 0 0 1-3 0V5a1.5 1.5 0 0 1 1.5-1.5zm5 0A1.5 1.5 0 0 1 12 5v6a1.5 1.5 0 0 1-3 0V5a1.5 1.5 0 0 1 1.5-1.5z"/>
                 </svg>
             </button>

             {/* Time Circle */}
             <div className="w-16 h-16 rounded-full border-4 border-gray-800 flex items-center justify-center relative">
                <svg className="absolute w-full h-full transform -rotate-90 pointer-events-none">
                <circle cx="32" cy="32" r="28" stroke="currentColor" strokeWidth="4" fill="transparent" className="text-gray-800" />
                <circle cx="32" cy="32" r="28" stroke={STAGE_LOGIC[stage as Stage].color} strokeWidth="4" fill="transparent" 
                        strokeDasharray={175} strokeDashoffset={175 - (175 * progress) / 100} />
                </svg>
                <span className="text-lg font-bold">{Math.floor(Math.max(0, STAGE_LOGIC[stage as Stage].duration - time))}</span>
             </div>
          </div>
        </div>

        {/* Bottom Status HUD */}
        <div className="absolute bottom-10 left-0 w-full flex justify-center pointer-events-none z-30">
            <div className="bg-black/40 backdrop-blur-md border border-white/10 px-6 py-2 rounded-full flex items-center gap-3">
                <div className="w-3 h-3 rounded-full animate-pulse" style={{ backgroundColor: modeColor, boxShadow: `0 0 10px ${modeColor}` }}></div>
                <div className="text-center">
                    <div className="text-xs font-bold tracking-[0.2em] text-gray-400">{t.ui.controlSystem}</div>
                    <div className="text-sm font-bold tracking-widest" style={{ color: modeColor }}>{modeInfo.label}</div>
                </div>
            </div>
        </div>
      </>
    );
  }

  // --- MENU STATE ---
  if (gameState === "MENU") {
    const isLocked = selectedStage > unlockedStage;
    const stageLogic = STAGE_LOGIC[selectedStage as Stage];
    const stageText = t.stages[selectedStage as Stage];
    
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm p-4 text-center animate-fade-in z-50 overflow-hidden">
        
        {/* Holographic Grid Background */}
        <div className="absolute inset-0 pointer-events-none z-0 opacity-[0.03]" 
             style={{ 
                 backgroundImage: `linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)`,
                 backgroundSize: '40px 40px'
             }}>
        </div>

        {/* Top Controls */}
        <div className="absolute top-6 right-6 flex items-center text-sm font-bold tracking-widest text-gray-500 z-10">
             <LangToggle lang={lang} toggleLang={toggleLang} />
        </div>


        <h1 className="relative z-10 text-5xl font-bold mb-2 text-transparent bg-clip-text bg-gradient-to-b from-white to-gray-500 font-sans tracking-wide mt-8">
          {t.ui.title}
        </h1>
        <p className="relative z-10 text-gray-400 mb-6 text-xs tracking-[0.3em] uppercase">{t.ui.subtitle}</p>
        
        {/* Stage Selector Card (More Compact) */}
        <div className="relative z-10 w-full max-w-sm mb-6">
             <div className="flex items-center justify-between mb-4">
                 <button 
                    onClick={() => setSelectedStage(Math.max(1, selectedStage - 1))}
                    disabled={selectedStage <= 1}
                    className="p-4 text-white hover:text-cyan-400 disabled:opacity-20 transition-colors"
                 >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6"/></svg>
                 </button>

                 <div className="flex-1 px-2">
                     <div className={`border p-6 rounded-xl transition-all duration-300 flex flex-col items-center justify-center min-h-[140px] relative overflow-hidden backdrop-blur-sm ${isLocked ? 'border-gray-800 bg-gray-900/40' : 'border-white/20 bg-white/5 shadow-[0_0_30px_rgba(0,0,0,0.5)]'}`}>
                        
                        {/* Lock Icon - subtle */}
                        {isLocked && (
                            <div className="absolute top-3 right-3 text-gray-700">
                                 <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                            </div>
                        )}

                        {/* Main Content */}
                        <h2 className={`text-2xl font-bold mb-2 tracking-widest text-center transition-all ${isLocked ? 'blur-[1px]' : ''}`} 
                            style={{ 
                                color: isLocked ? '#374151' : stageLogic.color, 
                                textShadow: isLocked ? 'none' : `0 0 15px ${stageLogic.color}80`
                            }}>
                            {stageText.name}
                        </h2>

                        <div className={`px-2 py-0.5 rounded-full border text-[9px] font-bold tracking-[0.2em] uppercase transition-all ${isLocked ? 'blur-[0.5px]' : ''}`} 
                             style={{ 
                                 borderColor: isLocked ? '#374151' : stageLogic.color, 
                                 color: isLocked ? '#374151' : stageLogic.color, 
                                 backgroundColor: isLocked ? 'transparent' : `${stageLogic.color}15` 
                             }}>
                            [{stageText.tag}]
                        </div>
                     </div>
                 </div>

                 <button 
                    onClick={() => setSelectedStage(Math.min(4, selectedStage + 1))}
                    disabled={selectedStage >= 4}
                    className="p-4 text-white hover:text-cyan-400 disabled:opacity-20 transition-colors"
                 >
                     <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6"/></svg>
                 </button>
             </div>

             <div className="flex justify-center gap-2 mb-4">
                 {[1,2,3,4].map(i => (
                     <div key={i} className={`w-1.5 h-1.5 rounded-full transition-colors ${i === selectedStage ? 'bg-white' : 'bg-gray-800'}`} />
                 ))}
             </div>
        </div>
        
        <div className="relative z-10 w-full max-w-sm space-y-3">
          <MenuButton primary disabled={isLocked} onClick={() => onStart(selectedStage)}>
            {isLocked ? t.ui.locked : t.ui.start}
          </MenuButton>

          {/* BGM Button - Refined with Icon and Outline Style */}
          <MenuButton active={bgmOn} onClick={toggleBgm} fontSize="text-sm" className="flex items-center justify-center gap-3">
             {bgmOn ? (
                 <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                     <path d="M11 5L6 9H2v6h4l5 4V5zM19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/>
                 </svg>
             ) : (
                 <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                     <path d="M11 5L6 9H2v6h4l5 4V5zM23 9l-6 6m0-6l6 6"/>
                 </svg>
             )}
             <span>{bgmOn ? t.ui.bgmOn : t.ui.bgmOff}</span>
          </MenuButton>
          
          <div className="flex gap-3">
            <button onClick={() => setShowManual(true)} className="flex-1 py-3 border border-white/20 bg-black/50 text-cyan-400 hover:bg-white/10 rounded font-bold tracking-widest text-sm flex items-center justify-center gap-2 transition-all hover:border-cyan-400/50">
                 <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25"/></svg>
                 {t.ui.manual}
            </button>
            <button onClick={toggleAchievements} className="flex-1 py-3 border border-white/20 bg-black/50 text-yellow-400 hover:bg-white/10 rounded font-bold tracking-widest text-sm flex items-center justify-center gap-2 transition-all hover:border-yellow-400/50">
                 <span>🏆</span>
                 {t.ui.achievements}
            </button>
          </div>
        </div>

        {/* Footer Area (Compact Row) */}
        <div className="absolute bottom-6 left-0 w-full text-center space-y-3 z-10">
            <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-[10px] text-gray-500 font-bold tracking-widest uppercase px-8">
                <span className="text-gray-500">{t.ui.icp}</span>
                <span className="text-gray-700">|</span>
                <button onClick={() => setShowFAQ(true)} className="hover:text-cyan-400 transition-colors whitespace-nowrap">{t.ui.faq}</button>
                <span className="text-gray-700">|</span>
                <button onClick={() => setShowLegal(true)} className="hover:text-white transition-colors whitespace-nowrap">{t.ui.disclaimer}</button>
                <span className="text-gray-700">|</span>
                <button onClick={() => alert('Coming Soon to iOS and Android.')} className="hover:text-cyan-400 transition-colors whitespace-nowrap">{t.ui.morePlatforms}</button>
            </div>
            
            <div className="text-[9px] text-gray-500 font-mono">
                {t.ui.copyright}
            </div>
        </div>
      </div>
    );
  }

  // --- GAME OVER & CLEAR STATES ---
  if (gameState === "GAME_OVER") {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-900/20 backdrop-blur-md p-8 text-center animate-bounce-in z-50">
        <h2 className="text-5xl font-bold text-red-500 mb-2">{t.ui.crash}</h2>
        <p className="text-white text-xl mb-8 italic opacity-80">"{flavorText}"</p>
        
        <div className="mb-8">
          <div className="text-sm text-gray-400 uppercase tracking-widest">{t.ui.score}</div>
          <div className="text-4xl font-mono">{score}</div>
        </div>

        <div className="w-full max-w-sm">
          <MenuButton primary onClick={() => onStart(stage)}>{t.ui.replay}</MenuButton>
          <MenuButton onClick={() => {
              setSelectedStage(stage); // Go back to menu with current stage selected
              onNextStage("MENU"); // Special signal to just go to menu
          }}>{t.ui.quit}</MenuButton>
        </div>
      </div>
    );
  }

  if (gameState === "STAGE_CLEAR") {
    const nextStageText = t.stages[(stage + 1) as Stage];
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center bg-blue-900/20 backdrop-blur-md p-8 text-center z-50">
        <h2 className="text-4xl font-bold text-blue-400 mb-2">{t.ui.stageComplete}</h2>
        <p className="text-white text-xl mb-8 italic opacity-80">"{flavorText}"</p>
        
        <div className="bg-black/40 p-6 rounded-xl border border-white/10 mb-8 w-full max-w-sm">
          <div className="text-left text-sm text-gray-400 mb-2">{t.ui.next} {stage + 1}</div>
          <div className="text-left text-xl font-bold text-white">{nextStageText.name}</div>
          <div className="text-left text-sm text-gray-300 mt-1">{nextStageText.desc}</div>
        </div>

        <div className="w-full max-w-sm">
          <MenuButton primary onClick={onNextStage}>{t.ui.continue}</MenuButton>
          <MenuButton onClick={() => onStart(stage)}>{t.ui.replay}</MenuButton>
        </div>
      </div>
    );
  }
  
  if (gameState === "VICTORY") {
    return (
       <div className="absolute inset-0 flex flex-col items-center justify-center bg-purple-900/30 backdrop-blur-lg p-8 text-center z-50">
        <h2 className="text-6xl font-bold text-purple-400 mb-4">{t.ui.legend}</h2>
        <p className="text-white text-xl mb-12 italic">"{flavorText}"</p>
        <div className="text-2xl mb-8">{t.ui.finalScore}: {score}</div>
        <MenuButton primary onClick={() => onStart(1)}>{t.ui.playAgain}</MenuButton>
       </div>
    )
  }

  return null;
};

// --- App Component ---

const App = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);

  // Persisted State
  const [stats, setStats] = useState<GameStats>(() => {
    try {
      const saved = localStorage.getItem('orbit_stats');
      return saved ? JSON.parse(saved) : { totalDeaths: 0, maxStage: 1, hellModeTime: 0, totalPlayTime: 0 };
    } catch {
      return { totalDeaths: 0, maxStage: 1, hellModeTime: 0, totalPlayTime: 0 };
    }
  });

  // UI/Game State
  const [gameState, setGameState] = useState<GameState>("MENU");
  const [stage, setStage] = useState<Stage>(1);
  const [selectedStage, setSelectedStage] = useState<number>(1);
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(0);
  const [activeControlMode, setActiveControlMode] = useState<ControlMode>("NORMAL");
  const [flashMode, setFlashMode] = useState<ControlMode | null>(null);
  const [flavorText, setFlavorText] = useState("");
  const [showAchievements, setShowAchievements] = useState(false);
  const [achievementNotification, setAchievementNotification] = useState<string | null>(null);

  // Settings
  const [lang, setLang] = useState<Language>("CN");
  const [bgmOn, setBgmOn] = useState(false);

  // Refs for callbacks to avoid re-creating GameEngine
  const stageRef = useRef<Stage>(stage);
  const langRef = useRef<Language>(lang);

  useEffect(() => { stageRef.current = stage; }, [stage]);
  useEffect(() => { langRef.current = lang; }, [lang]);

  useEffect(() => {
    localStorage.setItem('orbit_stats', JSON.stringify(stats));
  }, [stats]);

  useEffect(() => {
    if (bgmOn && gameState === "PLAYING") {
      BGM.start();
    } else {
      BGM.stop();
    }
  }, [bgmOn, gameState]);

  const checkAchievements = useCallback((currentStats: GameStats) => {
      ACHIEVEMENTS_LOGIC.forEach(ach => {
          const isUnlockedAlready = localStorage.getItem(`ach_${ach.id}`);
          if (!isUnlockedAlready && ach.check(currentStats)) {
              localStorage.setItem(`ach_${ach.id}`, 'true');
              Sound.playUnlock();
              setAchievementNotification(ach.id);
              setTimeout(() => setAchievementNotification(null), 4000); // Show for 4s
          }
      });
  }, []);

  const handleGameOver = useCallback((finalScore: number, finalTime: number) => {
    setGameState("GAME_OVER");

    // Use Refs
    const currentStage = stageRef.current;
    const currentLang = langRef.current;

    setStats(prev => {
      const newStats = { ...prev };
      newStats.totalDeaths += 1;
      newStats.totalPlayTime += finalTime;
      if (currentStage === 4) {
        newStats.hellModeTime = Math.max(newStats.hellModeTime, finalTime);
      }
      checkAchievements(newStats);
      return newStats;
    });

    const t = TRANSLATIONS[currentLang];
    let flavor = "";
    if (finalTime < 10) flavor = t.flavor.earlyDeath[Math.floor(Math.random() * t.flavor.earlyDeath.length)];
    else flavor = t.flavor.midGameDeath[Math.floor(Math.random() * t.flavor.midGameDeath.length)];
    setFlavorText(flavor);
  }, [checkAchievements]); // Removed stage/lang from dependencies

  const handleTimeUp = useCallback(() => {
    const currentStage = stageRef.current;
    const currentLang = langRef.current;

    if (currentStage === 4) {
      setGameState("VICTORY");
      Sound.playLevelClear();
      setFlavorText(TRANSLATIONS[currentLang].flavor.victory[Math.floor(Math.random() * TRANSLATIONS[currentLang].flavor.victory.length)]);
      setStats(s => {
          const ns = { ...s, maxStage: 5 };
          checkAchievements(ns);
          return ns;
      });
    } else {
      setGameState("STAGE_CLEAR");
      Sound.playLevelClear();
      setFlavorText(TRANSLATIONS[currentLang].flavor.stageClear[Math.floor(Math.random() * TRANSLATIONS[currentLang].flavor.stageClear.length)]);
      setStats(s => {
          const ns = { ...s, maxStage: Math.max(s.maxStage, currentStage + 1) };
          checkAchievements(ns);
          return ns;
      });
    }
  }, [checkAchievements]); // Removed stage/lang from dependencies

  const handleScoreUpdate = useCallback((newScore: number) => {
    setScore(newScore);
    setTime(newScore / 100);
  }, []);

  const handleModeChange = useCallback((mode: ControlMode) => {
    setActiveControlMode(mode);
    setFlashMode(mode);
  }, []);

  useEffect(() => {
    if (!canvasRef.current) return;

    // This effect should now only run ONCE on mount (and unmount) because dependencies are stable
    engineRef.current = new GameEngine(canvasRef.current, {
      onGameOver: handleGameOver,
      onTimeUp: handleTimeUp,
      onScoreUpdate: handleScoreUpdate,
      onModeChange: handleModeChange
    });

    return () => {
      engineRef.current?.destroy();
    };
  }, [handleGameOver, handleTimeUp, handleScoreUpdate, handleModeChange]);

  const startGame = (s: Stage) => {
    setStage(s);
    setScore(0);
    setTime(0);
    setGameState("PLAYING");
    setFlashMode(null);
    // start() calls callbacks.onModeChange immediately.
    // If handleModeChange is stable, this is fine.
    engineRef.current?.start(s);
  };

  const nextStage = (override: any) => {
    if (override === "MENU") {
      setGameState("MENU");
      return;
    }
    const next = (stage + 1) as Stage;
    if (next <= 4) {
      startGame(next);
    }
  };

  return (
    <div className="relative w-full h-full bg-black overflow-hidden touch-none select-none font-sans text-white">
      <canvas ref={canvasRef} className="block w-full h-full" />
      <UIOverlay
        gameState={gameState}
        stage={stage}
        score={score}
        time={time}
        onStart={startGame}
        onNextStage={nextStage}
        unlockedStage={stats.maxStage}
        flavorText={flavorText}
        stats={stats}
        showAchievements={showAchievements}
        toggleAchievements={() => setShowAchievements(!showAchievements)}
        activeControlMode={activeControlMode}
        selectedStage={selectedStage}
        setSelectedStage={setSelectedStage}
        flashMode={flashMode}
        onResume={() => {
          setGameState("PLAYING");
          engineRef.current?.resume();
        }}
        onRestart={() => {
          startGame(stage);
        }}
        onQuit={() => {
          setGameState("MENU");
          engineRef.current?.stop();
        }}
        onPause={() => {
          setGameState("PAUSED");
          engineRef.current?.pause();
        }}
        lang={lang}
        toggleLang={() => setLang(l => l === 'EN' ? 'CN' : 'EN')}
        bgmOn={bgmOn}
        toggleBgm={() => setBgmOn(b => !b)}
      />

       {/* Design Spec Update: Floating Cyber-Badge for Achievements */}
       {achievementNotification && (
          <div className="absolute top-8 left-1/2 -translate-x-1/2 z-[100] pointer-events-none animate-slide-down-bounce">
              <div className="relative overflow-hidden bg-black/60 backdrop-blur-xl border border-yellow-500/50 rounded-lg shadow-[0_0_30px_rgba(234,179,8,0.3)] px-6 py-4 flex items-center gap-4 min-w-[280px]">
                  
                  {/* Glowing Corner Accents */}
                  <div className="absolute -top-2 -left-2 w-4 h-4 border-t-2 border-l-2 border-yellow-400 rounded-tl-lg"></div>
                  <div className="absolute -bottom-2 -right-2 w-4 h-4 border-b-2 border-r-2 border-yellow-400 rounded-br-lg"></div>

                  {/* Icon with Ring */}
                  <div className="relative flex-shrink-0">
                      <div className="w-10 h-10 rounded-full border-2 border-yellow-400 flex items-center justify-center bg-yellow-900/30">
                          <span className="text-xl">🏆</span>
                      </div>
                      <div className="absolute inset-0 rounded-full border border-white/50 animate-ping opacity-50"></div>
                  </div>

                  {/* Text */}
                  <div className="flex-1">
                      <div className="text-[10px] font-black tracking-[0.2em] text-yellow-400 uppercase mb-0.5">
                          {TRANSLATIONS[lang].ui.achievementUnlocked}
                      </div>
                      <div className="text-lg font-bold text-white tracking-wide">
                          {TRANSLATIONS[lang].achievements[achievementNotification as keyof typeof TRANSLATIONS['CN']['achievements']].title}
                      </div>
                  </div>

                  {/* Shine Effect */}
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent translate-x-[-100%] animate-shine pointer-events-none"></div>
              </div>
          </div>
      )}

      <style>{`
              @keyframes pulse-border {
                  0% { box-shadow: inset 0 0 0 0px var(--color); }
                  50% { box-shadow: inset 0 0 50px 10px var(--color); }
                  100% { box-shadow: inset 0 0 0 0px var(--color); }
              }
              .animate-pulse-border {
                  animation: pulse-border 0.5s ease-out;
              }
              @keyframes fade-in-out {
                  0% { opacity: 0; transform: scale(1.5); }
                  20% { opacity: 1; transform: scale(1); }
                  80% { opacity: 1; transform: scale(1); }
                  100% { opacity: 0; transform: scale(0.9); }
              }
              .animate-fade-in-out {
                  animation: fade-in-out 2s forwards;
              }
               @keyframes fade-in {
                  from { opacity: 0; }
                  to { opacity: 1; }
              }
              .animate-fade-in {
                  animation: fade-in 0.3s ease-out;
              }
              @keyframes bounce-in {
                  0% { opacity: 0; transform: scale(0.8); }
                  50% { opacity: 1; transform: scale(1.05); }
                  100% { opacity: 1; transform: scale(1); }
              }
              .animate-bounce-in {
                  animation: bounce-in 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
              }
              
              /* Badge Animations */
              @keyframes slide-down-bounce {
                  0% { transform: translate(-50%, -200%); opacity: 0; }
                  60% { transform: translate(-50%, 10%); opacity: 1; }
                  80% { transform: translate(-50%, -5%); }
                  100% { transform: translate(-50%, 0); }
              }
              .animate-slide-down-bounce {
                  animation: slide-down-bounce 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
              }
              @keyframes shine {
                  0% { transform: translateX(-100%); }
                  100% { transform: translateX(100%); }
              }
              .animate-shine {
                  animation: shine 1.5s ease-in-out infinite;
              }
          `}</style>
    </div>
  );
};

const root = createRoot(document.getElementById("root")!);
root.render(<App />);