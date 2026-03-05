import { FOOD_DATABASE, Food } from '../data/foods';

export const analyzeFoodPhoto = async (base64Data: string, apiKey: string) => {
  const prompt = `Analyse this food photo. Identify every food item visible.
Return ONLY valid JSON (no markdown, no explanation):
{
  "dish": "name of overall meal",
  "confidence": 0.95,
  "items": [
    {
      "name": "food item name",
      "estimatedGrams": 150,
      "calories": 320,
      "carbs": 45,
      "sugar": 12,
      "fiber": 4,
      "protein": 18,
      "fat": 8,
      "saturatedFat": 2,
      "gi": 52,
      "glycemicLoad": 23
    }
  ],
  "totals": {
    "calories": 320,
    "carbs": 45,
    "sugar": 12,
    "fiber": 4,
    "protein": 18,
    "fat": 8,
    "gi": 52,
    "glycemicLoad": 23
  },
  "glucoseImpact": {
    "baselineGlucose": 94,
    "peakGlucose": 128,
    "minutesToPeak": 45,
    "curve": [94, 96, 102, 115, 124, 128, 126, 121, 114, 108, 103, 99, 96, 94],
    "curveMinutes": [0, 5, 10, 20, 30, 45, 60, 75, 90, 105, 120, 135, 150, 180],
    "riskLevel": "medium",
    "riskReason": "White rice causes moderate glucose spike due to high GI"
  },
  "advice": "Add protein or vinegar to blunt the glucose spike by ~30%",
  "betterAlternative": "Swap white rice for cauliflower rice to reduce spike by 60%"
}`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: prompt },
            { inline_data: { mime_type: "image/jpeg", data: base64Data } }
          ]
        }]
      })
    }
  );

  const data = await response.json();
  if (data.error) throw new Error(data.error.message);
  
  const text = data.candidates[0].content.parts[0].text;
  const jsonStr = text.replace(/```json|```/g, '').trim();
  return JSON.parse(jsonStr);
};

export const lookupBarcode = async (barcode: string) => {
  // First check our local database for some common barcodes (mocking real product data)
  const mockBarcodes: Record<string, Food> = {
    '5449000000996': { // Coca-Cola
      ...FOOD_DATABASE.find(f => f.id === '435')!,
      name: 'Coca-Cola (330ml)'
    },
    '7622210449283': { // Oreo
      id: '501',
      name: 'Oreo Cookies (3 pack)',
      category: 'Snacks',
      gi: 70,
      insulinIndex: 82,
      calories: 160,
      carbs: 25,
      protein: 1,
      fat: 7,
      fiber: 1,
      sugar: 14,
      sodium: 135,
      saturatedFat: 2,
      hacks: ['Eat with a handful of almonds', 'Limit to 1 cookie', 'Drink water after'],
      spikeLevel: 'high',
      metabolicRate: 'FAST',
      tef: 3
    },
    '8076809513753': { // Barilla Pasta
      id: '502',
      name: 'Barilla Spaghetti (100g)',
      category: 'Dinner',
      gi: 44,
      insulinIndex: 55,
      calories: 359,
      carbs: 71,
      protein: 13,
      fat: 2,
      fiber: 3,
      sugar: 3.5,
      sodium: 5,
      saturatedFat: 0.5,
      hacks: ['Cook al dente to keep GI low', 'Add vegetables and protein', 'Reheat for resistant starch'],
      spikeLevel: 'medium',
      metabolicRate: 'MEDIUM',
      tef: 10
    },
    '3017620422003': { // Nutella
      id: '503',
      name: 'Nutella (15g)',
      category: 'Snacks',
      gi: 55,
      insulinIndex: 65,
      calories: 80,
      carbs: 8.6,
      protein: 1,
      fat: 4.6,
      fiber: 0.5,
      sugar: 8.5,
      sodium: 6,
      saturatedFat: 1.6,
      hacks: ['Very high sugar - use sparingly', 'Pair with whole grain bread and nuts', 'Avoid eating on empty stomach'],
      spikeLevel: 'high',
      metabolicRate: 'FAST',
      tef: 3
    },
    '028400090896': { // Doritos
      id: '504',
      name: 'Doritos Nacho Cheese (28g)',
      category: 'Snacks',
      gi: 72,
      insulinIndex: 80,
      calories: 150,
      carbs: 18,
      protein: 2,
      fat: 8,
      fiber: 1,
      sugar: 1,
      sodium: 210,
      saturatedFat: 1,
      hacks: ['High GI starch', 'Pair with a high-protein dip', 'Limit portion size'],
      spikeLevel: 'high',
      metabolicRate: 'FAST',
      tef: 3
    },
    '5000157004673': { // Heinz Beans
      id: '505',
      name: 'Heinz Baked Beans (200g)',
      category: 'Lunch',
      gi: 48,
      insulinIndex: 55,
      calories: 156,
      carbs: 25,
      protein: 9.4,
      fat: 0.4,
      fiber: 7.4,
      sugar: 9.4,
      sodium: 480,
      saturatedFat: 0.1,
      hacks: ['High fiber helps blunt the sugar spike', 'Eat with a protein source', 'Watch the sodium content'],
      spikeLevel: 'low',
      metabolicRate: 'SLOW',
      tef: 15
    },
    '016000264701': { // Nature Valley
      id: '506',
      name: 'Nature Valley Oats & Honey (42g)',
      category: 'Snacks',
      gi: 70,
      insulinIndex: 75,
      calories: 190,
      carbs: 29,
      protein: 3,
      fat: 7,
      fiber: 2,
      sugar: 11,
      sodium: 160,
      saturatedFat: 1,
      hacks: ['Higher GI than it looks', 'Pair with a piece of cheese or nuts', 'Eat after a walk'],
      spikeLevel: 'high',
      metabolicRate: 'MEDIUM',
      tef: 5
    },
    '038000016110': { // Special K
      id: '507',
      name: 'Kellogg\'s Special K (30g)',
      category: 'Breakfast',
      gi: 69,
      insulinIndex: 78,
      calories: 117,
      carbs: 23,
      protein: 2.4,
      fat: 0.5,
      fiber: 1.4,
      sugar: 4.5,
      sodium: 150,
      saturatedFat: 0.1,
      hacks: ['Processed cereal - high spike risk', 'Add extra nuts and seeds', 'Use full-fat milk or yogurt'],
      spikeLevel: 'high',
      metabolicRate: 'FAST',
      tef: 5
    },
    '021000010830': { // Tropicana OJ
      id: '508',
      name: 'Tropicana Orange Juice (240ml)',
      category: 'Drinks',
      gi: 50,
      insulinIndex: 60,
      calories: 110,
      carbs: 26,
      protein: 2,
      fat: 0,
      fiber: 0,
      sugar: 22,
      sodium: 0,
      saturatedFat: 0,
      hacks: ['Liquid sugar - very fast spike', 'Dilute with water', 'Drink with a high-protein meal'],
      spikeLevel: 'high',
      metabolicRate: 'FAST',
      tef: 2
    },
    '030000010204': { // Quaker Oats
      id: '509',
      name: 'Quaker Old Fashioned Oats (40g)',
      category: 'Breakfast',
      gi: 55,
      insulinIndex: 60,
      calories: 150,
      carbs: 27,
      protein: 5,
      fat: 3,
      fiber: 4,
      sugar: 1,
      sodium: 0,
      saturatedFat: 0.5,
      hacks: ['Good fiber content', 'Add cinnamon and nut butter', 'Avoid instant versions'],
      spikeLevel: 'low',
      metabolicRate: 'MEDIUM',
      tef: 10
    }
  };

  if (mockBarcodes[barcode]) {
    return mockBarcodes[barcode];
  }

  // Otherwise fetch from OpenFoodFacts
  const res = await fetch(`https://world.openfoodfacts.org/api/v0/product/${barcode}.json`);
  const data = await res.json();
  if (data.status === 0) return null;

  const product = data.product;
  const nutrients = product.nutriments;

  // Basic normalization
  return {
    id: barcode,
    name: product.product_name || 'Unknown Product',
    category: 'Packaged Food',
    calories: nutrients['energy-kcal_100g'] || 0,
    carbs: nutrients.carbohydrates_100g || 0,
    protein: nutrients.proteins_100g || 0,
    fat: nutrients.fat_100g || 0,
    fiber: nutrients.fiber_100g || 0,
    sugar: nutrients.sugars_100g || 0,
    sodium: nutrients.sodium_100g || 0,
    saturatedFat: nutrients['saturated-fat_100g'] || 0,
    gi: nutrients.gi || 55, // Default to medium if unknown
    insulinIndex: nutrients.ii || 60,
    hacks: ['Check serving size carefully', 'Pair with protein if high carb'],
    spikeLevel: (nutrients.sugars_100g > 15 || (nutrients.carbohydrates_100g > 30 && nutrients.fiber_100g < 3)) ? 'high' : 'medium',
    metabolicRate: nutrients.proteins_100g > 15 ? 'SLOW' : 'MEDIUM',
    tef: nutrients.proteins_100g > 15 ? 20 : 8
  } as Food;
};
