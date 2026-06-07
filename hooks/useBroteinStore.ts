import { create } from "zustand";

export interface OnboardingState {
  name: string;
  age: string;
  gender: "Male" | "Female" | "Other";
  weight: string; // in kg
  height: string; // in cm
  goal: "Weight Gain" | "Weight Loss" | "Muscle Gain" | "Lean Bulk";
  activityLevel: "Sedentary" | "Light" | "Moderate" | "Active" | "Extreme";
  experience: "Beginner" | "Intermediate" | "Advanced";
  dietaryPreference: "Vegetarian" | "Eggitarian" | "Non-Vegetarian";
  dailyBudget: "Economy" | "Moderate" | "Premium";
}

export interface FoodItem {
  id: string;
  name: string;
  protein: number; // per serving/qty
  calories: number;
  carbs: number;
  fat: number;
  serving: string;
}

interface BroteinStore {
  // Onboarding Wizard State
  onboardingStep: number;
  onboardingData: OnboardingState;
  setOnboardingStep: (step: number) => void;
  updateOnboardingData: (data: Partial<OnboardingState>) => void;
  resetOnboarding: () => void;
  
  // Custom & Preset Foods
  foodSearchQuery: string;
  setFoodSearchQuery: (query: string) => void;
  presetFoods: FoodItem[];
  customFoods: FoodItem[];
  addCustomFood: (food: Omit<FoodItem, "id">) => void;
  
  // Audio state
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;

  // Calculators
  calculateTargets: (data: OnboardingState) => {
    proteinGoal: number;
    calorieGoal: number;
    waterGoal: number;
  };
}

const DEFAULT_ONBOARDING: OnboardingState = {
  name: "",
  age: "25",
  gender: "Male",
  weight: "70",
  height: "175",
  goal: "Muscle Gain",
  activityLevel: "Moderate",
  experience: "Beginner",
  dietaryPreference: "Non-Vegetarian",
  dailyBudget: "Moderate",
};

export const PRESET_FOODS: FoodItem[] = [
  { id: "p1", name: "Whey Protein (1 Scoop)", protein: 25, calories: 120, carbs: 2, fat: 1.5, serving: "1 scoop (30g)" },
  { id: "p2", name: "Chicken Breast (Grilled)", protein: 31, calories: 165, carbs: 0, fat: 3.6, serving: "100g" },
  { id: "p3", name: "Whole Eggs (Boiled)", protein: 6, calories: 78, carbs: 0.6, fat: 5.3, serving: "1 large egg" },
  { id: "p4", name: "Paneer (Cottage Cheese)", protein: 18, calories: 265, carbs: 1.2, fat: 20, serving: "100g" },
  { id: "p5", name: "Greek Yogurt (Plain)", protein: 10, calories: 59, carbs: 3.6, fat: 0.4, serving: "100g" },
  { id: "p6", name: "Milk (Whole)", protein: 8, calories: 149, carbs: 12, fat: 8, serving: "1 glass (250ml)" },
  { id: "p7", name: "Oats (Rolled)", protein: 13, calories: 389, carbs: 66, fat: 6.9, serving: "100g" },
  { id: "p8", name: "Canned Tuna (in Water)", protein: 26, calories: 116, carbs: 0, fat: 1, serving: "100g" },
  { id: "p9", name: "Moong Dal (Cooked)", protein: 7, calories: 116, carbs: 20, fat: 0.4, serving: "100g" },
  { id: "p10", name: "White Rice (Cooked)", protein: 3, calories: 130, carbs: 28, fat: 0.3, serving: "100g" },
  { id: "p11", name: "Peanut Butter", protein: 8, calories: 188, carbs: 6, fat: 16, serving: "2 tbsp (32g)" },
  { id: "p12", name: "Almonds", protein: 6, calories: 163, carbs: 6, fat: 14, serving: "1 ounce (28g)" },
  { id: "p13", name: "Tofu (Firm)", protein: 8, calories: 76, carbs: 1.9, fat: 4.8, serving: "100g" },
  { id: "p14", name: "Soya Chunks", protein: 52, calories: 345, carbs: 33, fat: 0.5, serving: "100g" },
  { id: "p15", name: "Fish Fillet (Salmon)", protein: 22, calories: 206, carbs: 0, fat: 12, serving: "100g" }
];

export const useBroteinStore = create<BroteinStore>((set, get) => ({
  onboardingStep: 0,
  onboardingData: DEFAULT_ONBOARDING,
  setOnboardingStep: (step) => set({ onboardingStep: step }),
  updateOnboardingData: (data) =>
    set((state) => ({ onboardingData: { ...state.onboardingData, ...data } })),
  resetOnboarding: () => set({ onboardingStep: 0, onboardingData: DEFAULT_ONBOARDING }),
  
  foodSearchQuery: "",
  setFoodSearchQuery: (query) => set({ foodSearchQuery: query }),
  presetFoods: PRESET_FOODS,
  customFoods: [],
  addCustomFood: (food) =>
    set((state) => ({
      customFoods: [
        ...state.customFoods,
        { ...food, id: `c_${Date.now()}` },
      ],
    })),
  
  soundEnabled: true,
  setSoundEnabled: (enabled) => set({ soundEnabled: enabled }),

  calculateTargets: (data) => {
    const weight = parseFloat(data.weight) || 70;
    const height = parseFloat(data.height) || 175;
    const age = parseFloat(data.age) || 25;
    
    // 1. Calculate Daily Protein Goal
    // Higher goals & higher experience demand more protein
    let proteinFactor = 1.6; // Base multiplier (1.6g per kg)
    if (data.goal === "Muscle Gain" || data.goal === "Lean Bulk") {
      proteinFactor = data.experience === "Advanced" ? 2.2 : data.experience === "Intermediate" ? 2.0 : 1.8;
    } else if (data.goal === "Weight Loss") {
      proteinFactor = 2.0; // preserve muscle while losing fat
    } else if (data.goal === "Weight Gain") {
      proteinFactor = 1.8;
    }
    const proteinGoal = Math.round(weight * proteinFactor);

    // 2. Calculate Calories (Mifflin-St Jeor)
    let bmr = 0;
    if (data.gender === "Male") {
      bmr = 10 * weight + 6.25 * height - 5 * age + 5;
    } else if (data.gender === "Female") {
      bmr = 10 * weight + 6.25 * height - 5 * age - 161;
    } else {
      bmr = 10 * weight + 6.25 * height - 5 * age - 78; // average offset
    }

    // Activity Multipliers
    let activityMultiplier = 1.2;
    if (data.activityLevel === "Light") activityMultiplier = 1.375;
    else if (data.activityLevel === "Moderate") activityMultiplier = 1.55;
    else if (data.activityLevel === "Active") activityMultiplier = 1.725;
    else if (data.activityLevel === "Extreme") activityMultiplier = 1.9;

    const tdee = bmr * activityMultiplier;

    // Adjust calories based on goal
    let calorieGoal = Math.round(tdee);
    if (data.goal === "Weight Loss") {
      calorieGoal = Math.round(tdee - 500); // 500 calorie deficit
    } else if (data.goal === "Weight Gain" || data.goal === "Lean Bulk") {
      calorieGoal = Math.round(tdee + 400); // 400 calorie surplus
    } else if (data.goal === "Muscle Gain") {
      calorieGoal = Math.round(tdee + 150); // slight surplus for body recomposition
    }

    // Minimum safety threshold
    calorieGoal = Math.max(calorieGoal, data.gender === "Female" ? 1200 : 1500);

    // 3. Water Goal
    // Standard formula: 35ml per kg of bodyweight
    let waterGoal = Math.round(weight * 35);
    // Add extra based on activity level
    if (data.activityLevel === "Active" || data.activityLevel === "Extreme") {
      waterGoal += 500; // +500ml
    }
    
    return {
      proteinGoal,
      calorieGoal,
      waterGoal,
    };
  },
}));
