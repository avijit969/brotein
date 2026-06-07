import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { db } from "@/lib/db";
import { id } from "@instantdb/react-native";
import { GlassCard } from "@/components/GlassCard";
import { ProgressRing } from "@/components/ProgressRing";
import { HabitCalendar } from "@/components/HabitCalendar";
import { getRandomMessage, playMemeSound } from "@/constants/MemeLibrary";
import { Flame, Droplet, Dumbbell, Award, ArrowUpRight, Scale, TrendingUp, Info } from "lucide-react-native";

export default function HomeScreen() {
  const router = useRouter();
  const { user } = db.useAuth();

  const todayStr = new Date().toISOString().split("T")[0];

  // Database Queries
  const { isLoading: isUserLoading, data: userData } = db.useQuery(
    user
      ? {
          $users: {
            $: { where: { id: user.id } },
            streak: {},
          },
        }
      : null
  );

  const { isLoading: isMealsLoading, data: mealsData } = db.useQuery(
    user
      ? {
          meals: {
            $: { where: { "user.id": user.id, date: todayStr } },
          },
        }
      : null
  );

  const { isLoading: isWorkoutsLoading, data: workoutsData } = db.useQuery(
    user
      ? {
          workouts: {
            $: { where: { "user.id": user.id, date: todayStr } },
          },
        }
      : null
  );

  // Fetch all historical meals & workouts to build the contribution graph
  const { data: historyData } = db.useQuery(
    user
      ? {
          meals: {
            $: { where: { "user.id": user.id } },
          },
          workouts: {
            $: { where: { "user.id": user.id } },
          },
        }
      : null
  );

  // Local state
  const [gymQuote, setGymQuote] = useState({ text: "", category: "" });
  const [isLogWeightVisible, setIsLogWeightVisible] = useState(false);
  const [weightInput, setWeightInput] = useState("");

  useEffect(() => {
    // Pick a random motivation quote on load
    const q = getRandomMessage("Motivation", 1);
    setGymQuote({ text: q.text, category: q.category });
  }, []);

  if (isUserLoading || isMealsLoading || isWorkoutsLoading) {
    return (
      <View className="flex-1 bg-black justify-center items-center">
        <ActivityIndicator size="large" color="#10b981" />
        <Text className="text-zinc-500 mt-3 font-semibold">Refueling gym bottles...</Text>
      </View>
    );
  }

  const currentUser = userData?.$users?.[0];
  const todayMeals = mealsData?.meals || [];
  const todayWorkouts = workoutsData?.workouts || [];

  // 1. Calculations
  const proteinGoal = currentUser?.proteinGoal || 150;
  const calorieGoal = currentUser?.calorieGoal || 2000;
  const waterGoal = currentUser?.waterGoal || 2500;
  const currentWeight = currentUser?.weight || 70;
  const currentLevel = currentUser?.level || 1;
  const currentXP = currentUser?.xp || 0;
  
  // XP formula: Level * 100 for max XP
  const xpNeeded = currentLevel * 100;

  // Sum up today's foods (excluding Water logs)
  let todayProtein = 0;
  let todayCalories = 0;
  todayMeals.forEach((meal) => {
    if (meal.foodName !== "Water") {
      todayProtein += meal.protein || 0;
      todayCalories += meal.calories || 0;
    }
  });

  // Sum up today's water
  let todayWater = 0;
  todayMeals.forEach((meal) => {
    if (meal.foodName === "Water") {
      todayWater += meal.carbs || 0;
    }
  });

  // Streaks
  const userStreakObj = currentUser?.streak;
  const currentStreak = userStreakObj?.currentStreak || 0;
  const bestStreak = userStreakObj?.bestStreak || 0;

  // Workout state description
  const workoutLogged = todayWorkouts.length > 0;
  const activeWorkout = workoutLogged
    ? todayWorkouts.map((w) => w.exercise).join(", ")
    : "No exercises logged today.";

  // Log water helper (+250ml)
  const addWater = async (amount: number) => {
    if (!user) return;
    try {
      await db.transact([
        db.tx.meals[id()]
          .update({
            date: todayStr,
            timestamp: Date.now(),
            foodName: "Water",
            protein: 0,
            calories: 0,
            carbs: amount,
            fat: 0,
            mealType: "Water",
          })
          .link({ user: user.id }),
      ]);
      playMemeSound(1);
    } catch (err) {
      console.error(err);
    }
  };

  // Log weight helper
  const handleUpdateWeight = async () => {
    if (!user || !weightInput.trim()) return;
    const w = parseFloat(weightInput);
    if (isNaN(w) || w <= 0) return;

    try {
      await db.transact([db.tx.$users[user.id].update({ weight: w })]);
      setIsLogWeightVisible(false);
      setWeightInput("");
      playMemeSound(1);
    } catch (err) {
      console.error(err);
    }
  };

  // Build HabitCalendar contribution graph data
  const buildCalendarData = () => {
    const calendarData: Record<string, any> = {};
    if (!historyData) return calendarData;

    const allMeals = historyData.meals || [];
    const allWorkouts = historyData.workouts || [];

    const mealsByDate: Record<string, typeof allMeals> = {};
    allMeals.forEach((m) => {
      if (!mealsByDate[m.date]) mealsByDate[m.date] = [];
      mealsByDate[m.date].push(m);
    });

    const workoutsByDate: Record<string, typeof allWorkouts> = {};
    allWorkouts.forEach((w) => {
      if (!workoutsByDate[w.date]) workoutsByDate[w.date] = [];
      workoutsByDate[w.date].push(w);
    });

    const allDates = new Set([...Object.keys(mealsByDate), ...Object.keys(workoutsByDate)]);
    allDates.forEach((dateStr) => {
      const dayMeals = mealsByDate[dateStr] || [];
      const dayWorkouts = workoutsByDate[dateStr] || [];

      let prot = 0;
      let wat = 0;
      dayMeals.forEach((m) => {
        if (m.foodName === "Water") {
          wat += m.carbs || 0;
        } else {
          prot += m.protein || 0;
        }
      });

      calendarData[dateStr] = {
        dateString: dateStr,
        proteinActual: prot,
        proteinGoal: proteinGoal,
        proteinRatio: prot / proteinGoal,
        workoutCompleted: dayWorkouts.length > 0,
        workoutName: dayWorkouts.map((w) => w.exercise).join(", "),
        waterActual: wat,
        waterGoal: waterGoal,
        waterRatio: wat / waterGoal,
      };
    });

    return calendarData;
  };

  const contributionGraphData = buildCalendarData();

  return (
    <ScrollView className="flex-1 bg-black" contentContainerStyle={{ padding: 16, paddingTop: Platform.OS === "ios" ? 64 : 40, paddingBottom: 40 }}>
      {/* Top Profile / Level Bar */}
      <View className="flex-row justify-between items-center mb-5">
        <View>
          <Text className="text-zinc-500 text-sm font-semibold">Welcome back,</Text>
          <Text className="text-white text-2xl font-black">{currentUser?.name || "Gym Bro"}</Text>
        </View>
        <GlassCard className="flex-row items-center px-4 py-2 rounded-full border border-emerald-500/20 bg-emerald-500/5">
          <Award size={20} color="#10b981" />
          <Text className="text-emerald-500 text-sm font-black ml-1.5">Lv. {currentLevel}</Text>
        </GlassCard>
      </View>

      {/* Gamification Level Slider */}
      <GlassCard className="p-4 mb-4 border border-white/10">
        <View className="flex-row justify-between mb-2">
          <Text className="text-white text-sm">
            Tier:{" "}
            <Text className="text-emerald-500 font-bold">
              {currentLevel >= 50
                ? "Beast Mode"
                : currentLevel >= 25
                ? "Protein Monster"
                : currentLevel >= 10
                ? "Gym Rat"
                : "Beginner"}
            </Text>
          </Text>
          <Text className="text-zinc-400 text-xs">
            {currentXP} / {xpNeeded} XP
          </Text>
        </View>
        <View className="h-2 bg-zinc-900 rounded-full overflow-hidden">
          <View className="h-full bg-emerald-500 rounded-full" style={{ width: `${(currentXP / xpNeeded) * 100}%` }} />
        </View>
      </GlassCard>

      {/* Streak Fire Card */}
      <TouchableOpacity
        className="mb-4"
        onPress={() => router.push("/timeline")}
        activeOpacity={0.8}
      >
        <GlassCard className="flex-row items-center justify-between p-4 border border-emerald-500/20">
          <View className="flex-row items-center">
            <View className="bg-emerald-500/10 p-2.5 rounded-2xl border border-emerald-500/20">
              <Flame size={32} color="#10b981" fill="#10b981" />
            </View>
            <View className="ml-3">
              <Text className="text-zinc-500 text-xs font-semibold">Consistency Streak</Text>
              <Text className="text-white text-lg font-black">{currentStreak} Days Active</Text>
            </View>
          </View>
          <View className="bg-zinc-900/60 px-3 py-1.5 rounded-xl">
            <Text className="text-zinc-400 text-xs font-semibold">Best: {bestStreak}d</Text>
          </View>
        </GlassCard>
      </TouchableOpacity>

      {/* Glassmorphic Progress Rings (Protein & Calories) */}
      <GlassCard className="p-5 mb-4 border border-white/10">
        <Text className="text-white text-base font-bold mb-4">Today's Targets</Text>
        <View className="flex-row justify-around">
          {/* Protein Ring */}
          <View className="items-center">
            <ProgressRing
              size={120}
              strokeWidth={12}
              progress={todayProtein / proteinGoal}
              color="#10b981"
            >
              <Text className="text-white text-xl font-black">{todayProtein}g</Text>
              <Text className="text-zinc-500 text-3xs font-semibold uppercase tracking-wider">Protein</Text>
            </ProgressRing>
            <Text className="text-zinc-400 text-xs mt-2 font-semibold">Goal: {proteinGoal}g</Text>
          </View>

          {/* Calories Ring */}
          <View className="items-center">
            <ProgressRing
              size={120}
              strokeWidth={12}
              progress={todayCalories / calorieGoal}
              color="#3b82f6"
            >
              <Text className="text-white text-xl font-black">{todayCalories}</Text>
              <Text className="text-zinc-500 text-3xs font-semibold uppercase tracking-wider">Kcal</Text>
            </ProgressRing>
            <Text className="text-zinc-400 text-xs mt-2 font-semibold">Goal: {calorieGoal}</Text>
          </View>
        </View>
      </GlassCard>

      {/* Water Hydration Tracker */}
      <GlassCard className="p-4 mb-4 border border-white/10">
        <View className="flex-row justify-between items-center mb-3">
          <View>
            <Text className="text-white text-base font-bold">Water Tracker</Text>
            <Text className="text-zinc-400 text-xs mt-0.5">{todayWater}ml / {waterGoal}ml logged</Text>
          </View>
          <Droplet size={24} color="#10b981" fill={todayWater > 0 ? "#10b981" : "transparent"} />
        </View>
        
        <View className="h-1.5 bg-zinc-900 rounded-full mb-4 overflow-hidden">
          <View className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.min(100, (todayWater / waterGoal) * 100)}%` }} />
        </View>

        <View className="flex-row gap-3">
          <TouchableOpacity className="flex-1 bg-zinc-900 border border-white/5 h-11 rounded-xl justify-center items-center" onPress={() => addWater(250)}>
            <Text className="text-white font-bold text-xs">+250 ml</Text>
          </TouchableOpacity>
          <TouchableOpacity className="flex-1 bg-zinc-900 border border-white/5 h-11 rounded-xl justify-center items-center" onPress={() => addWater(500)}>
            <Text className="text-white font-bold text-xs">+500 ml</Text>
          </TouchableOpacity>
        </View>
      </GlassCard>

      {/* Workout Widget */}
      <TouchableOpacity
        onPress={() => router.push("/(tabs)/workouts")}
        activeOpacity={0.8}
        className="mb-4"
      >
        <GlassCard className="p-4 border border-white/10">
          <View className="flex-row items-center">
            <View className="bg-emerald-500/10 p-2.5 rounded-2xl">
              <Dumbbell size={22} color="#10b981" />
            </View>
            <View className="flex-1 ml-3">
              <Text className="text-white text-base font-bold">Today's Gym Workout</Text>
              <Text className="text-zinc-400 text-xs mt-0.5" numberOfLines={1}>
                {workoutLogged ? activeWorkout : "Hit the iron, bro! No exercises logged yet."}
              </Text>
            </View>
            <ArrowUpRight size={18} color="#6b7280" />
          </View>
        </GlassCard>
      </TouchableOpacity>

      {/* Body Weight Tracker */}
      <GlassCard className="p-4 mb-4 border border-white/10">
        <View className="flex-row items-center justify-between">
          <Scale size={20} color="#10b981" />
          <Text className="text-white text-base font-bold flex-1 ml-2.5">Body Weight: {currentWeight} kg</Text>
          <TouchableOpacity
            className="bg-zinc-900 px-3 py-1.5 rounded-xl border border-white/5"
            onPress={() => setIsLogWeightVisible(!isLogWeightVisible)}
          >
            <Text className="text-emerald-500 text-xs font-bold">Update</Text>
          </TouchableOpacity>
        </View>

        {isLogWeightVisible && (
          <View className="flex-row mt-3 gap-2">
            <TextInput
              className="flex-1 bg-zinc-900 border border-white/10 rounded-xl color-white px-3 h-10 text-sm"
              placeholder="e.g. 70.5"
              placeholderTextColor="#4b5563"
              keyboardType="numeric"
              value={weightInput}
              onChangeText={setWeightInput}
            />
            <TouchableOpacity className="bg-emerald-500 rounded-xl px-4 h-10 justify-center items-center" onPress={handleUpdateWeight}>
              <Text className="text-black font-bold text-xs">Save</Text>
            </TouchableOpacity>
          </View>
        )}
      </GlassCard>

      {/* Habit contribution calendar */}
      <HabitCalendar daysData={contributionGraphData} />

      {/* Motivational Quote Widget */}
      <GlassCard className="p-4 mb-4 border border-white/5" intensity="dark">
        <View className="flex-row items-center mb-2">
          <Info size={16} color="#10b981" />
          <Text className="text-emerald-500 text-3xs font-black uppercase tracking-wider ml-1.5">{gymQuote.category} Bro advice</Text>
        </View>
        <Text className="text-zinc-200 text-sm font-semibold italic leading-5">"{gymQuote.text}"</Text>
      </GlassCard>

      {/* Navigation Buttons for details */}
      <View className="flex-row gap-3 mb-5">
        <TouchableOpacity
          className="flex-1 bg-zinc-900 border border-white/10 rounded-2xl py-3.5 items-center justify-center flex-row gap-1.5"
          onPress={() => router.push("/diet-planner")}
        >
          <TrendingUp size={18} color="#10b981" />
          <Text className="text-white font-bold text-xs uppercase tracking-wider">AI Diet Planner</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          className="flex-1 bg-zinc-900 border border-white/10 rounded-2xl py-3.5 items-center justify-center flex-row gap-1.5"
          onPress={() => router.push("/analytics")}
        >
          <ArrowUpRight size={18} color="#10b981" />
          <Text className="text-white font-bold text-xs uppercase tracking-wider">Deep Analytics</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
