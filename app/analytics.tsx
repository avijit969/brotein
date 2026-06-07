import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import Svg, { Path, Circle, Rect, Line, Defs, LinearGradient, Stop } from "react-native-svg";
import { db } from "@/lib/db";
import { GlassCard } from "@/components/GlassCard";
import { playMemeSound } from "@/constants/MemeLibrary";
import { ArrowLeft, Calendar, BarChart2, TrendingUp, Award } from "lucide-react-native";

export default function AnalyticsScreen() {
  const router = useRouter();
  const { user } = db.useAuth();

  // Queries
  const { isLoading: isUserLoading, data: userData } = db.useQuery(
    user
      ? {
          $users: { $: { where: { id: user.id } } },
        }
      : null
  );

  const { isLoading: isMealsLoading, data: mealsData } = db.useQuery(
    user
      ? {
          meals: {
            $: { where: { "user.id": user.id } },
          },
        }
      : null
  );

  const { isLoading: isWorkoutsLoading, data: workoutsData } = db.useQuery(
    user
      ? {
          workouts: {
            $: { where: { "user.id": user.id } },
          },
        }
      : null
  );

  // States
  const [filterPeriod, setFilterPeriod] = useState<"Weekly" | "Monthly">("Weekly");

  if (isUserLoading || isMealsLoading || isWorkoutsLoading) {
    return (
      <View className="flex-1 bg-black justify-center items-center">
        <ActivityIndicator size="large" color="#10b981" />
        <Text className="text-zinc-500 mt-3 font-semibold">Generating muscle coordinates...</Text>
      </View>
    );
  }

  const currentUser = userData?.$users?.[0];
  const proteinGoal = currentUser?.proteinGoal || 150;
  const currentWeight = currentUser?.weight || 70;

  const allMeals = mealsData?.meals || [];
  const allWorkouts = workoutsData?.workouts || [];

  // Generate date array for calculations
  const getPeriodDays = () => {
    const daysCount = filterPeriod === "Weekly" ? 7 : 30;
    const list: string[] = [];
    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      list.push(d.toISOString().split("T")[0]);
    }
    return list;
  };

  const periodDays = getPeriodDays();

  // Calculate daily protein stats
  const proteinStats = periodDays.map((dateStr) => {
    let sum = 0;
    allMeals
      .filter((m) => m.date === dateStr && m.foodName !== "Water")
      .forEach((m) => {
        sum += m.protein || 0;
      });
    return sum;
  });

  // Calculate daily workouts stats (1 if had workout, 0 if not)
  const workoutStats = periodDays.map((dateStr) => {
    const dailyCount = allWorkouts.filter((w) => w.date === dateStr).length;
    return dailyCount > 0 ? 1 : 0;
  }) as number[];

  // Custom SVG Line Chart generator
  const drawLineChart = (data: number[], goal: number, color: string) => {
    const chartHeight = 120;
    const chartWidth = 320;
    const padding = 15;

    const maxVal = Math.max(...data, goal, 10);
    const minVal = 0;

    const points = data.map((val, idx) => {
      const x = padding + (idx / (data.length - 1)) * (chartWidth - padding * 2);
      const y = chartHeight - padding - ((val - minVal) / (maxVal - minVal)) * (chartHeight - padding * 2);
      return { x, y };
    });

    let pathD = "";
    points.forEach((p, idx) => {
      if (idx === 0) pathD = `M ${p.x} ${p.y}`;
      else pathD += ` L ${p.x} ${p.y}`;
    });

    const goalY = chartHeight - padding - ((goal - minVal) / (maxVal - minVal)) * (chartHeight - padding * 2);

    return (
      <Svg width="100%" height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
        <Defs>
          <LinearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={color} stopOpacity="0.3" />
            <Stop offset="100%" stopColor={color} stopOpacity="0.0" />
          </LinearGradient>
        </Defs>

        {/* Goal line (dashed) */}
        <Line
          x1={padding}
          y1={goalY}
          x2={chartWidth - padding}
          y2={goalY}
          stroke="#ef4444"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />

        {/* Grid lines */}
        <Line
          x1={padding}
          y1={chartHeight - padding}
          x2={chartWidth - padding}
          y2={chartHeight - padding}
          stroke="rgba(255, 255, 255, 0.1)"
          strokeWidth="1"
        />

        {/* Gradient fill */}
        {points.length > 1 && (
          <Path
            d={`${pathD} L ${points[points.length - 1].x} ${chartHeight - padding} L ${points[0].x} ${chartHeight - padding} Z`}
            fill="url(#chartGrad)"
          />
        )}

        {/* Trend Line */}
        <Path d={pathD} fill="transparent" stroke={color} strokeWidth="3" />

        {/* Points indicator */}
        {points.map((p, idx) => (
          <Circle key={idx} cx={p.x} cy={p.y} r="4" fill={color} stroke="#000000" strokeWidth="1.5" />
        ))}
      </Svg>
    );
  };

  // Custom SVG Bar Chart generator for Workouts
  const drawBarChart = (data: number[]) => {
    const chartHeight = 100;
    const chartWidth = 320;
    const padding = 15;

    const barWidth = Math.max(4, (chartWidth - padding * 2) / data.length - 8);

    return (
      <Svg width="100%" height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
        {/* Baseline */}
        <Line
          x1={padding}
          y1={chartHeight - padding}
          x2={chartWidth - padding}
          y2={chartHeight - padding}
          stroke="rgba(255, 255, 255, 0.1)"
          strokeWidth="1"
        />

        {/* Draw bars */}
        {data.map((val, idx) => {
          const x = padding + idx * ((chartWidth - padding * 2) / data.length) + 4;
          const hasWorkout = val > 0;
          const h = hasWorkout ? 60 : 8;
          const y = chartHeight - padding - h;

          return (
            <Rect
              key={idx}
              x={x}
              y={y}
              width={barWidth}
              height={h}
              fill={hasWorkout ? "#10b981" : "rgba(255, 255, 255, 0.05)"}
              rx="3"
            />
          );
        })}
      </Svg>
    );
  };

  const totalWeeklyTrainingDays = workoutStats.reduce((acc, curr) => acc + curr, 0);

  return (
    <View className="flex-1 bg-black">
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: Platform.OS === "ios" ? 64 : 40, paddingBottom: 40 }}>
        {/* Navigation back */}
        <View className="flex-row items-center justify-between mb-6">
          <View className="flex-row items-center">
            <TouchableOpacity onPress={() => router.back()} className="flex-row items-center bg-zinc-900/60 border border-white/10 rounded-xl px-3 py-2 mr-4">
              <ArrowLeft size={16} color="#ffffff" />
            </TouchableOpacity>
            <Text className="text-white text-2xl font-black">Analytics</Text>
          </View>

          {/* Period filter buttons */}
          <View className="flex-row bg-zinc-900/80 p-1 rounded-xl border border-white/10">
            {(["Weekly", "Monthly"] as const).map((p) => (
              <TouchableOpacity
                key={p}
                onPress={() => {
                  setFilterPeriod(p);
                  playMemeSound(1);
                }}
                className={`px-3 py-1.5 rounded-lg ${filterPeriod === p ? "bg-emerald-500" : "bg-transparent"}`}
              >
                <Text className={`text-xs font-bold ${filterPeriod === p ? "text-black" : "text-zinc-400"}`}>
                  {p}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Quick analytics summary widgets */}
        <View className="flex-row gap-3 mb-5">
          <GlassCard className="flex-1 p-4 border border-white/10">
            <View className="flex-row items-center gap-2">
              <TrendingUp size={16} color="#10b981" />
              <Text className="text-zinc-500 text-xs font-bold uppercase tracking-wider">Active Weight</Text>
            </View>
            <Text className="text-white text-2xl font-black mt-2">{currentWeight} kg</Text>
          </GlassCard>

          <GlassCard className="flex-1 p-4 border border-white/10">
            <View className="flex-row items-center gap-2">
              <BarChart2 size={16} color="#10b981" />
              <Text className="text-zinc-500 text-xs font-bold uppercase tracking-wider">Trained Days</Text>
            </View>
            <Text className="text-white text-2xl font-black mt-2">
              {totalWeeklyTrainingDays} / {filterPeriod === "Weekly" ? 7 : 30}d
            </Text>
          </GlassCard>
        </View>

        {/* Protein intake graph */}
        <Text className="text-white text-base font-bold mb-3">Protein Consumption Trend</Text>
        <GlassCard className="p-4 mb-5 border border-white/10">
          <View className="mb-4 flex-row justify-between items-center">
            <Text className="text-zinc-400 text-xs font-semibold">Red dash: Daily Protein target ({proteinGoal}g)</Text>
            <Text className="text-emerald-500 text-xs font-bold">AVG: {Math.round(proteinStats.reduce((a,b)=>a+b,0) / proteinStats.length)}g</Text>
          </View>
          {drawLineChart(proteinStats, proteinGoal, "#10b981")}
        </GlassCard>

        {/* Workouts logged graph */}
        <Text className="text-white text-base font-bold mb-3">Gym Training Frequency</Text>
        <GlassCard className="p-4 mb-5 border border-white/10">
          <Text className="text-zinc-400 text-xs font-semibold mb-4">
            Consistency level: {Math.round((totalWeeklyTrainingDays / (filterPeriod === "Weekly" ? 7 : 30)) * 100)}%
          </Text>
          {drawBarChart(workoutStats)}
        </GlassCard>

        {/* Habit calendar metrics */}
        <Text className="text-white text-base font-bold mb-3">Streak Milestones</Text>
        <GlassCard className="p-4 mb-5 border border-white/10 flex-row items-center gap-4">
          <Award size={32} color="#10b981" />
          <View className="flex-1">
            <Text className="text-white font-bold text-sm">Level {currentUser?.level || 1} Gym Monster</Text>
            <Text className="text-zinc-500 text-xs mt-1">Keep hitting daily protein targets to level up and earn badges!</Text>
          </View>
        </GlassCard>
      </ScrollView>
    </View>
  );
}
