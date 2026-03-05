import { Food } from '../data/foods';
import { ScanResult } from '../stores/foodStore';

export const normalizeFoodToScanResult = (food: Food): ScanResult => {
  const baseline = 94;
  const peak = baseline + (food.gi * 0.6) + (food.sugar * 0.5) - (food.fiber * 2) - (food.protein * 0.5);
  const peakVal = Math.max(baseline + 10, Math.round(peak));
  
  // Generate a mock curve
  const curve = [baseline];
  const curveMinutes = [0];
  const minutesToPeak = food.gi > 60 ? 30 : 45;
  
  for (let m = 5; m <= 180; m += 15) {
    curveMinutes.push(m);
    if (m < minutesToPeak) {
      curve.push(baseline + (peakVal - baseline) * (m / minutesToPeak));
    } else if (m === minutesToPeak) {
      curve.push(peakVal);
    } else {
      const decay = Math.exp(-(m - minutesToPeak) / 60);
      curve.push(Math.round(baseline + (peakVal - baseline) * decay));
    }
  }

  return {
    id: Math.random().toString(36).substr(2, 9),
    timestamp: Date.now(),
    dish: food.name,
    confidence: 1,
    items: [{
      name: food.name,
      estimatedGrams: 100,
      calories: food.calories,
      carbs: food.carbs,
      sugar: food.sugar,
      fiber: food.fiber,
      protein: food.protein,
      fat: food.fat,
      gi: food.gi,
      glycemicLoad: (food.gi * food.carbs) / 100
    }],
    totals: {
      calories: food.calories,
      carbs: food.carbs,
      sugar: food.sugar,
      fiber: food.fiber,
      protein: food.protein,
      fat: food.fat,
      gi: food.gi,
      glycemicLoad: (food.gi * food.carbs) / 100,
      sodium: food.sodium,
      saturatedFat: food.saturatedFat,
      insulinIndex: food.insulinIndex,
      metabolicRate: food.metabolicRate,
      tef: food.tef
    },
    glucoseImpact: {
      baselineGlucose: baseline,
      peakGlucose: peakVal,
      minutesToPeak: minutesToPeak,
      curve: curve,
      curveMinutes: curveMinutes,
      riskLevel: food.spikeLevel,
      riskReason: `${food.name} has a GI of ${food.gi} and ${food.sugar}g of sugar.`,
      spikePercentage: Math.round(((peakVal - baseline) / baseline) * 100),
      glp1Impact: Math.min(10, Math.round((food.fiber * 0.5) + (food.protein * 0.3)))
    },
    advice: food.hacks[0],
    hacks: food.hacks,
    betterAlternative: food.hacks[1] || 'Try a smaller portion',
    barcode: food.id
  };
};
