import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { db } from "@/lib/db";
import { id } from "@instantdb/react-native";
import { GlassCard } from "@/components/GlassCard";
import { playMemeSound } from "@/constants/MemeLibrary";
import { ArrowLeft, Plus, Check, RefreshCw, Copy } from "lucide-react-native";

interface DietMeal {
  id: string;
  type: string;
  name: string;
  protein: number;
  calories: number;
  carbs: number;
  fat: number;
  quantity: string;
}

const VEG_MEALS: Record<string, DietMeal[]> = {
  Economy: [
    { id: "v1", type: "Breakfast", name: "Oats with Milk & Banana", protein: 14, calories: 340, carbs: 54, fat: 8, quantity: "1 bowl" },
    { id: "v2", type: "Lunch", name: "Moong Dal & Rice with Curd", protein: 16, calories: 420, carbs: 68, fat: 6, quantity: "1 plate" },
    { id: "v3", type: "Pre Workout", name: "Roasted Chana & Almonds", protein: 10, calories: 180, carbs: 24, fat: 8, quantity: "50g" },
    { id: "v4", type: "Post Workout", name: "Soya Chunks Stir Fry", protein: 26, calories: 210, carbs: 16, fat: 2, quantity: "50g raw" },
    { id: "v5", type: "Dinner", name: "Paneer Bhurji & Roti", protein: 22, calories: 480, carbs: 36, fat: 24, quantity: "100g paneer" },
  ],
  Moderate: [
    { id: "v6", type: "Breakfast", name: "Double Whey Shake & Oats", protein: 35, calories: 380, carbs: 40, fat: 6, quantity: "1.5 scoops" },
    { id: "v7", type: "Lunch", name: "Paneer Rice & Moong Dal", protein: 26, calories: 550, carbs: 60, fat: 22, quantity: "120g paneer" },
    { id: "v8", type: "Pre Workout", name: "Banana with Peanut Butter Toast", protein: 10, calories: 290, carbs: 36, fat: 16, quantity: "2 slices" },
    { id: "v9", type: "Post Workout", name: "Whey Isolate & Greek Yogurt", protein: 32, calories: 220, carbs: 8, fat: 1, quantity: "1 scoop" },
    { id: "v10", type: "Dinner", name: "Soya Chunks Curry & Brown Rice", protein: 36, calories: 460, carbs: 52, fat: 4, quantity: "80g soya" },
  ],
  Premium: [
    { id: "v11", type: "Breakfast", name: "Avocado Toast & Whey Shake", protein: 30, calories: 420, carbs: 28, fat: 22, quantity: "1 serving" },
    { id: "v12", type: "Lunch", name: "Tofu Quinoa Bowl with Broccoli", protein: 28, calories: 480, carbs: 44, fat: 14, quantity: "150g tofu" },
    { id: "v13", type: "Pre Workout", name: "Almond Butter & Rice Cakes", protein: 8, calories: 240, carbs: 22, fat: 14, quantity: "3 cakes" },
    { id: "v14", type: "Post Workout", name: "Premium Plant Protein & Fruit", protein: 26, calories: 190, carbs: 20, fat: 2, quantity: "1 scoop" },
    { id: "v15", type: "Dinner", name: "Grilled Paneer, Asparagus & Quinoa", protein: 32, calories: 590, carbs: 32, fat: 26, quantity: "150g paneer" },
  ]
};

const NON_VEG_MEALS: Record<string, DietMeal[]> = {
  Economy: [
    { id: "n1", type: "Breakfast", name: "4 Boiled Eggs & Toast", protein: 24, calories: 360, carbs: 24, fat: 20, quantity: "4 eggs" },
    { id: "n2", type: "Lunch", name: "Chicken Liver & White Rice", protein: 32, calories: 450, carbs: 48, fat: 12, quantity: "150g liver" },
    { id: "n3", type: "Pre Workout", name: "Black Coffee & Banana", protein: 2, calories: 105, carbs: 27, fat: 0.3, quantity: "1 medium" },
    { id: "n4", type: "Post Workout", name: "Boiled Egg Whites & Oats", protein: 20, calories: 260, carbs: 32, fat: 3, quantity: "5 egg whites" },
    { id: "n5", type: "Dinner", name: "Minced Chicken & Roti", protein: 35, calories: 510, carbs: 42, fat: 14, quantity: "150g chicken" },
  ],
  Moderate: [
    { id: "n6", type: "Breakfast", name: "Scrambled Eggs, Oats & Milk", protein: 28, calories: 440, carbs: 36, fat: 18, quantity: "3 eggs" },
    { id: "n7", type: "Lunch", name: "Grilled Chicken Breast & Rice", protein: 45, calories: 580, carbs: 54, fat: 8, quantity: "150g chicken" },
    { id: "n8", type: "Pre Workout", name: "Peanut Butter Toast & Honey", protein: 10, calories: 280, carbs: 32, fat: 16, quantity: "2 slices" },
    { id: "n9", type: "Post Workout", name: "Whey Protein & 2 Bananas", protein: 27, calories: 330, carbs: 56, fat: 2, quantity: "1 scoop" },
    { id: "n10", type: "Dinner", name: "Fish Fillet (Basa) & Sweet Potato", protein: 32, calories: 410, carbs: 38, fat: 8, quantity: "150g fish" },
  ],
  Premium: [
    { id: "n11", type: "Breakfast", name: "Salmon Scrambled Eggs & Avocado", protein: 34, calories: 510, carbs: 6, fat: 38, quantity: "3 eggs, 50g salmon" },
    { id: "n12", type: "Lunch", name: "Premium Salmon Steak & Quinoa", protein: 42, calories: 620, carbs: 40, fat: 28, quantity: "180g salmon" },
    { id: "n13", type: "Pre Workout", name: "Whey Isolate & Rice Krispies", protein: 26, calories: 220, carbs: 24, fat: 1, quantity: "1 serving" },
    { id: "n14", type: "Post Workout", name: "Chicken Breast Salad & Fruit", protein: 48, calories: 390, carbs: 20, fat: 6, quantity: "200g chicken" },
    { id: "n15", type: "Dinner", name: "Grilled Beef Steak & Asparagus", protein: 46, calories: 680, carbs: 12, fat: 42, quantity: "200g steak" },
  ]
};

export default function DietPlannerScreen() {
  const router = useRouter();
  const { user } = db.useAuth();
  const todayStr = new Date().toISOString().split("T")[0];

  // Queries
  const { isLoading: isUserLoading, data: userData } = db.useQuery(
    user
      ? {
          $users: { $: { where: { id: user.id } } },
        }
      : null
  );

  const [meals, setMeals] = useState<DietMeal[]>([]);
  const [isLogged, setIsLogged] = useState(false);

  const currentUser = userData?.$users?.[0];
  const budget = currentUser?.dailyBudget || "Moderate";
  const pref = currentUser?.dietaryPreference || "Non-Vegetarian";

  useEffect(() => {
    // Scaffold meal plan templates matching user profile
    const templates = pref === "Vegetarian" ? VEG_MEALS : NON_VEG_MEALS;
    const scaffolded = templates[budget] || templates["Moderate"];
    setMeals(scaffolded);
  }, [currentUser]);

  if (isUserLoading) {
    return (
      <View className="flex-1 bg-black justify-center items-center">
        <ActivityIndicator size="large" color="#10b981" />
        <Text className="text-zinc-500 mt-3 font-semibold">Creating personalized recipes...</Text>
      </View>
    );
  }

  // Bulk Log Diet Template
  const handleLogAllMeals = async () => {
    if (!user || meals.length === 0) return;
    try {
      const transactions = meals.map((m) =>
        db.tx.meals[id()]
          .update({
            date: todayStr,
            timestamp: Date.now(),
            foodName: m.name,
            protein: m.protein,
            calories: m.calories,
            carbs: m.carbs,
            fat: m.fat,
            mealType: m.type,
          })
          .link({ user: user.id })
      );

      // Reward XP (20 XP)
      const currentXP = (currentUser?.xp || 0) + 20;
      const currentLevel = currentUser?.level || 1;
      const xpNeeded = currentLevel * 100;

      let nextLevel = currentLevel;
      let nextXP = currentXP;
      if (nextXP >= xpNeeded) {
        nextLevel += 1;
        nextXP -= xpNeeded;
      }

      await db.transact([
        ...transactions,
        db.tx.$users[user.id].update({
          xp: nextXP,
          level: nextLevel,
        }),
      ]);
      setIsLogged(true);
      playMemeSound(1);
    } catch (err) {
      console.error(err);
    }
  };

  // Replace Meal with alternative item
  const handleReplaceMeal = (idx: number) => {
    const updated = [...meals];
    // Simple alternative mapping
    const alternatives = [
      { name: "Soya Chunks & Salad", protein: 28, calories: 190, carbs: 14, fat: 1 },
      { name: "Whey & Peanut Butter Shake", protein: 33, calories: 310, carbs: 8, fat: 16 },
      { name: "Boiled Eggs & Spinach", protein: 18, calories: 210, carbs: 2, fat: 14 },
      { name: "Chicken Salad Bowl", protein: 36, calories: 290, carbs: 8, fat: 10 },
      { name: "Tofu Stir Fry & Rice", protein: 20, calories: 380, carbs: 42, fat: 12 },
    ];
    const alt = alternatives[Math.floor(Math.random() * alternatives.length)];
    updated[idx] = {
      ...updated[idx],
      name: alt.name,
      protein: alt.protein,
      calories: alt.calories,
      carbs: alt.carbs,
      fat: alt.fat,
    };
    setMeals(updated);
    playMemeSound(2);
  };

  // Calculate plan totals
  let totalProtein = 0;
  let totalCalories = 0;
  meals.forEach((m) => {
    totalProtein += m.protein;
    totalCalories += m.calories;
  });

  return (
    <View className="flex-1 bg-black">
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: Platform.OS === "ios" ? 64 : 40, paddingBottom: 40 }}>
        {/* Navigation back */}
        <View className="flex-row items-center mb-6">
          <TouchableOpacity onPress={() => router.back()} className="flex-row items-center bg-zinc-900/60 border border-white/10 rounded-xl px-3 py-2 mr-4">
            <ArrowLeft size={16} color="#ffffff" />
          </TouchableOpacity>
          <Text className="text-white text-2xl font-black">AI Diet Planner</Text>
        </View>

        {/* Profile targets summary card */}
        <GlassCard className="p-5 mb-5 border border-white/10" intensity="medium">
          <Text className="text-zinc-500 font-bold text-xs uppercase tracking-wider">Plan Target Calibration</Text>
          <Text className="text-white text-lg font-black mt-1">
            Goal: {pref} ({budget} budget)
          </Text>
          <View className="flex-row justify-between items-center mt-4">
            <View>
              <Text className="text-zinc-400 text-xs">Total Protein</Text>
              <Text className="text-emerald-500 text-2xl font-black mt-1">{totalProtein}g</Text>
            </View>
            <View>
              <Text className="text-zinc-400 text-xs">Total Calories</Text>
              <Text className="text-blue-500 text-2xl font-black mt-1">{totalCalories} kcal</Text>
            </View>
          </View>
        </GlassCard>

        {/* List of recommended meals */}
        <Text className="text-white text-base font-bold mb-3">Today's Scaffolded Menu</Text>
        <GlassCard className="p-4 mb-5 border border-white/10">
          {meals.map((meal, idx) => (
            <View key={meal.id} className="flex-row justify-between items-center py-4 border-b border-white/5 last:border-b-0">
              <View className="flex-1 mr-4">
                <Text className="text-zinc-500 text-xs font-bold uppercase tracking-wider">{meal.type}</Text>
                <Text className="text-white text-base font-bold mt-1">{meal.name}</Text>
                <Text className="text-zinc-400 text-xs mt-1">
                  Qty: {meal.quantity} • P: {meal.protein}g • C: {meal.calories} kcal
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => handleReplaceMeal(idx)}
                className="bg-zinc-900 border border-white/15 px-3 py-2 rounded-xl"
              >
                <RefreshCw size={14} color="#10b981" />
              </TouchableOpacity>
            </View>
          ))}
        </GlassCard>

        {/* Action triggers */}
        {isLogged ? (
          <GlassCard className="p-4 bg-emerald-950/20 border border-emerald-500/25 justify-center items-center flex-row gap-3">
            <Check size={20} color="#10b981" />
            <Text className="text-emerald-500 font-bold text-sm">All meals added to today's log! 🔥</Text>
          </GlassCard>
        ) : (
          <TouchableOpacity
            onPress={handleLogAllMeals}
            className="bg-emerald-500 rounded-2xl h-14 justify-center items-center flex-row gap-2 mt-2"
          >
            <Plus size={18} color="#000000" />
            <Text className="text-black font-black text-sm">Log Entire Template</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          onPress={() => {
            // Simulate copying previous day template
            setMeals(meals.map(m => ({ ...m, name: `${m.name} (Yesterday's)` })));
            playMemeSound(1);
          }}
          className="bg-zinc-900/60 border border-white/10 rounded-2xl h-14 justify-center items-center flex-row gap-2 mt-4"
        >
          <Copy size={16} color="#ffffff" />
          <Text className="text-white font-bold text-sm">Copy Previous Day Diet</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}
