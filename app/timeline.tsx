import React from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { db } from "@/lib/db";
import { GlassCard } from "@/components/GlassCard";
import { playMemeSound } from "@/constants/MemeLibrary";
import { ArrowLeft, Flame, Calendar, Dumbbell, Sparkles } from "lucide-react-native";

export default function TimelineScreen() {
  const router = useRouter();
  const { user } = db.useAuth();

  // Queries
  const { isLoading: isPhotosLoading, data: photosData } = db.useQuery(
    user
      ? {
          photos: {
            $: { where: { "user.id": user.id } },
            image: {},
          },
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

  if (isPhotosLoading || isMealsLoading || isWorkoutsLoading) {
    return (
      <View className="flex-1 bg-black justify-center items-center">
        <ActivityIndicator size="large" color="#10b981" />
        <Text className="text-zinc-500 mt-3 font-semibold">Developing camera rolls...</Text>
      </View>
    );
  }

  const allPhotos = (photosData?.photos || []).sort((a, b) => b.timestamp - a.timestamp); // latest first
  const allMeals = mealsData?.meals || [];
  const allWorkouts = workoutsData?.workouts || [];

  // Helper to extract macros for a specific day
  const getDayStats = (dateStr: string) => {
    let proteinSum = 0;
    allMeals
      .filter((m) => m.date === dateStr && m.foodName !== "Water")
      .forEach((m) => {
        proteinSum += m.protein || 0;
      });

    const hasWorkout = allWorkouts.some((w) => w.date === dateStr);
    return { protein: proteinSum, hasWorkout };
  };

  const getPhotoUri = (photo: any) => {
    if (!photo) return null;
    if (photo.image?.url) return photo.image.url;
    return photo.localUri || "https://picsum.photos/400/500";
  };

  return (
    <View className="flex-1 bg-black">
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: Platform.OS === "ios" ? 64 : 40, paddingBottom: 40 }}>
        {/* Navigation header */}
        <View className="flex-row items-center mb-6">
          <TouchableOpacity onPress={() => router.back()} className="flex-row items-center bg-zinc-900/60 border border-white/10 rounded-xl px-3 py-2 mr-4">
            <ArrowLeft size={16} color="#ffffff" />
          </TouchableOpacity>
          <Text className="text-white text-2xl font-black">Transformation Feed</Text>
        </View>

        {allPhotos.length === 0 ? (
          <GlassCard className="p-8 items-center border border-white/10 justify-center min-h-[300px]">
            <Calendar size={48} color="#4b5563" />
            <Text className="text-white font-black text-base mt-4">Feed is Empty</Text>
            <Text className="text-zinc-500 text-xs text-center mt-2 px-6">
              Go to the Progress tab and snap your front, side, or back photos to build your Instagram-style timeline feed!
            </Text>
            <TouchableOpacity
              onPress={() => {
                router.replace("/(tabs)/transformation");
                playMemeSound(1);
              }}
              className="bg-emerald-500 rounded-xl px-5 py-3 mt-6"
            >
              <Text className="text-black font-bold text-xs uppercase tracking-wider">Take Photo Now</Text>
            </TouchableOpacity>
          </GlassCard>
        ) : (
          allPhotos.map((photo) => {
            const stats = getDayStats(photo.date);
            const imageUri = getPhotoUri(photo);

            return (
              <GlassCard key={photo.id} className="mb-6 p-4 border border-white/10 relative">
                {/* Photo Header */}
                <View className="flex-row justify-between items-center mb-3">
                  <View className="flex-row items-center gap-2">
                    <Calendar size={14} color="#10b981" />
                    <Text className="text-white text-sm font-black">
                      {new Date(photo.date).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </Text>
                  </View>
                  <View className="bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg">
                    <Text className="text-emerald-500 text-2xs font-bold uppercase tracking-wider">{photo.pose} View</Text>
                  </View>
                </View>

                {/* Main Photo container */}
                <View className="w-full h-80 rounded-[18px] overflow-hidden bg-zinc-950 border border-white/5">
                  <Image source={{ uri: imageUri }} className="w-full h-full" resizeMode="cover" />
                </View>

                {/* Day Stats Footer details */}
                <View className="flex-row justify-between items-center mt-4 pt-3 border-t border-white/5">
                  <View>
                    <Text className="text-zinc-500 text-2xs font-bold uppercase">Logged Weight</Text>
                    <Text className="text-white text-base font-black mt-0.5">{photo.weight} kg</Text>
                  </View>
                  
                  <View>
                    <Text className="text-zinc-500 text-2xs font-bold uppercase">Daily Protein</Text>
                    <Text className="text-emerald-500 text-base font-black mt-0.5">{stats.protein}g</Text>
                  </View>

                  <View className="items-end">
                    <Text className="text-zinc-500 text-2xs font-bold uppercase">Workout Day</Text>
                    <View className="flex-row items-center gap-1 mt-0.5">
                      <Dumbbell size={14} color={stats.hasWorkout ? "#10b981" : "#ef4444"} />
                      <Text className={`text-xs font-black ${stats.hasWorkout ? "text-emerald-500" : "text-red-500"}`}>
                        {stats.hasWorkout ? "Done" : "Missed"}
                      </Text>
                    </View>
                  </View>
                </View>
              </GlassCard>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}
