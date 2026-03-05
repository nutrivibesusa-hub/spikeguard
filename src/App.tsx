import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { 
  Home,
  ScanBarcode,
  Activity,
  Brain,
  User,
  ChevronRight,
  ChevronLeft,
  Droplets,
  Flame,
  Shield,
  Clock,
  Star,
  Camera,
  Plus,
  Crown,
  Check,
  Search,
  X,
  Bell,
  Settings,
  Zap,
  Trophy,
  Coffee as FoodIcon,
  Heart,
  Share2,
  ArrowRight,
  CheckCircle2,
  TrendingUp,
  AlertCircle,
  Info,
  Upload,
  Scale,
  ArrowUpRight,
  LayoutDashboard,
  Lightbulb,
  Copy,
  History
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useFoodStore, ScanResult, OnboardingData } from './stores/foodStore';
import { FOOD_DATABASE, Food } from './data/foods';
import { analyzeFoodPhoto, lookupBarcode } from './services/foodApiService';
import { normalizeFoodToScanResult } from './utils/normalizeFood';
import { useBarcodeScanner } from './hooks/useBarcodeScanner';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

const queryClient = new QueryClient();

// --- Utils ---
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Constants ---
const COLORS = {
  background: '#0A0E17',
  card: '#131926',
  cardHover: '#1A2235',
  accent: '#00E5A0',
  warning: '#FFB020',
  danger: '#FF4757',
  blue: '#3B82F6',
  purple: '#A855F7',
  textPrimary: '#F0F4F8',
  textMuted: '#7A8BA7',
  textDim: '#4A5568',
  border: 'rgba(255,255,255,0.06)',
  glass: 'rgba(19,25,38,0.85)',
};

const GLUCOSE_HISTORY = [92, 105, 118, 135, 128, 110, 95, 88, 102, 115, 108, 97, 92, 98, 105, 112, 120, 115, 108, 102, 95, 90, 88, 95];
const WEEKLY_AVG = [98, 105, 112, 108, 102, 110, 95];

const DEMO_FOODS = [
  { name: 'Grilled Chicken Salad', cal: 320, carbs: 12, sugar: 4, fiber: 6, protein: 38, fat: 14, gi: 25, gl: 3, spike: '+18', spikeVal: 18, time: '45 min', icon: '🥗', risk: 'low' },
  { name: 'White Rice (1 cup)', cal: 206, carbs: 45, sugar: 0, fiber: 1, protein: 4, fat: 0, gi: 73, gl: 33, spike: '+52', spikeVal: 52, time: '30 min', icon: '🍚', risk: 'high' },
  { name: 'Apple (medium)', cal: 95, carbs: 25, sugar: 19, fiber: 4, protein: 0, fat: 0, gi: 36, gl: 6, spike: '+22', spikeVal: 22, time: '45 min', icon: '🍎', risk: 'low' },
  { name: 'Whole Wheat Pasta', cal: 174, carbs: 37, sugar: 1, fiber: 6, protein: 7, fat: 1, gi: 48, gl: 18, spike: '+35', spikeVal: 35, time: '45 min', icon: '🍝', risk: 'medium' },
  { name: 'Greek Yogurt', cal: 130, carbs: 6, sugar: 5, fiber: 0, protein: 17, fat: 4, gi: 11, gl: 1, spike: '+8', spikeVal: 8, time: '60 min', icon: '🥛', risk: 'low' },
  { name: 'Banana', cal: 105, carbs: 27, sugar: 14, fiber: 3, protein: 1, fat: 0, gi: 51, gl: 13, spike: '+32', spikeVal: 32, time: '30 min', icon: '🍌', risk: 'medium' },
  { name: 'Chocolate Cake', cal: 352, carbs: 51, sugar: 36, fiber: 2, protein: 5, fat: 15, gi: 87, gl: 44, spike: '+68', spikeVal: 68, time: '30 min', icon: '🍰', risk: 'high' },
  { name: 'Oatmeal', cal: 154, carbs: 27, sugar: 1, fiber: 4, protein: 5, fat: 3, gi: 55, gl: 15, spike: '+28', spikeVal: 28, time: '45 min', icon: '🥣', risk: 'medium' },
];

const AI_INSIGHTS = [
  { title: 'Morning Pattern', body: 'Your glucose spikes 40% less when you eat protein before carbs at breakfast. Try eggs before toast.', icon: '🌅', color: COLORS.accent },
  { title: 'Post-Lunch Alert', body: 'Your 12-2PM readings average 138 mg/dL. Adding a 10-min walk after lunch could reduce spikes by ~25%.', icon: '🚶', color: COLORS.warning },
  { title: 'Sleep Impact', body: 'On nights with 7+ hours sleep, your fasting glucose is 12 mg/dL lower. Prioritize sleep consistency.', icon: '🌙', color: COLORS.purple },
  { title: 'Fiber Boost', body: 'Days with 25g+ fiber show 30% fewer glucose spikes. Your average is 18g — try chia seeds or lentils.', icon: '🌿', color: COLORS.accent },
];

// --- Reusable UI Components ---

function GlucoseRing({ value, max = 200, size = 140, strokeW = 10 }: { value: number, max?: number, size?: number, strokeW?: number }) {
  const radius = (size - strokeW) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(value, max) / max) * circumference;
  
  const getColor = (v: number) => {
    if (v < 70) return COLORS.blue;
    if (v < 100) return COLORS.accent;
    if (v < 140) return COLORS.warning;
    return COLORS.danger;
  };

  const color = getColor(value);

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="transform -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="rgba(255,255,255,0.05)"
          strokeWidth={strokeW}
          fill="none"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeW}
          fill="none"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1, ease: "easeOut" }}
          strokeLinecap="round"
          style={{ filter: `drop-shadow(0 0 8px ${color}44)` }}
        />
      </svg>
      <div className="absolute flex flex-col items-center justify-center">
        <span className="text-3xl font-mono font-bold text-white leading-none">{value}</span>
        <span className="text-[10px] font-bold text-text-muted uppercase tracking-widest mt-1">mg/dL</span>
      </div>
    </div>
  );
}

function Sparkline({ data, color, w = 100, h = 32 }: { data: number[], color: string, w?: number, h?: number }) {
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const points = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - ((v - min) / range) * h;
    return `${x},${y}`;
  }).join(' ');

  const lastX = w;
  const lastY = h - ((data[data.length - 1] - min) / range) * h;

  return (
    <svg width={w} height={h} className="overflow-visible">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
      <circle cx={lastX} cy={lastY} r="3" fill={color} className="animate-pulse" />
    </svg>
  );
}

function ProgressBar({ value, max, color, height = 6 }: { value: number, max: number, color: string, height?: number }) {
  const percentage = Math.min(100, (value / max) * 100);
  return (
    <div className="w-full bg-white/5 rounded-full overflow-hidden" style={{ height }}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${percentage}%` }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="h-full rounded-full"
        style={{ 
          backgroundColor: color,
          boxShadow: `0 0 12px ${color}66`
        }}
      />
    </div>
  );
}

function Card({ children, className, onClick }: { children: React.ReactNode, className?: string, onClick?: () => void }) {
  return (
    <div 
      onClick={onClick}
      className={cn(
        "bg-card border border-border-dim rounded-3xl p-5 transition-all",
        onClick && "cursor-pointer hover:bg-card-hover active:scale-[0.98]",
        className
      )}
    >
      {children}
    </div>
  );
}

function Badge({ children, variant = 'accent', className }: { children: React.ReactNode, variant?: string, className?: string }) {
  const getColors = () => {
    switch (variant) {
      case 'accent': return { bg: 'bg-accent/10', text: 'text-accent' };
      case 'warning': return { bg: 'bg-warning/10', text: 'text-warning' };
      case 'danger': return { bg: 'bg-danger/10', text: 'text-danger' };
      case 'blue': return { bg: 'bg-blue/10', text: 'text-blue' };
      case 'purple': return { bg: 'bg-purple/10', text: 'text-purple' };
      default: return { bg: 'bg-white/10', text: 'text-white' };
    }
  };
  const colors = getColors();
  return (
    <span className={cn("px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest", colors.bg, colors.text, className)}>
      {children}
    </span>
  );
}

function GlucoseCurve({ curve, minutes, peakValue, color }: { curve: number[], minutes: number | number[], peakValue: number, color: string }) {
  const width = 300;
  const height = 100;
  const maxVal = Math.max(...curve, 180);
  const minVal = Math.min(...curve, 70);
  const range = maxVal - minVal || 1;
  
  const points = curve.map((v, i) => {
    const x = (i / (curve.length - 1)) * width;
    const y = height - ((v - minVal) / range) * height;
    return `${x},${y}`;
  }).join(' ');

  return (
    <div className="relative h-32 w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible">
        <path 
          d={`M ${points}`} 
          fill="none" 
          stroke={color} 
          strokeWidth="3" 
          strokeLinecap="round" 
          strokeLinejoin="round" 
        />
        <path 
          d={`M ${points} L ${width},${height} L 0,${height} Z`} 
          fill={`url(#gradient-${color.replace('#', '')})`} 
          opacity="0.2" 
        />
        <defs>
          <linearGradient id={`gradient-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} />
            <stop offset="100%" stopColor="transparent" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute top-0 right-0 text-xs font-bold" style={{ color }}>
        {peakValue} mg/dL
      </div>
    </div>
  );
}

function MacroCard({ label, value, unit, icon: Icon, color }: { label: string, value: number | string, unit: string, icon: any, color: string }) {
  return (
    <div className="bg-white/5 border border-border-dim rounded-2xl p-3 flex flex-col items-center justify-center space-y-1">
      <Icon className={cn("w-4 h-4", color)} />
      <div className="text-white font-bold text-sm">{value}{unit}</div>
      <div className="text-text-muted text-[8px] uppercase font-bold tracking-wider">{label}</div>
    </div>
  );
}

// --- Onboarding Screen ---

function OnboardingScreen({ onComplete }: { onComplete: (data: OnboardingData) => void }) {
  const [slide, setSlide] = useState(0);
  
  const slides = [
    {
      title: "Guard Against Spikes",
      desc: "Predicts how every food affects blood sugar before eating",
      emoji: "🛡️",
      color: COLORS.accent
    },
    {
      title: "Scan Any Food",
      desc: "Photo scan or barcode — glucose predictions + AI recs",
      emoji: "📸",
      color: COLORS.blue
    },
    {
      title: "Track Your Glucose",
      desc: "CGM integration or manual logging — trends + AI insights",
      emoji: "📊",
      color: COLORS.purple
    },
    {
      title: "Reach Your Goals",
      desc: "For diabetic, pre-diabetic, or health-conscious users",
      emoji: "🏆",
      color: COLORS.warning
    }
  ];

  const complete = () => {
    onComplete({
      condition: 'General Health',
      challenge: 'Glucose Spikes',
      goal: 'Metabolic Balance'
    });
  };

  const next = () => {
    if (slide < slides.length - 1) setSlide(slide + 1);
    else complete();
  };

  return (
    <div className="fixed inset-0 z-[500] bg-background flex flex-col p-8">
      <div className="flex-1 flex flex-col items-center justify-center space-y-12">
        <motion.div
          key={slide}
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="w-32 h-32 rounded-full flex items-center justify-center text-6xl"
          style={{ backgroundColor: `${slides[slide].color}22` }}
        >
          {slides[slide].emoji}
        </motion.div>
        
        <div className="text-center space-y-4">
          <motion.h2 
            key={`t-${slide}`}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="text-4xl font-display font-bold text-white"
          >
            {slides[slide].title}
          </motion.h2>
          <motion.p 
            key={`d-${slide}`}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="text-text-muted text-lg leading-relaxed max-w-[280px] mx-auto"
          >
            {slides[slide].desc}
          </motion.p>
        </div>

        <div className="flex gap-2">
          {slides.map((_, i) => (
            <div 
              key={i} 
              className={cn(
                "h-2 rounded-full transition-all duration-300",
                slide === i ? "w-6 bg-accent" : "w-2 bg-white/10"
              )} 
            />
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <button 
          onClick={next}
          className="w-full py-4 bg-accent text-background rounded-2xl font-bold text-lg shadow-lg shadow-accent/20"
        >
          {slide === slides.length - 1 ? "Get Started" : "Next"}
        </button>
        {slide < slides.length - 1 && (
          <button 
            onClick={complete}
            className="w-full py-2 text-text-muted font-bold text-sm"
          >
            Skip
          </button>
        )}
      </div>
    </div>
  );
}

// --- Paywall Screen ---

function PaywallScreen({ onClose }: { onClose: () => void }) {
  const [selectedPlan, setSelectedPlan] = useState('yearly');
  const { setIsPro } = useFoodStore();

  const handleUpgrade = () => {
    setIsPro(true);
    onClose();
    alert("Welcome to SpikeGuard Pro!");
  };

  return (
    <div className="fixed inset-0 z-[600] bg-background flex flex-col overflow-y-auto no-scrollbar">
      <div className="p-6 flex justify-end">
        <button onClick={onClose} className="p-2 bg-white/5 rounded-full text-text-muted">
          <X className="w-6 h-6" />
        </button>
      </div>

      <div className="px-8 pb-12 space-y-10">
        <div className="text-center space-y-4">
          <div className="w-20 h-20 bg-accent/10 rounded-full flex items-center justify-center text-4xl mx-auto">🛡️</div>
          <h2 className="text-4xl font-display font-bold text-white">Upgrade to Pro</h2>
          <p className="text-text-muted">Start your 7-day free trial</p>
        </div>

        <div className="space-y-3">
          {[
            { id: 'free', title: 'Free', price: '$0', billed: 'Forever', badge: 'Basic' },
            { id: 'monthly', title: 'Premium', price: '$4.99/mo', billed: 'Monthly', badge: 'Flexible' },
            { id: 'yearly', title: 'Annual', price: '$3.33/mo', billed: '$39.99/year', badge: 'Best Value', saving: 'Save 33%' }
          ].map(plan => (
            <button 
              key={plan.id}
              onClick={() => setSelectedPlan(plan.id)}
              className={cn(
                "w-full p-5 rounded-3xl border text-left transition-all relative overflow-hidden",
                selectedPlan === plan.id ? "bg-accent/10 border-accent" : "bg-card border-border-dim"
              )}
            >
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-white font-bold">{plan.title}</span>
                    {plan.badge && <span className="px-2 py-0.5 bg-accent/20 text-accent text-[8px] font-bold rounded-full uppercase tracking-widest">{plan.badge}</span>}
                  </div>
                  <div className="text-2xl font-display font-bold text-white mt-1">{plan.price}</div>
                  <div className="text-text-muted text-[10px] mt-1">Billed {plan.billed}</div>
                </div>
                <div className={cn(
                  "w-6 h-6 rounded-full border-2 flex items-center justify-center",
                  selectedPlan === plan.id ? "border-accent bg-accent" : "border-white/10"
                )}>
                  {selectedPlan === plan.id && <Check className="w-4 h-4 text-background" />}
                </div>
              </div>
              {plan.saving && (
                <div className="absolute top-0 right-0 bg-accent text-background text-[8px] font-bold px-3 py-1 rounded-bl-xl">
                  {plan.saving}
                </div>
              )}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          <h3 className="text-white font-bold text-sm uppercase tracking-widest text-center">Pro Features</h3>
          <div className="grid grid-cols-1 gap-3">
            {[
              "Unlimited food scans & predictions",
              "AI-powered metabolic insights",
              "CGM integration (Dexcom, LibreLink)",
              "Detailed nutrition reports",
              "Custom health goals & alerts",
              "Priority support",
              "Export data to CSV/PDF",
              "Ad-free experience"
            ].map((f, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-5 h-5 bg-accent/20 rounded-full flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3 text-accent" />
                </div>
                <span className="text-text-muted text-xs">{f}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4 pt-4">
          <button 
            onClick={handleUpgrade}
            className="w-full py-4 bg-accent text-background rounded-2xl font-bold text-lg shadow-lg shadow-accent/20"
          >
            Start 7-Day Free Trial
          </button>
          <div className="text-text-dim text-[10px] text-center leading-relaxed space-y-2">
            <p>
              Subscription automatically renews at the end of the trial period unless cancelled. 
              Manage or cancel your subscription in your App Store account settings.
            </p>
            <p>
              Restore Purchases | Terms of Service | Privacy Policy
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function GlucoseLogger({ onClose }: { onClose: () => void }) {
  const { addGlucoseReading, glucoseUnit } = useFoodStore();
  const [value, setValue] = useState(100);
  const [type, setType] = useState<'fasting' | 'pre-meal' | 'post-meal' | 'bedtime' | 'other'>('fasting');
  const [notes, setNotes] = useState('');

  const handleSave = () => {
    addGlucoseReading({
      id: Math.random().toString(36).substr(2, 9),
      timestamp: Date.now(),
      value,
      type,
      notes
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[150] bg-black/80 backdrop-blur-sm flex items-end justify-center" onClick={onClose}>
      <motion.div 
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        className="bg-background border-t border-border-dim w-full max-w-md rounded-t-[40px] p-6 space-y-6"
        onClick={e => e.stopPropagation()}
      >
        <div className="w-12 h-1.5 bg-white/10 rounded-full mx-auto" />
        <div className="flex justify-between items-center">
          <h3 className="text-2xl font-display font-bold text-white">Log Glucose</h3>
          <button onClick={onClose} className="p-2 bg-white/5 rounded-full text-text-muted"><X className="w-5 h-5" /></button>
        </div>

        <div className="space-y-6">
          <div className="text-center space-y-2">
            <div className="text-6xl font-mono font-bold text-accent">{value}</div>
            <div className="text-text-muted text-xs font-bold uppercase tracking-widest">{glucoseUnit}</div>
            <div className="px-4 pt-4">
              <input 
                type="range" 
                min="40" 
                max="400" 
                value={value} 
                onChange={(e) => setValue(parseInt(e.target.value))}
                className="w-full h-2 bg-white/5 rounded-lg appearance-none cursor-pointer accent-accent"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {['fasting', 'pre-meal', 'post-meal', 'bedtime', 'other'].map(t => (
              <button 
                key={t}
                onClick={() => setType(t as any)}
                className={cn(
                  "py-2.5 rounded-2xl text-[10px] font-bold border transition-all",
                  type === t ? "bg-accent/10 border-accent text-accent" : "bg-white/5 border-transparent text-text-muted"
                )}
              >
                {t.toUpperCase()}
              </button>
            ))}
          </div>

          <textarea 
            placeholder="Notes (optional)..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full bg-white/5 border border-border-dim rounded-2xl p-4 text-white text-sm focus:outline-none focus:border-accent h-24 transition-all"
          />
        </div>

        <button 
          onClick={handleSave}
          className="w-full py-4 bg-accent text-background rounded-2xl font-bold text-lg shadow-lg shadow-accent/20"
        >
          Save Reading
        </button>
      </motion.div>
    </div>
  );
}

function GlucoseTrendChart({ readings }: { readings: any[] }) {
  if (readings.length < 2) return (
    <div className="h-[160px] flex flex-col items-center justify-center text-text-dim text-xs space-y-2">
      <Activity className="w-8 h-8 opacity-20" />
      <p className="italic">Log at least 2 readings to see trends</p>
    </div>
  );

  const sorted = [...readings].sort((a, b) => a.timestamp - b.timestamp);
  const W = 320, H = 160, PAD = 30;
  const minG = 40, maxG = 250;
  
  const xScale = (i: number) => PAD + (i / (sorted.length - 1)) * (W - PAD * 2);
  const yScale = (v: number) => H - PAD - ((v - minG) / (maxG - minG)) * (H - PAD * 2);

  const pts = sorted.map((r, i) => [xScale(i), yScale(r.value)]);
  const linePath = pts.reduce((acc, [x, y], i) => {
    if (i === 0) return `M ${x} ${y}`;
    const [px, py] = pts[i - 1];
    const cpx = (px + x) / 2;
    return acc + ` C ${cpx} ${py} ${cpx} ${y} ${x} ${y}`;
  }, '');

  return (
    <div className="relative w-full h-[160px] overflow-hidden">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full">
        <defs>
          <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={COLORS.accent} stopOpacity="0.2"/>
            <stop offset="100%" stopColor={COLORS.accent} stopOpacity="0"/>
          </linearGradient>
        </defs>
        
        {/* Target Range Shading */}
        <rect x={PAD} y={yScale(140)} width={W - PAD * 2} height={yScale(70) - yScale(140)} fill={COLORS.accent} fillOpacity="0.03" />
        
        <path d={linePath + ` L ${pts[pts.length-1][0]} ${H-PAD} L ${pts[0][0]} ${H-PAD} Z`} fill="url(#chartGrad)" />
        <path d={linePath} fill="none" stroke={COLORS.accent} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        
        {pts.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="3.5" fill={COLORS.accent} stroke={COLORS.background} strokeWidth="1.5" />
        ))}
      </svg>
    </div>
  );
}

function DashboardTab({ onSetTab }: { onSetTab: (tab: string) => void }) {
  const { meals, glucoseReadings, glucoseUnit, streak } = useFoodStore();
  const [showLogger, setShowLogger] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);

  const todayMeals = meals.filter(m => {
    const d = new Date(m.timestamp);
    const today = new Date();
    return d.getDate() === today.getDate() && d.getMonth() === today.getMonth();
  });

  const totalCals = todayMeals.reduce((acc, m) => acc + m.totals.calories, 0);
  const avgGI = todayMeals.length > 0 ? todayMeals.reduce((acc, m) => acc + m.totals.gi, 0) / todayMeals.length : 0;

  const avgGlucose = glucoseReadings.length > 0 
    ? Math.round(glucoseReadings.reduce((acc, r) => acc + r.value, 0) / glucoseReadings.length)
    : 0;
  
  const estA1c = avgGlucose > 0 ? ((avgGlucose + 46.7) / 28.7).toFixed(1) : '--';
  const inRange = glucoseReadings.length > 0
    ? Math.round((glucoseReadings.filter(r => r.value >= 70 && r.value <= 140).length / glucoseReadings.length) * 100)
    : 0;

  return (
    <div className="p-6 space-y-8 pb-32">
      <header className="flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-accent/10 rounded-2xl flex items-center justify-center">
            <Shield className="w-6 h-6 text-accent" />
          </div>
          <div>
            <h1 className="text-xl font-display font-bold text-white">SpikeGuard</h1>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 bg-accent rounded-full animate-pulse" />
              <span className="text-text-muted text-[10px] font-bold uppercase tracking-widest">Metabolic Live</span>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowPaywall(true)} className="p-2.5 bg-warning/10 rounded-2xl text-warning border border-warning/20">
            <Crown className="w-5 h-5" />
          </button>
          <button className="p-2.5 bg-white/5 rounded-2xl text-white border border-border-dim">
            <Bell className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Glucose Ring Section */}
      <div className="flex flex-col items-center justify-center py-4">
        <div className="relative">
          <GlucoseRing value={avgGlucose || 95} />
          <div className="absolute -top-2 -right-2 bg-card border border-border-dim px-2 py-1 rounded-lg flex items-center gap-1 shadow-xl">
            <Flame className="w-3 h-3 text-orange-500" />
            <span className="text-white text-[10px] font-bold">{streak}d</span>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-3 gap-8 w-full">
          <div className="text-center space-y-1">
            <div className="text-white font-display font-bold text-lg">{estA1c}%</div>
            <div className="text-text-muted text-[8px] font-bold uppercase tracking-widest">Est. A1c</div>
          </div>
          <div className="text-center space-y-1">
            <div className="text-accent font-display font-bold text-lg">{inRange}%</div>
            <div className="text-text-muted text-[8px] font-bold uppercase tracking-widest">In Range</div>
          </div>
          <div className="text-center space-y-1">
            <div className="text-white font-display font-bold text-lg">112</div>
            <div className="text-text-muted text-[8px] font-bold uppercase tracking-widest">Avg Spike</div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-4">
        <Card onClick={() => onSetTab('scan')} className="bg-accent/5 border-accent/10 flex flex-col items-center gap-3 py-6">
          <div className="w-12 h-12 bg-accent/20 rounded-2xl flex items-center justify-center">
            <Camera className="w-6 h-6 text-accent" />
          </div>
          <span className="text-accent font-bold text-sm">Scan Food</span>
        </Card>
        <Card onClick={() => setShowLogger(true)} className="bg-blue/5 border-blue/10 flex flex-col items-center gap-3 py-6">
          <div className="w-12 h-12 bg-blue/20 rounded-2xl flex items-center justify-center">
            <Droplets className="w-6 h-6 text-blue" />
          </div>
          <span className="text-blue font-bold text-sm">Log Glucose</span>
        </Card>
      </div>

      {/* Glucose Trend Card */}
      <Card className="space-y-6">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-accent" />
            <h3 className="text-white font-bold text-sm">Glucose Trend</h3>
          </div>
          <div className="flex gap-2">
            {['24H', '7D', '30D'].map(t => (
              <button key={t} className={cn("px-2 py-1 rounded-lg text-[8px] font-bold transition-all", t === '24H' ? "bg-accent text-background" : "bg-white/5 text-text-muted")}>
                {t}
              </button>
            ))}
          </div>
        </div>
        <GlucoseTrendChart readings={glucoseReadings} />
        <div className="pt-4 border-t border-border-dim flex justify-between items-center">
          <p className="text-text-muted text-[10px]">Your glucose is <span className="text-accent font-bold">stable</span> today.</p>
          <button className="text-accent text-[10px] font-bold flex items-center gap-1">
            Insights <ChevronRight className="w-3 h-3" />
          </button>
        </div>
      </Card>

      {/* Metabolic Stats */}
      <div className="grid grid-cols-2 gap-4">
        <Card className="space-y-3">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-warning" />
            <span className="text-text-muted text-[10px] font-bold uppercase tracking-widest">Burn Rate</span>
          </div>
          <div className="flex items-end gap-1">
            <span className="text-2xl font-display font-bold text-white">
              {todayMeals.length > 0 
                ? `+${Math.round(todayMeals.reduce((acc, m) => acc + (m.totals.tef || 0), 0) / todayMeals.length)}%` 
                : '0%'}
            </span>
            <span className="text-text-dim text-[10px] mb-1">TEF</span>
          </div>
          <ProgressBar 
            value={todayMeals.length > 0 ? todayMeals.reduce((acc, m) => acc + (m.totals.tef || 0), 0) / todayMeals.length : 0} 
            max={25} 
            color={COLORS.warning} 
          />
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center gap-2">
            <Droplets className="w-4 h-4 text-blue" />
            <span className="text-text-muted text-[10px] font-bold uppercase tracking-widest">Hydration</span>
          </div>
          <div className="flex items-end gap-1">
            <span className="text-2xl font-display font-bold text-white">
              {useFoodStore.getState().waterLogs.filter(w => {
                const d = new Date(w.timestamp);
                const today = new Date();
                return d.getDate() === today.getDate() && d.getMonth() === today.getMonth();
              }).reduce((acc, w) => acc + w.amount, 0)}
            </span>
            <span className="text-text-dim text-[10px] mb-1">ml</span>
          </div>
          <button 
            onClick={() => useFoodStore.getState().addWater(250)}
            className="w-full py-1.5 bg-blue/10 border border-blue/20 text-blue rounded-xl text-[10px] font-bold active:scale-95 transition-all"
          >
            + 250ml
          </button>
        </Card>
      </div>

      {/* AI Insights Carousel */}
      <div className="space-y-4">
        <h3 className="text-white font-bold text-sm px-1">AI Insights</h3>
        <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2 -mx-1 px-1">
          {AI_INSIGHTS.map((insight, i) => (
            <Card key={i} className="min-w-[260px] max-w-[260px] space-y-3 border-accent/5">
              <div className="flex items-center gap-2">
                <span className="text-xl">{insight.icon}</span>
                <span className="text-white font-bold text-xs">{insight.title}</span>
              </div>
              <p className="text-text-muted text-[11px] leading-relaxed">{insight.body}</p>
            </Card>
          ))}
        </div>
      </div>

      {/* Recent Scans */}
      <div className="space-y-4">
        <div className="flex justify-between items-center px-1">
          <h3 className="text-white font-bold text-sm">Recent Scans</h3>
          <button onClick={() => onSetTab('meals')} className="text-accent text-xs font-bold">View All</button>
        </div>
        <div className="space-y-3">
          {todayMeals.length === 0 ? (
            <Card className="py-10 text-center space-y-4 border-dashed">
              <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center mx-auto">
                <FoodIcon className="w-6 h-6 text-text-dim" />
              </div>
              <p className="text-text-muted text-sm">No meals logged today.</p>
              <button onClick={() => onSetTab('scan')} className="text-accent font-bold text-sm">Scan your first meal</button>
            </Card>
          ) : (
            todayMeals.slice(0, 3).map(meal => (
              <Card key={meal.id} className="p-3 flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-background overflow-hidden flex items-center justify-center shrink-0">
                  {meal.imageUrl ? (
                    <img src={meal.imageUrl} alt={meal.dish} className="w-full h-full object-cover" />
                  ) : (
                    <FoodIcon className="w-6 h-6 text-text-dim" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-white text-sm font-bold truncate">{meal.dish}</h4>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-text-muted text-[10px]">{new Date(meal.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    <span className="w-1 h-1 bg-text-dim rounded-full" />
                    <span className="text-text-muted text-[10px]">{meal.totals.calories} kcal</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className={cn(
                    "text-[10px] font-bold uppercase tracking-widest",
                    meal.glucoseImpact.riskLevel === 'low' ? "text-accent" :
                    meal.glucoseImpact.riskLevel === 'medium' ? "text-warning" : "text-danger"
                  )}>
                    {meal.glucoseImpact.riskLevel}
                  </div>
                  <div className="text-white font-mono font-bold text-xs mt-0.5">+{meal.glucoseImpact.peakGlucose - meal.glucoseImpact.baselineGlucose}</div>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>

      <AnimatePresence>
        {showLogger && <GlucoseLogger onClose={() => setShowLogger(false)} />}
        {showPaywall && <PaywallScreen onClose={() => setShowPaywall(false)} />}
      </AnimatePresence>
    </div>
  );
}

function PhotoScanTab() {
  const { geminiApiKey, addMeal, setHasSeenComparison, hasSeenComparison } = useFoodStore();
  const [state, setState] = useState<'idle' | 'loading' | 'result'>('idle');
  const [image, setImage] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [statusIndex, setStatusIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const statuses = [
    "🔍 Identifying food items...",
    "⚖️ Estimating portions...",
    "🧬 Calculating glycemic impact...",
    "📊 Building glucose curve...",
    "🧠 Generating health advice..."
  ];

  useEffect(() => {
    if (state === 'loading') {
      const interval = setInterval(() => {
        setStatusIndex(prev => (prev + 1) % statuses.length);
      }, 1200);
      return () => clearInterval(interval);
    }
  }, [state]);

  const compressImage = async (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const max = 1024;
          if (width > height && width > max) {
            height *= max / width;
            width = max;
          } else if (height > max) {
            width *= max / height;
            height = max;
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.8).split(',')[1]);
        };
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleFile = async (file: File) => {
    if (!geminiApiKey) {
      setError("Add your Gemini API key in Profile > Settings");
      return;
    }

    setImage(URL.createObjectURL(file));
    setState('loading');
    setError(null);

    try {
      const base64Data = await compressImage(file);
      const parsed = await analyzeFoodPhoto(base64Data, geminiApiKey);
      
      const scanResult: ScanResult = {
        ...parsed,
        id: Math.random().toString(36).substr(2, 9),
        timestamp: Date.now(),
        imageUrl: URL.createObjectURL(file)
      };

      setResult(scanResult);
      setState('result');
    } catch (err: any) {
      console.error(err);
      setError("Could not identify food — try a clearer photo or check your API key.");
      setState('idle');
    }
  };

  if (state === 'idle') {
    return (
      <div className="h-full flex flex-col bg-background p-6 space-y-8">
        <div className="flex-1 flex flex-col items-center justify-center space-y-8">
          <div className="w-40 h-40 bg-white/5 border-2 border-dashed border-border-dim rounded-[40px] flex items-center justify-center text-text-dim relative overflow-hidden group">
            <Camera className="w-16 h-16 group-hover:scale-110 transition-transform" />
            <div className="absolute inset-0 bg-accent/5 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-display font-bold text-white">Point & Predict</h2>
            <p className="text-text-muted text-sm max-w-[200px] mx-auto">AI will analyze your meal and predict your glucose spike instantly.</p>
          </div>
          
          <div className="w-full space-y-4">
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-5 bg-accent text-background rounded-3xl font-bold flex items-center justify-center gap-3 shadow-xl shadow-accent/20 active:scale-95 transition-all"
            >
              <Camera className="w-6 h-6" /> Take Photo
            </button>
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-5 bg-white/5 border border-border-dim text-white rounded-3xl font-bold flex items-center justify-center gap-3 active:scale-95 transition-all"
            >
              <Upload className="w-6 h-6" /> Upload from Gallery
            </button>
          </div>
          
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept="image/*" 
            capture="environment" 
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          />
        </div>

        {error && (
          <div className="bg-danger/10 border border-danger/20 p-4 rounded-2xl flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-danger shrink-0" />
            <p className="text-danger text-xs font-medium">{error}</p>
          </div>
        )}
      </div>
    );
  }

  if (state === 'loading') {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-background p-6 space-y-12">
        <div className="relative w-72 h-72 rounded-[48px] overflow-hidden border-2 border-accent/30 shadow-2xl shadow-accent/10">
          {image && <img src={image} className="w-full h-full object-cover opacity-40 grayscale" />}
          <motion.div 
            animate={{ top: ['0%', '100%', '0%'] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute left-0 w-full h-1.5 bg-accent shadow-[0_0_25px_#00E5A0]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
        </div>
        
        <div className="text-center space-y-6">
          <div className="flex justify-center gap-2">
            {[0, 1, 2].map(i => (
              <motion.div 
                key={i}
                animate={{ scale: [1, 1.4, 1], opacity: [0.3, 1, 0.3] }}
                transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
                className="w-2.5 h-2.5 bg-accent rounded-full"
              />
            ))}
          </div>
          <p className="text-white font-display font-bold text-lg tracking-wide animate-pulse">{statuses[statusIndex]}</p>
        </div>
      </div>
    );
  }

  if (state === 'result' && result) {
    const curveColor = result.glucoseImpact.peakGlucose < 120 ? COLORS.accent : result.glucoseImpact.peakGlucose < 150 ? COLORS.warning : COLORS.danger;

    return (
      <div className="h-full bg-background overflow-y-auto pb-32">
        <div className="p-6 space-y-8">
          {/* Header */}
          <div className="flex justify-between items-start gap-4">
            <div className="flex-1">
              <h2 className="text-3xl font-display font-bold text-white leading-tight">{result.dish}</h2>
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="accent" className="text-[10px]">
                  {Math.round(result.confidence * 100)}% AI Confidence
                </Badge>
              </div>
            </div>
            <div className="w-20 h-20 rounded-3xl overflow-hidden border border-border-dim shadow-xl shrink-0">
              {result.imageUrl && <img src={result.imageUrl} className="w-full h-full object-cover" />}
            </div>
          </div>

          {/* Glucose Spike Chart */}
          <Card className="space-y-6 border-accent/10">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-white font-bold text-sm">Metabolic Response</h3>
                <p className="text-text-muted text-[10px]">Predicted 3-hour window</p>
              </div>
              <div className={cn(
                "px-3 py-1 rounded-full text-[10px] font-bold",
                result.glucoseImpact.riskLevel === 'low' ? "bg-accent/10 text-accent" :
                result.glucoseImpact.riskLevel === 'medium' ? "bg-warning/10 text-warning" :
                "bg-danger/10 text-danger"
              )}>
                {result.glucoseImpact.riskLevel.toUpperCase()} SPIKE
              </div>
            </div>

            <GlucoseCurve 
              curve={result.glucoseImpact.curve} 
              minutes={result.glucoseImpact.curveMinutes} 
              peakValue={result.glucoseImpact.peakGlucose} 
              color={curveColor} 
            />

            <div className="flex justify-between items-end pt-4 border-t border-border-dim">
              <div>
                <div className="text-3xl font-display font-bold text-white">
                  <span className="text-accent">⚡</span> {result.glucoseImpact.peakGlucose} 
                  <span className="text-xs font-normal text-text-muted ml-1">mg/dL</span>
                </div>
                <p className="text-text-muted text-[10px] mt-1">Peaks in {result.glucoseImpact.minutesToPeak} mins</p>
              </div>
              <div className="text-right">
                <div className="text-xs text-white font-bold">~180 mins</div>
                <p className="text-text-muted text-[10px] mt-1">Baseline return</p>
              </div>
            </div>
          </Card>

          {/* Macros Grid */}
          <div className="grid grid-cols-4 gap-3">
            <MacroCard label="Cals" value={result.totals.calories} unit="kcal" icon={Flame} color="text-orange-500" />
            <MacroCard label="Carbs" value={result.totals.carbs} unit="g" icon={Droplets} color="text-blue-400" />
            <MacroCard label="Sugar" value={result.totals.sugar} unit="g" icon={Zap} color="text-yellow-400" />
            <MacroCard label="Fiber" value={result.totals.fiber} unit="g" icon={Scale} color="text-emerald-400" />
            <MacroCard label="Prot" value={result.totals.protein} unit="g" icon={CheckCircle2} color="text-indigo-400" />
            <MacroCard label="Fat" value={result.totals.fat} unit="g" icon={Droplets} color="text-purple-400" />
            <MacroCard label="GI" value={result.totals.gi} unit="" icon={ArrowUpRight} color="text-pink-400" />
            <MacroCard label="GL" value={result.totals.glycemicLoad} unit="" icon={LayoutDashboard} color="text-cyan-400" />
          </div>

          {/* Items List */}
          <div className="space-y-4">
            <h3 className="text-white font-bold text-sm px-1">Detected Ingredients</h3>
            <div className="space-y-3">
              {result.items.map((item, i) => (
                <Card key={i} className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-2 h-2 rounded-full",
                      item.gi < 55 ? "bg-accent" : item.gi < 70 ? "bg-warning" : "bg-danger"
                    )} />
                    <div>
                      <div className="text-white text-sm font-bold">{item.name}</div>
                      <div className="text-text-muted text-[10px]">{item.estimatedGrams}g estimate</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-white text-xs font-bold">{item.calories} kcal</div>
                    <div className="text-text-muted text-[10px]">GI: {item.gi}</div>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          {/* AI Advice */}
          <div className="bg-accent/5 border border-accent/20 p-6 rounded-[32px] space-y-6 relative overflow-hidden">
            <div className="absolute -right-8 -top-8 w-24 h-24 bg-accent/10 rounded-full blur-2xl" />
            <div className="flex items-start gap-4">
              <div className="bg-accent/10 p-2.5 rounded-2xl">
                <Brain className="w-6 h-6 text-accent" />
              </div>
              <div className="space-y-2">
                <h4 className="text-white text-sm font-bold">Metabolic Insight</h4>
                <p className="text-text-muted text-xs leading-relaxed">{result.advice}</p>
              </div>
            </div>
            <div className="flex items-start gap-4 pt-6 border-t border-accent/10">
              <div className="bg-warning/10 p-2.5 rounded-2xl">
                <Lightbulb className="w-6 h-6 text-warning" />
              </div>
              <div className="space-y-2">
                <h4 className="text-white text-sm font-bold">SpikeGuard Tip</h4>
                <p className="text-text-muted text-xs leading-relaxed">{result.betterAlternative}</p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-4 pt-4">
            <button 
              onClick={() => {
                addMeal(result);
                if (!hasSeenComparison) setHasSeenComparison(true);
                setState('idle');
              }}
              className="w-full py-5 bg-accent text-background rounded-3xl font-bold flex items-center justify-center gap-3 shadow-xl shadow-accent/20 active:scale-95 transition-all"
            >
              <CheckCircle2 className="w-6 h-6" /> Add to Meal Log
            </button>
            <div className="grid grid-cols-2 gap-4">
              <button 
                onClick={() => setState('idle')}
                className="py-4 bg-white/5 border border-border-dim text-white rounded-2xl font-bold text-sm active:scale-95 transition-all"
              >
                Scan Another
              </button>
              <button 
                onClick={() => {
                  const summary = `SpikeGuard Scan: ${result.dish}\nPredicted Peak: ${result.glucoseImpact.peakGlucose} mg/dL\nCalories: ${result.totals.calories} kcal\nAdvice: ${result.advice}`;
                  navigator.clipboard.writeText(summary);
                  alert("Summary copied to clipboard!");
                }}
                className="py-4 bg-white/5 border border-border-dim text-white rounded-2xl font-bold text-sm flex items-center justify-center gap-2 active:scale-95 transition-all"
              >
                <Share2 className="w-4 h-4" /> Share
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}

function BarcodeTab() {
  const { addMeal, setHasSeenComparison, hasSeenComparison } = useFoodStore();
  const [barcode, setBarcode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showScanner, setShowScanner] = useState(true);
  const [result, setResult] = useState<ScanResult | null>(null);

  const onDetected = useCallback(async (code: string) => {
    if (loading) return;
    setBarcode(code);
    setShowScanner(false);
    handleSearch(code);
  }, [loading]);

  const { scannerRef, isScanning, toggleTorch, torch } = useBarcodeScanner({
    onDetected,
    enabled: showScanner && !result
  });

  const handleSearch = async (codeToSearch?: string) => {
    const code = codeToSearch || barcode;
    if (!code) return;
    setLoading(true);
    setError(null);
    try {
      const food = await lookupBarcode(code);
      if (!food) throw new Error("Product not found");
      const scanResult = normalizeFoodToScanResult(food);
      setResult(scanResult);
    } catch (err) {
      setError("Product not found in database.");
      setShowScanner(false);
    } finally {
      setLoading(false);
    }
  };

  if (result) {
    const curveColor = result.glucoseImpact.peakGlucose < 120 ? COLORS.accent : result.glucoseImpact.peakGlucose < 150 ? COLORS.warning : COLORS.danger;
    return (
      <div className="h-full bg-background overflow-y-auto pb-32">
        <div className="p-6 space-y-8">
          <div className="flex justify-between items-center">
            <h2 className="text-3xl font-display font-bold text-white">{result.dish}</h2>
            <button onClick={() => { setResult(null); setShowScanner(true); }} className="p-2 bg-white/5 rounded-full text-text-muted">
              <X className="w-6 h-6" />
            </button>
          </div>
          
          <Card className="space-y-6 border-accent/10">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-white font-bold text-sm">Metabolic Response</h3>
                <p className="text-text-muted text-[10px]">Predicted 3-hour window</p>
              </div>
              <div className={cn(
                "px-3 py-1 rounded-full text-[10px] font-bold",
                result.glucoseImpact.riskLevel === 'low' ? "bg-accent/10 text-accent" :
                result.glucoseImpact.riskLevel === 'medium' ? "bg-warning/10 text-warning" :
                "bg-danger/10 text-danger"
              )}>
                {result.glucoseImpact.riskLevel.toUpperCase()} SPIKE
              </div>
            </div>
            <GlucoseCurve 
              curve={result.glucoseImpact.curve} 
              minutes={result.glucoseImpact.curveMinutes} 
              peakValue={result.glucoseImpact.peakGlucose} 
              color={curveColor} 
            />
          </Card>

          <div className="grid grid-cols-4 gap-3">
            <MacroCard label="Cals" value={result.totals.calories} unit="kcal" icon={Flame} color="text-orange-500" />
            <MacroCard label="Sugar" value={result.totals.sugar} unit="g" icon={Zap} color="text-yellow-400" />
            <MacroCard label="Fiber" value={result.totals.fiber} unit="g" icon={Scale} color="text-emerald-400" />
            <MacroCard label="GI" value={result.totals.gi} unit="" icon={ArrowUpRight} color="text-pink-400" />
          </div>

          <div className="bg-accent/5 border border-accent/20 p-6 rounded-[32px] space-y-4">
            <div className="flex items-start gap-4">
              <div className="bg-accent/10 p-2.5 rounded-2xl">
                <Brain className="w-6 h-6 text-accent" />
              </div>
              <p className="text-text-muted text-xs leading-relaxed">{result.advice}</p>
            </div>
          </div>

          <button 
            onClick={() => {
              addMeal(result);
              if (!hasSeenComparison) setHasSeenComparison(true);
              setResult(null);
              setShowScanner(true);
            }}
            className="w-full py-5 bg-accent text-background rounded-3xl font-bold flex items-center justify-center gap-3 shadow-xl shadow-accent/20 active:scale-95 transition-all"
          >
            <CheckCircle2 className="w-6 h-6" /> Add to Meal Log
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-8 h-full flex flex-col bg-background">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-display font-bold text-white">Barcode Scanner</h2>
        <p className="text-text-muted text-sm">Scan packaged foods for instant analysis</p>
      </div>

      {showScanner ? (
        <div className="relative flex-1 min-h-[300px] bg-white/5 rounded-[40px] overflow-hidden border-2 border-border-dim shadow-2xl">
          <div ref={scannerRef} className="w-full h-full [&>video]:w-full [&>video]:h-full [&>video]:object-cover" />
          <div className="absolute inset-0 border-[40px] border-background/60 pointer-events-none flex items-center justify-center">
             <div className="w-full h-0.5 bg-accent shadow-[0_0_25px_#00E5A0] animate-scan" />
          </div>
          <div className="absolute top-6 right-6 flex flex-col gap-3">
            <button onClick={toggleTorch} className={cn("p-4 rounded-2xl backdrop-blur-xl border border-white/10", torch ? "bg-accent text-background" : "bg-black/40 text-white")}>
              <Zap className="w-6 h-6" />
            </button>
            <button onClick={() => setShowScanner(false)} className="p-4 bg-black/40 text-white rounded-2xl backdrop-blur-xl border border-white/10">
              <X className="w-6 h-6" />
            </button>
          </div>
          <div className="absolute bottom-10 left-0 right-0 text-center">
            <p className="text-white text-xs font-bold bg-black/60 inline-block px-6 py-3 rounded-2xl backdrop-blur-xl border border-white/10">Align barcode within frame</p>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center space-y-8">
          <div className="w-40 h-40 bg-white/5 border-2 border-dashed border-border-dim rounded-[40px] flex items-center justify-center text-text-dim">
            <ScanBarcode className="w-16 h-16" />
          </div>
          <button 
            onClick={() => setShowScanner(true)}
            className="px-10 py-5 bg-accent text-background rounded-3xl font-bold shadow-xl shadow-accent/20 active:scale-95 transition-all"
          >
            Open Camera
          </button>
        </div>
      )}

      <div className="space-y-4">
        <div className="relative">
          <input 
            type="text" 
            placeholder="Enter barcode manually..."
            value={barcode}
            onChange={(e) => setBarcode(e.target.value)}
            className="w-full bg-white/5 border border-border-dim rounded-2xl py-4 px-5 text-white text-sm focus:outline-none focus:border-accent transition-all"
          />
          <button 
            onClick={() => handleSearch()}
            className="absolute right-2.5 top-2 p-2 bg-accent text-background rounded-xl active:scale-90 transition-all"
          >
            <Search className="w-5 h-5" />
          </button>
        </div>
        
        {error && (
          <div className="bg-danger/10 border border-danger/20 p-4 rounded-2xl flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-danger shrink-0" />
            <p className="text-danger text-xs font-medium">{error}</p>
          </div>
        )}
      </div>
      <style>{`
        @keyframes scan { 0% { top: 20%; } 50% { top: 80%; } 100% { top: 20%; } }
        .animate-scan { position: absolute; animation: scan 3s linear infinite; }
      `}</style>
    </div>
  );
}

function MealsTab() {
  const { meals, deleteMeal } = useFoodStore();

  return (
    <div className="p-6 space-y-8 pb-32 bg-background min-h-full">
      <header className="space-y-2">
        <h2 className="text-3xl font-display font-bold text-white">Metabolic Log</h2>
        <p className="text-text-muted text-sm">Your history of glucose spikes</p>
      </header>

      {meals.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-20 space-y-6">
          <div className="w-32 h-32 bg-white/5 border-2 border-dashed border-border-dim rounded-[40px] flex items-center justify-center text-text-dim">
            <History className="w-12 h-12" />
          </div>
          <div className="text-center space-y-2">
            <p className="text-white font-bold">No meals logged yet</p>
            <p className="text-text-muted text-sm max-w-[200px]">Start by scanning your food to see your metabolic history.</p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {meals.map(meal => (
            <Card key={meal.id} className="overflow-hidden border-border-dim p-0">
              <div className="p-4 flex items-center gap-4">
                <div className="w-20 h-20 rounded-2xl overflow-hidden bg-white/5 shrink-0 border border-border-dim">
                  {meal.imageUrl ? (
                    <img src={meal.imageUrl} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Flame className="w-8 h-8 text-text-dim" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start">
                    <h4 className="text-white font-bold truncate pr-2">{meal.dish}</h4>
                    <button 
                      onClick={() => deleteMeal(meal.id)} 
                      className="p-1.5 bg-danger/10 rounded-xl text-danger active:scale-90 transition-all"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-text-muted text-[10px] mt-1">
                    {new Date(meal.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} • {new Date(meal.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                  <div className="flex gap-4 mt-3">
                    <div className="flex flex-col">
                      <span className="text-white text-xs font-bold">{meal.totals.calories}</span>
                      <span className="text-text-muted text-[8px] uppercase font-bold tracking-wider">kcal</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-white text-xs font-bold">{meal.totals.carbs}g</span>
                      <span className="text-text-muted text-[8px] uppercase font-bold tracking-wider">carbs</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-white text-xs font-bold">{meal.totals.protein}g</span>
                      <span className="text-text-muted text-[8px] uppercase font-bold tracking-wider">prot</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-white/5 px-4 py-3 flex justify-between items-center border-t border-border-dim">
                <div className="flex items-center gap-2">
                  <div className={cn(
                    "w-2 h-2 rounded-full",
                    meal.glucoseImpact.peakGlucose < 120 ? "bg-accent" : meal.glucoseImpact.peakGlucose < 150 ? "bg-warning" : "bg-danger"
                  )} />
                  <span className="text-text-muted text-[10px] font-bold uppercase tracking-wider">
                    {meal.glucoseImpact.riskLevel} Spike
                  </span>
                </div>
                <div className="text-white text-xs font-bold">
                  ⚡ {meal.glucoseImpact.peakGlucose} mg/dL
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function MealPlansTab() {
  const plans = [
    {
      id: 'plan1',
      name: '7-Day Glucose Reset',
      desc: 'Perfect for pre-diabetics to stabilize blood sugar.',
      days: [
        { day: 1, meals: ['Sourdough with Avocado', 'Grilled Chicken Salad', 'Salmon with Asparagus'] },
        { day: 2, meals: ['Greek Yogurt with Berries', 'Turkey Wrap', 'Steak with Broccoli'] },
        { day: 3, meals: ['Omelette with Spinach', 'Quinoa Bowl', 'Baked Cod'] },
      ]
    },
    {
      id: 'plan2',
      name: 'GLP-1 Support Plan',
      desc: 'Optimized for those on Ozempic or Wegovy.',
      days: [
        { day: 1, meals: ['Protein Smoothie', 'Lentil Soup', 'Roasted Chicken'] },
        { day: 2, meals: ['Cottage Cheese', 'Tuna Salad', 'Zucchini Noodles'] },
        { day: 3, meals: ['Boiled Eggs', 'Chicken Broth', 'Grilled Tofu'] },
      ]
    }
  ];

  return (
    <div className="p-4 space-y-6 pb-24">
      <header>
        <h2 className="text-2xl font-bold text-white">Metabolic Plans</h2>
        <p className="text-[#6b7a99] text-sm">7-day glucose-optimized journeys</p>
      </header>

      <div className="space-y-4">
        {plans.map(plan => (
          <div key={plan.id} className="bg-[#111622] border border-[#1e2a3a] p-5 rounded-3xl space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-xl font-bold text-white">{plan.name}</h3>
                <p className="text-[#6b7a99] text-xs mt-1">{plan.desc}</p>
              </div>
              <div className="bg-[#00e5a0]/10 p-2 rounded-xl">
                <Zap className="w-5 h-5 text-[#00e5a0]" />
              </div>
            </div>
            
            <div className="space-y-3">
              {plan.days.slice(0, 1).map(d => (
                <div key={d.day} className="space-y-2">
                  <div className="text-[10px] font-bold text-[#6b7a99] uppercase tracking-widest">Day {d.day} Preview</div>
                  <div className="grid grid-cols-1 gap-2">
                    {d.meals.map((m, i) => (
                      <div key={i} className="bg-[#0a0d14] p-3 rounded-xl border border-[#1e2a3a] flex items-center gap-3">
                        <div className="w-2 h-2 rounded-full bg-[#00e5a0]" />
                        <span className="text-white text-xs">{m}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <button className="w-full py-3 bg-[#1e2a3a] text-white rounded-2xl font-bold text-sm">
              Start 7-Day Journey
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProfileTab() {
  const { 
    geminiApiKey, setGeminiApiKey, 
    healthCondition, setHealthCondition,
    onGLP1, setOnGLP1,
    glucoseUnit, setGlucoseUnit,
  } = useFoodStore();
  const [showKey, setShowKey] = useState(false);
  const appUrl = typeof window !== 'undefined' ? window.location.origin : 'https://sugarsense.vercel.app';

  return (
    <div className="p-6 space-y-8 pb-24">
      <header className="text-center space-y-4">
        <div className="w-24 h-24 bg-gradient-to-br from-[#00e5a0] to-[#00c8b4] rounded-full mx-auto flex items-center justify-center">
          <User className="w-12 h-12 text-[#0a0d14]" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-white">Your Profile</h2>
          <p className="text-[#6b7a99] text-sm">Manage your metabolic settings</p>
        </div>
      </header>

      <div className="space-y-6">
        {/* Health Profile Section */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-[#6b7a99] text-xs font-bold uppercase tracking-widest">
            <Brain className="w-4 h-4" /> Health Profile
          </div>
          <div className="bg-[#111622] border border-[#1e2a3a] p-4 rounded-2xl space-y-4">
            <div className="space-y-2">
              <label className="text-white text-sm font-bold">Health Condition</label>
              <select 
                value={healthCondition}
                onChange={(e) => setHealthCondition(e.target.value)}
                className="w-full bg-[#0a0d14] border border-[#1e2a3a] rounded-xl py-3 px-4 text-white text-sm focus:outline-none focus:border-[#00e5a0]"
              >
                <option>General Health</option>
                <option>Pre-diabetic</option>
                <option>Type 2 Diabetes</option>
                <option>Insulin Resistance</option>
                <option>PCOS</option>
              </select>
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <label className="text-white text-sm font-bold">GLP-1 Medication</label>
                <p className="text-[#6b7a99] text-[10px]">Optimizes advice for Ozempic/Wegovy</p>
              </div>
              <button 
                onClick={() => setOnGLP1(!onGLP1)}
                className={cn(
                  "w-12 h-6 rounded-full transition-colors relative",
                  onGLP1 ? "bg-[#00e5a0]" : "bg-[#1e2a3a]"
                )}
              >
                <motion.div 
                  animate={{ x: onGLP1 ? 26 : 4 }}
                  className="absolute top-1 w-4 h-4 bg-white rounded-full"
                />
              </button>
            </div>
          </div>
        </div>

        {/* Settings Section */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-[#6b7a99] text-xs font-bold uppercase tracking-widest">
            <Settings className="w-4 h-4" /> App Settings
          </div>
          <div className="bg-[#111622] border border-[#1e2a3a] p-4 rounded-2xl space-y-4">
            <div className="space-y-2">
              <label className="text-white text-sm font-bold">Glucose Units</label>
              <div className="flex bg-[#0a0d14] p-1 rounded-xl border border-[#1e2a3a]">
                <button 
                  onClick={() => setGlucoseUnit('mg/dL')}
                  className={cn("flex-1 py-2 text-xs font-bold rounded-lg transition-all", glucoseUnit === 'mg/dL' ? "bg-[#1e2a3a] text-white" : "text-[#6b7a99]")}
                >
                  mg/dL
                </button>
                <button 
                  onClick={() => setGlucoseUnit('mmol/L')}
                  className={cn("flex-1 py-2 text-xs font-bold rounded-lg transition-all", glucoseUnit === 'mmol/L' ? "bg-[#1e2a3a] text-white" : "text-[#6b7a99]")}
                >
                  mmol/L
                </button>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-white text-sm font-bold">Gemini API Key</label>
              <div className="relative">
                <input 
                  type={showKey ? "text" : "password"}
                  value={geminiApiKey}
                  onChange={(e) => setGeminiApiKey(e.target.value)}
                  placeholder="Enter your API key..."
                  className="w-full bg-[#0a0d14] border border-[#1e2a3a] rounded-xl py-3 px-4 text-white text-sm focus:outline-none focus:border-[#00e5a0]"
                />
                <button 
                  onClick={() => setShowKey(!showKey)}
                  className="absolute right-3 top-3 text-[#6b7a99]"
                >
                  {showKey ? <X className="w-4 h-4" /> : <Info className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[#6b7a99] text-[10px]">Get a free key at <a href="https://aistudio.google.com" target="_blank" className="text-[#00e5a0] underline">Google AI Studio</a></p>
            </div>
          </div>
        </div>

        {/* Share Section */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-[#6b7a99] text-xs font-bold uppercase tracking-widest">
            <Share2 className="w-4 h-4" /> Share SugarSense
          </div>
          <div className="bg-[#111622] border border-[#1e2a3a] p-4 rounded-2xl space-y-4">
            <div className="space-y-2">
              <label className="text-white text-sm font-bold">Public App URL</label>
              <div className="flex gap-2">
                <input 
                  readOnly
                  value={appUrl}
                  className="flex-1 bg-[#0a0d14] border border-[#1e2a3a] rounded-xl py-2 px-3 text-[#6b7a99] text-xs"
                />
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(appUrl);
                    alert("URL copied!");
                  }}
                  className="bg-[#1e2a3a] p-2 rounded-xl text-white"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Legal Section */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-[#6b7a99] text-xs font-bold uppercase tracking-widest">
            <Info className="w-4 h-4" /> Legal
          </div>
          <div className="bg-[#111622] border border-[#1e2a3a] p-4 rounded-2xl space-y-2">
            <a href="#" className="flex items-center justify-between text-white text-sm py-2">
              Privacy Policy <ChevronRight className="w-4 h-4 text-[#6b7a99]" />
            </a>
            <div className="h-px bg-[#1e2a3a]" />
            <a href="#" className="flex items-center justify-between text-white text-sm py-2">
              Terms of Service <ChevronRight className="w-4 h-4 text-[#6b7a99]" />
            </a>
          </div>
        </div>

        {/* Debug / Demo Section */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-[#6b7a99] text-xs font-bold uppercase tracking-widest">
            <Zap className="w-4 h-4" /> Developer Tools
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button 
              onClick={() => {
                const demoReadings = [
                  { id: '1', timestamp: Date.now() - 86400000 * 3, value: 95, type: 'fasting' },
                  { id: '2', timestamp: Date.now() - 86400000 * 2, value: 110, type: 'pre-meal' },
                  { id: '3', timestamp: Date.now() - 86400000 * 2, value: 145, type: 'post-meal' },
                  { id: '4', timestamp: Date.now() - 86400000 * 1, value: 102, type: 'fasting' },
                  { id: '5', timestamp: Date.now() - 86400000 * 1, value: 130, type: 'post-meal' },
                  { id: '6', timestamp: Date.now(), value: 98, type: 'fasting' },
                ];
                demoReadings.forEach(r => useFoodStore.getState().addGlucoseReading(r as any));
                alert("Demo glucose data added!");
              }}
              className="py-3 bg-[#00e5a0]/10 border border-[#00e5a0]/30 text-[#00e5a0] rounded-xl font-bold text-xs"
            >
              Load Demo Data
            </button>
            <button 
              onClick={() => {
                localStorage.clear();
                window.location.reload();
              }}
              className="py-3 bg-red-500/10 border border-red-500/30 text-red-500 rounded-xl font-bold text-xs"
            >
              Clear All Data
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function FoodsTab() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [selectedFood, setSelectedFood] = useState<Food | null>(null);

  const categories = ['All', 'Breakfast', 'Lunch', 'Dinner', 'Snacks', 'Desserts', 'Drinks', 'Grains', 'Indian', 'Vegetables', 'Fruits'];

  const filteredFoods = FOOD_DATABASE.filter(f => {
    const matchesSearch = f.name.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = category === 'All' || f.category === category;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="p-4 space-y-6 pb-24 h-full overflow-y-auto">
      <header>
        <h2 className="text-2xl font-bold text-white">Food Intelligence</h2>
        <p className="text-[#6b7a99] text-sm">GI & Insulin Index Database</p>
      </header>

      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-3 w-4 h-4 text-[#6b7a99]" />
          <input 
            type="text" 
            placeholder="Search 400+ foods..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#111622] border border-[#1e2a3a] rounded-xl py-2.5 pl-10 pr-4 text-white text-sm focus:outline-none focus:border-[#00e5a0]"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
          {categories.map(c => (
            <button 
              key={c}
              onClick={() => setCategory(c)}
              className={cn(
                "px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all",
                category === c ? "bg-[#00e5a0] text-[#0a0d14]" : "bg-[#111622] text-[#6b7a99] border border-[#1e2a3a]"
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {filteredFoods.map(food => (
          <button 
            key={food.id}
            onClick={() => setSelectedFood(food)}
            className="bg-[#111622] border border-[#1e2a3a] p-4 rounded-2xl flex items-center justify-between text-left"
          >
            <div>
              <h4 className="text-white font-bold text-sm">{food.name}</h4>
              <div className="flex gap-3 mt-1">
                <span className="text-[#6b7a99] text-[10px] uppercase">GI: <span className={cn("font-bold", food.gi < 55 ? "text-[#00e5a0]" : food.gi < 70 ? "text-amber-500" : "text-[#ff4d6d]")}>{food.gi}</span></span>
                <span className="text-[#6b7a99] text-[10px] uppercase">II: <span className="text-white font-bold">{food.insulinIndex}</span></span>
              </div>
            </div>
            <div className={cn(
              "px-2 py-1 rounded text-[8px] font-bold",
              food.spikeLevel === 'low' ? "bg-[#00e5a0]/10 text-[#00e5a0]" :
              food.spikeLevel === 'medium' ? "bg-amber-500/10 text-amber-500" :
              "bg-[#ff4d6d]/10 text-[#ff4d6d]"
            )}>
              {food.spikeLevel.toUpperCase()} SPIKE
            </div>
          </button>
        ))}
      </div>

      <AnimatePresence>
        {selectedFood && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-end justify-center bg-black/80 backdrop-blur-sm"
            onClick={() => setSelectedFood(null)}
          >
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              className="bg-[#0a0d14] border-t border-[#1e2a3a] w-full max-w-md rounded-t-[40px] p-6 space-y-6 max-h-[90vh] overflow-y-auto"
              onClick={e => e.stopPropagation()}
            >
              <div className="w-12 h-1.5 bg-[#1e2a3a] rounded-full mx-auto mb-2" />
              
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-3xl font-black text-white">{selectedFood.name}</h3>
                  <p className="text-[#6b7a99] text-sm">{selectedFood.category}</p>
                </div>
                <button onClick={() => setSelectedFood(null)} className="p-2 bg-[#111622] rounded-full text-[#6b7a99]">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-[#111622] p-4 rounded-2xl border border-[#1e2a3a]">
                  <div className="text-[#6b7a99] text-[10px] uppercase font-bold mb-1">Glycemic Index</div>
                  <div className={cn("text-3xl font-black", selectedFood.gi < 55 ? "text-[#00e5a0]" : selectedFood.gi < 70 ? "text-amber-500" : "text-[#ff4d6d]")}>{selectedFood.gi}</div>
                </div>
                <div className="bg-[#111622] p-4 rounded-2xl border border-[#1e2a3a]">
                  <div className="text-[#6b7a99] text-[10px] uppercase font-bold mb-1">Insulin Index</div>
                  <div className="text-3xl font-black text-white">{selectedFood.insulinIndex}</div>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2">
                <div className="bg-[#111622] p-2 rounded-xl text-center">
                  <div className="text-white text-xs font-bold">{selectedFood.calories}</div>
                  <div className="text-[#6b7a99] text-[8px] uppercase">kcal</div>
                </div>
                <div className="bg-[#111622] p-2 rounded-xl text-center">
                  <div className="text-white text-xs font-bold">{selectedFood.carbs}g</div>
                  <div className="text-[#6b7a99] text-[8px] uppercase">carbs</div>
                </div>
                <div className="bg-[#111622] p-2 rounded-xl text-center">
                  <div className="text-white text-xs font-bold">{selectedFood.protein}g</div>
                  <div className="text-[#6b7a99] text-[8px] uppercase">prot</div>
                </div>
                <div className="bg-[#111622] p-2 rounded-xl text-center">
                  <div className="text-white text-xs font-bold">{selectedFood.fat}g</div>
                  <div className="text-[#6b7a99] text-[8px] uppercase">fat</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-[#111622] p-4 rounded-2xl border border-[#1e2a3a]">
                  <div className="text-[#6b7a99] text-[10px] uppercase font-bold mb-1">Metabolic Rate</div>
                  <div className={cn(
                    "text-xl font-black",
                    selectedFood.metabolicRate === 'FAST' ? "text-[#00e5a0]" : 
                    selectedFood.metabolicRate === 'MEDIUM' ? "text-amber-500" : "text-[#6b7a99]"
                  )}>
                    {selectedFood.metabolicRate}
                  </div>
                </div>
                <div className="bg-[#111622] p-4 rounded-2xl border border-[#1e2a3a]">
                  <div className="text-[#6b7a99] text-[10px] uppercase font-bold mb-1">TEF (Burn)</div>
                  <div className="text-xl font-black text-white">+{selectedFood.tef}%</div>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-white font-bold text-sm flex items-center gap-2">
                  <Zap className="w-4 h-4 text-[#00e5a0]" /> Glucose Goddess Hacks
                </h4>
                {selectedFood.hacks.map((hack, i) => (
                  <div key={i} className="bg-[#111622] border border-[#1e2a3a] p-3 rounded-xl flex items-start gap-3">
                    <div className="w-5 h-5 bg-[#00e5a0]/10 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                      <span className="text-[#00e5a0] text-[10px] font-bold">{i+1}</span>
                    </div>
                    <p className="text-[#6b7a99] text-xs leading-relaxed">{hack}</p>
                  </div>
                ))}
              </div>

              <button 
                onClick={() => {
                  const scanResult = normalizeFoodToScanResult(selectedFood);
                  useFoodStore.getState().addMeal(scanResult);
                  setSelectedFood(null);
                  alert("Logged to your daily meals!");
                }}
                className="w-full py-4 bg-[#00e5a0] text-[#0a0d14] rounded-2xl font-bold"
              >
                Log this Meal
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// --- Main App ---

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const { 
    hasSeenComparison, setHasSeenComparison, 
    hasCompletedOnboarding, setHasCompletedOnboarding,
    setOnboardingData, setHealthCondition
  } = useFoodStore();

  const handleOnboardingComplete = (data: any) => {
    setOnboardingData(data);
    setHealthCondition(data.condition);
    setHasCompletedOnboarding(true);
  };

  return (
    <QueryClientProvider client={queryClient}>
      <div className="min-h-screen bg-[#0a0d14] text-[#e8edf5] font-sans selection:bg-[#00e5a0]/30">
        <div className="max-w-md mx-auto min-h-screen flex flex-col relative shadow-2xl shadow-black">
          
          <AnimatePresence>
            {!hasCompletedOnboarding && (
              <OnboardingScreen onComplete={handleOnboardingComplete} />
            )}
          </AnimatePresence>

          {/* Main Content */}
          <main className="flex-1 overflow-y-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="h-full"
              >
                {activeTab === 'dashboard' && <DashboardTab onSetTab={setActiveTab} />}
                {activeTab === 'scan' && <PhotoScanTab />}
                {activeTab === 'barcode' && <BarcodeTab />}
                {activeTab === 'foods' && <FoodsTab />}
                {activeTab === 'plans' && <MealPlansTab />}
                {activeTab === 'meals' && <MealsTab />}
                {activeTab === 'profile' && <ProfileTab />}
              </motion.div>
            </AnimatePresence>
          </main>

          {/* Medical Disclaimer */}
          <div className="px-6 py-2 text-[8px] text-[#6b7a99] text-center bg-[#0a0d14] border-t border-[#1e2a3a]/30">
            DISCLAIMER: SugarSense is for educational purposes only and is not a substitute for professional medical advice, diagnosis, or treatment. Always seek the advice of your physician.
          </div>

          {/* Navigation */}
          <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-[#0a0d14]/80 backdrop-blur-xl border-t border-[#1e2a3a] px-4 py-4 flex justify-between items-center z-50">
            <button onClick={() => setActiveTab('dashboard')} className={cn("flex flex-col items-center gap-1 transition-all", activeTab === 'dashboard' ? "text-[#00e5a0] scale-110" : "text-[#6b7a99]")}>
              <LayoutDashboard className="w-5 h-5" />
              <span className="text-[8px] font-bold">Home</span>
            </button>
            <button onClick={() => setActiveTab('foods')} className={cn("flex flex-col items-center gap-1 transition-all", activeTab === 'foods' ? "text-[#00e5a0] scale-110" : "text-[#6b7a99]")}>
              <Search className="w-5 h-5" />
              <span className="text-[8px] font-bold">Foods</span>
            </button>
            
            {/* Main Scan Button */}
            <div className="relative -top-8">
              <button 
                onClick={() => setActiveTab('barcode')}
                className="w-16 h-16 bg-gradient-to-br from-[#00e5a0] to-[#00c8b4] rounded-full flex items-center justify-center shadow-xl shadow-[#00e5a044] border-4 border-[#0a0d14] group active:scale-90 transition-all"
              >
                <div className="absolute inset-0 rounded-full bg-[#00e5a0] blur-xl opacity-20 group-hover:opacity-40 transition-opacity" />
                <ScanBarcode className="w-7 h-7 text-[#0a0d14] relative z-10" />
              </button>
            </div>

            <button onClick={() => setActiveTab('meals')} className={cn("flex flex-col items-center gap-1 transition-all", activeTab === 'meals' ? "text-[#00e5a0] scale-110" : "text-[#6b7a99]")}>
              <History className="w-5 h-5" />
              <span className="text-[8px] font-bold">Log</span>
            </button>
            <button onClick={() => setActiveTab('profile')} className={cn("flex flex-col items-center gap-1 transition-all", activeTab === 'profile' ? "text-[#00e5a0] scale-110" : "text-[#6b7a99]")}>
              <User className="w-5 h-5" />
              <span className="text-[8px] font-bold">Me</span>
            </button>
          </nav>

          {/* Comparison Modal */}
          <AnimatePresence>
            {hasSeenComparison && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-[#0a0d14]/90 backdrop-blur-md"
              >
                <motion.div 
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="bg-[#111622] border border-[#1e2a3a] w-full max-w-sm rounded-3xl p-6 space-y-6 relative"
                >
                  <button onClick={() => setHasSeenComparison(false)} className="absolute top-4 right-4 text-[#6b7a99]">
                    <X className="w-6 h-6" />
                  </button>
                  
                  <div className="text-center space-y-2">
                    <h2 className="text-xl font-bold text-white">SugarSense goes deeper</h2>
                    <p className="text-[#6b7a99] text-sm">Why we beat standard calorie apps</p>
                  </div>

                  <div className="space-y-3">
                    {[
                      { f: "Photo food scan", o: true, s: true },
                      { f: "Calorie counting", o: true, s: true },
                      { f: "Glycemic Index", o: false, s: true },
                      { f: "Glucose spike prediction", o: false, s: true },
                      { f: "Metabolic advice", o: false, s: true },
                    ].map((row, i) => (
                      <div key={i} className="flex items-center justify-between py-2 border-b border-[#1e2a3a]/50">
                        <span className="text-xs text-[#6b7a99]">{row.f}</span>
                        <div className="flex gap-8">
                          <div className="w-4 text-center">{row.o ? <CheckCircle2 className="w-4 h-4 text-[#6b7a99]" /> : <X className="w-4 h-4 text-[#6b7a99]/30" />}</div>
                          <div className="w-4 text-center"><CheckCircle2 className="w-4 h-4 text-[#00e5a0]" /></div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="text-center pt-4">
                    <p className="text-[#6b7a99] text-[10px] mb-4">Join 50,000+ people managing blood sugar smarter</p>
                    <button 
                      onClick={() => setHasSeenComparison(false)}
                      className="w-full py-4 bg-[#00e5a0] text-[#0a0d14] rounded-2xl font-bold"
                    >
                      Start Free 7-Day Trial
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </div>
    </QueryClientProvider>
  );
}
