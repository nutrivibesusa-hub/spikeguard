import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { FOOD_DATABASE, Food } from '../data/foods';

export interface ScanResult {
  id: string;
  timestamp: number;
  dish: string;
  confidence: number;
  items: any[];
  totals: {
    calories: number;
    carbs: number;
    sugar: number;
    fiber: number;
    protein: number;
    fat: number;
    gi: number;
    glycemicLoad: number;
    sodium?: number;
    saturatedFat?: number;
    insulinIndex?: number;
    metabolicRate?: 'SLOW' | 'MEDIUM' | 'FAST';
    tef?: number;
  };
  glucoseImpact: {
    baselineGlucose: number;
    peakGlucose: number;
    minutesToPeak: number;
    curve: number[];
    curveMinutes: number[];
    riskLevel: 'low' | 'medium' | 'high';
    riskReason: string;
    spikePercentage?: number;
    glp1Impact?: number;
  };
  advice: string;
  hacks?: string[];
  betterAlternative: string;
  imageUrl?: string;
  barcode?: string;
}

export interface GlucoseReading {
  id: string;
  timestamp: number;
  value: number; // in mg/dL
  type: 'fasting' | 'pre-meal' | 'post-meal' | 'bedtime' | 'other';
  notes?: string;
}

export interface OnboardingData {
  condition: string;
  challenge: string;
  goal: string;
}

export interface WaterLog {
  id: string;
  timestamp: number;
  amount: number; // in ml or cups
}

interface FoodStore {
  geminiApiKey: string;
  setGeminiApiKey: (key: string) => void;
  meals: ScanResult[];
  addMeal: (meal: ScanResult) => void;
  deleteMeal: (id: string) => void;
  glucoseReadings: GlucoseReading[];
  addGlucoseReading: (reading: GlucoseReading) => void;
  deleteGlucoseReading: (id: string) => void;
  waterLogs: WaterLog[];
  addWater: (amount: number) => void;
  hasSeenComparison: boolean;
  setHasSeenComparison: (val: boolean) => void;
  healthCondition: string;
  setHealthCondition: (val: string) => void;
  onGLP1: boolean;
  setOnGLP1: (val: boolean) => void;
  glucoseUnit: 'mg/dL' | 'mmol/L';
  setGlucoseUnit: (val: 'mg/dL' | 'mmol/L') => void;
  primaryGoal: string;
  setPrimaryGoal: (val: string) => void;
  hasCompletedOnboarding: boolean;
  setHasCompletedOnboarding: (val: boolean) => void;
  onboardingData: OnboardingData | null;
  setOnboardingData: (data: OnboardingData) => void;
  streak: number;
  lastActiveDate: string | null;
  updateStreak: () => void;
  isPro: boolean;
  setIsPro: (val: boolean) => void;
}

export const useFoodStore = create<FoodStore>()(
  persist(
    (set, get) => ({
      geminiApiKey: '',
      setGeminiApiKey: (key) => set({ geminiApiKey: key }),
      meals: [],
      addMeal: (meal) => {
        set((state) => ({ meals: [meal, ...state.meals] }));
        get().updateStreak();
      },
      deleteMeal: (id) => set((state) => ({ meals: state.meals.filter(m => m.id !== id) })),
      glucoseReadings: [],
      addGlucoseReading: (reading) => {
        set((state) => ({ glucoseReadings: [reading, ...state.glucoseReadings] }));
        get().updateStreak();
      },
      deleteGlucoseReading: (id) => set((state) => ({ glucoseReadings: state.glucoseReadings.filter(r => r.id !== id) })),
      waterLogs: [],
      addWater: (amount) => set((state) => ({ 
        waterLogs: [{ id: Math.random().toString(36).substr(2, 9), timestamp: Date.now(), amount }, ...state.waterLogs] 
      })),
      hasSeenComparison: false,
      setHasSeenComparison: (val) => set({ hasSeenComparison: val }),
      healthCondition: 'General Health',
      setHealthCondition: (val) => set({ healthCondition: val }),
      onGLP1: false,
      setOnGLP1: (val) => set({ onGLP1: val }),
      glucoseUnit: 'mg/dL',
      setGlucoseUnit: (val) => set({ glucoseUnit: val }),
      primaryGoal: 'Reduce Spikes',
      setPrimaryGoal: (val) => set({ primaryGoal: val }),
      hasCompletedOnboarding: false,
      setHasCompletedOnboarding: (val) => set({ hasCompletedOnboarding: val }),
      onboardingData: null,
      setOnboardingData: (data) => set({ onboardingData: data }),
      streak: 0,
      lastActiveDate: null,
      updateStreak: () => {
        const today = new Date().toDateString();
        const lastDate = get().lastActiveDate;
        if (lastDate === today) return;

        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        
        if (lastDate === yesterday.toDateString()) {
          set((state) => ({ streak: state.streak + 1, lastActiveDate: today }));
        } else {
          set({ streak: 1, lastActiveDate: today });
        }
      },
      isPro: false,
      setIsPro: (val) => set({ isPro: val }),
    }),
    { name: 'spikeguard-storage' }
  )
);
