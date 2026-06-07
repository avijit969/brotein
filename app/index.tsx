import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { db } from "@/lib/db";
import { id } from "@instantdb/react-native";
import { useBroteinStore } from "@/hooks/useBroteinStore";
import { GlassCard } from "@/components/GlassCard";
import { Flame, Mail, Lock, User, Calendar, Ruler, Award, Dumbbell, Sparkles, ChevronRight, ChevronLeft } from "lucide-react-native";

export default function Index() {
  const router = useRouter();
  const { isLoading: isAuthLoading, user } = db.useAuth();
  
  // Zustand onboarding store
  const {
    onboardingStep,
    onboardingData,
    setOnboardingStep,
    updateOnboardingData,
    calculateTargets,
    resetOnboarding
  } = useBroteinStore();

  // Local component states
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sentCode, setSentCode] = useState(false);
  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);
  const [localAuthError, setLocalAuthError] = useState("");
  const [isGuestMode, setIsGuestMode] = useState(false);
  const [isSavingOnboarding, setIsSavingOnboarding] = useState(false);

  // Query database user record to check if onboarded
  const { isLoading: isQueryLoading, data } = db.useQuery(
    user
      ? {
          $users: {
            $: { where: { id: user.id } },
          },
        }
      : null
  );

  const dbUser = data?.$users?.[0];

  useEffect(() => {
    if (user && dbUser && dbUser.isOnboarded) {
      router.replace("/(tabs)/home");
    }
  }, [user, dbUser]);

  // Auth: Send Magic Code
  const handleSendCode = async () => {
    if (!email.trim() || !email.includes("@")) {
      setLocalAuthError("Please enter a valid email address.");
      return;
    }
    setIsSubmittingAuth(true);
    setLocalAuthError("");
    try {
      await db.auth.sendMagicCode({ email: email.trim().toLowerCase() });
      setSentCode(true);
    } catch (err: any) {
      setLocalAuthError(err.message || "Failed to send verification code.");
    } finally {
      setIsSubmittingAuth(false);
    }
  };

  // Auth: Verify Magic Code
  const handleVerifyCode = async () => {
    if (!code.trim() || code.length < 6) {
      setLocalAuthError("Please enter the 6-digit code.");
      return;
    }
    setIsSubmittingAuth(true);
    setLocalAuthError("");
    try {
      await db.auth.signInWithMagicCode({ email: email.trim().toLowerCase(), code: code.trim() });
    } catch (err: any) {
      setLocalAuthError(err.message || "Invalid or expired verification code.");
    } finally {
      setIsSubmittingAuth(false);
    }
  };

  // Guest Mode bypass
  const handleGuestLogin = () => {
    const guestEmail = `guest_${Math.floor(Math.random() * 1000000)}@brotein.app`;
    setEmail(guestEmail);
    setIsGuestMode(true);
  };

  const handleGuestOnboardingComplete = async () => {
    setIsSavingOnboarding(true);
    try {
      const guestId = id();
      const targets = calculateTargets(onboardingData);
      
      await db.transact([
        db.tx.$users[guestId].update({
          email: email,
          name: onboardingData.name || "Gym Bro",
          age: parseInt(onboardingData.age) || 25,
          gender: onboardingData.gender,
          weight: parseFloat(onboardingData.weight) || 70,
          height: parseFloat(onboardingData.height) || 175,
          goal: onboardingData.goal,
          activityLevel: onboardingData.activityLevel,
          experience: onboardingData.experience,
          dietaryPreference: onboardingData.dietaryPreference,
          dailyBudget: onboardingData.dailyBudget,
          proteinGoal: targets.proteinGoal,
          calorieGoal: targets.calorieGoal,
          waterGoal: targets.waterGoal,
          xp: 0,
          level: 1,
          isOnboarded: true,
          type: "guest",
        }),
        db.tx.streaks[id()].update({
          currentStreak: 0,
          bestStreak: 0,
          lastActiveDate: "",
        }).link({ user: guestId })
      ]);
      
      router.replace("/(tabs)/home");
    } catch (err) {
      console.error(err);
    } finally {
      setIsSavingOnboarding(false);
    }
  };

  const handleOnboardingComplete = async () => {
    if (!user) return;
    setIsSavingOnboarding(true);
    try {
      const targets = calculateTargets(onboardingData);
      
      await db.transact([
        db.tx.$users[user.id].update({
          name: onboardingData.name || "Gym Bro",
          age: parseInt(onboardingData.age) || 25,
          gender: onboardingData.gender,
          weight: parseFloat(onboardingData.weight) || 70,
          height: parseFloat(onboardingData.height) || 175,
          goal: onboardingData.goal,
          activityLevel: onboardingData.activityLevel,
          experience: onboardingData.experience,
          dietaryPreference: onboardingData.dietaryPreference,
          dailyBudget: onboardingData.dailyBudget,
          proteinGoal: targets.proteinGoal,
          calorieGoal: targets.calorieGoal,
          waterGoal: targets.waterGoal,
          xp: 20, 
          level: 1,
          isOnboarded: true,
          type: "user",
        }),
        db.tx.streaks[id()].update({
          currentStreak: 0,
          bestStreak: 0,
          lastActiveDate: "",
        }).link({ user: user.id }),
        db.tx.achievements[id()].update({
          badge: "Bronze",
          xpReward: 20,
          unlockedAt: Date.now()
        }).link({ user: user.id })
      ]);
    } catch (err: any) {
      setLocalAuthError(err.message || "Failed to save onboarding targets.");
    } finally {
      setIsSavingOnboarding(false);
    }
  };

  if (isAuthLoading || (user && isQueryLoading)) {
    return (
      <View className="flex-1 bg-black justify-center items-center">
        <ActivityIndicator size="large" color="#10b981" />
        <Text className="text-zinc-500 mt-3 font-semibold">Connecting to Gym Bro HQ...</Text>
      </View>
    );
  }

  if (!user && !isGuestMode) {
    return (
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1 bg-black"
      >
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 24, paddingTop: Platform.OS === "ios" ? 80 : 40, paddingBottom: 40 }}>
          <View className="items-center mb-10">
            <View className="bg-emerald-500/10 p-4 rounded-[30px] border border-emerald-500/25 mb-4">
              <Flame size={48} color="#10b981" />
            </View>
            <Text className="text-white text-4xl font-black tracking-tighter">Brotein</Text>
            <Text className="text-zinc-500 text-base mt-1 font-semibold">Your Gym Bro in Your Pocket</Text>
          </View>

          <GlassCard className="p-6 border border-white/10">
            <Text className="text-white text-xl font-bold">Welcome back, Bro!</Text>
            <Text className="text-zinc-500 text-sm mb-6 mt-1">Let's get those gains today.</Text>

            {localAuthError ? (
              <View className="bg-red-500/10 border border-red-500/25 p-3 rounded-xl mb-5">
                <Text className="text-red-500 text-sm text-center">{localAuthError}</Text>
              </View>
            ) : null}

            {!sentCode ? (
              <View>
                <View className="flex-row items-center bg-white/5 rounded-2xl border border-white/10 px-4 h-14 mb-4">
                  <Mail size={18} color="#6b7280" className="mr-3" />
                  <TextInput
                    className="flex-1 color-white text-base"
                    placeholder="Enter your email"
                    placeholderTextColor="#6b7280"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>

                <TouchableOpacity
                  className="bg-emerald-500 rounded-2xl h-14 justify-center items-center shadow-lg shadow-emerald-500/30"
                  onPress={handleSendCode}
                  disabled={isSubmittingAuth}
                >
                  {isSubmittingAuth ? (
                    <ActivityIndicator color="#ffffff" size="small" />
                  ) : (
                    <Text className="text-black font-black text-base">Send Magic Code</Text>
                  )}
                </TouchableOpacity>
              </View>
            ) : (
              <View>
                <Text className="text-zinc-400 text-sm text-center mb-4">We sent a verification code to {email}</Text>
                <View className="flex-row items-center bg-white/5 rounded-2xl border border-white/10 px-4 h-14 mb-4">
                  <Lock size={18} color="#6b7280" className="mr-3" />
                  <TextInput
                    className="flex-1 color-white text-base"
                    placeholder="Enter 6-digit code"
                    placeholderTextColor="#6b7280"
                    value={code}
                    onChangeText={setCode}
                    keyboardType="number-pad"
                    maxLength={6}
                  />
                </View>

                <TouchableOpacity
                  className="bg-emerald-500 rounded-2xl h-14 justify-center items-center shadow-lg shadow-emerald-500/30"
                  onPress={handleVerifyCode}
                  disabled={isSubmittingAuth}
                >
                  {isSubmittingAuth ? (
                    <ActivityIndicator color="#ffffff" size="small" />
                  ) : (
                    <Text className="text-black font-black text-base">Verify & Log In</Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  className="h-14 justify-center items-center mt-2"
                  onPress={() => setSentCode(false)}
                >
                  <Text className="text-zinc-400 text-sm font-semibold">Back to Email</Text>
                </TouchableOpacity>
              </View>
            )}

            <View className="flex-row items-center my-6">
              <View className="flex-1 h-[1px] bg-white/10" />
              <Text className="text-zinc-600 px-4 text-xs font-bold">OR</Text>
              <View className="flex-1 h-[1px] bg-white/10" />
            </View>

            <TouchableOpacity className="bg-white/5 rounded-2xl h-14 justify-center items-center border border-white/10" onPress={handleGuestLogin}>
              <Text className="text-white text-sm font-bold">Continue in Guest Mode</Text>
            </TouchableOpacity>
          </GlassCard>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  const stepsCount = 8;

  const renderOnboardingStep = () => {
    switch (onboardingStep) {
      case 0:
        return (
          <View className="min-h-[320px]">
            <User size={40} color="#10b981" className="self-center mb-4" />
            <Text className="text-white text-2xl font-black text-center">What should we call you, Bro?</Text>
            <Text className="text-zinc-500 text-sm text-center mt-1.5 mb-8 font-semibold">Your gym bro needs to address you properly.</Text>
            <View className="bg-white/5 rounded-2xl border border-white/10 px-4 h-14 justify-center mb-5">
              <TextInput
                className="color-white text-base"
                placeholder="Enter nickname (e.g. Beast)"
                placeholderTextColor="#4b5563"
                value={onboardingData.name}
                onChangeText={(val) => updateOnboardingData({ name: val })}
              />
            </View>
          </View>
        );
      case 1:
        return (
          <View className="min-h-[320px]">
            <Calendar size={40} color="#10b981" className="self-center mb-4" />
            <Text className="text-white text-2xl font-black text-center">Tell us about yourself</Text>
            <Text className="text-zinc-500 text-sm text-center mt-1.5 mb-8 font-semibold">This helps calibrate your metabolic rate.</Text>
            
            <Text className="text-zinc-200 text-sm font-bold mb-2">Your Age</Text>
            <View className="bg-white/5 rounded-2xl border border-white/10 px-4 h-14 justify-center mb-5">
              <TextInput
                className="color-white text-base"
                placeholder="Age"
                placeholderTextColor="#4b5563"
                keyboardType="number-pad"
                value={onboardingData.age}
                onChangeText={(val) => updateOnboardingData({ age: val })}
              />
            </View>

            <Text className="text-zinc-200 text-sm font-bold mb-2">Gender</Text>
            <View className="flex-row gap-3 mb-5">
              {(["Male", "Female", "Other"] as const).map((g) => (
                <TouchableOpacity
                  key={g}
                  className={`flex-1 bg-white/5 rounded-2xl border h-14 justify-center items-center ${onboardingData.gender === g ? "border-emerald-500 bg-emerald-500/10" : "border-white/10"}`}
                  onPress={() => updateOnboardingData({ gender: g })}
                >
                  <Text className={`font-bold text-sm ${onboardingData.gender === g ? "text-emerald-500" : "text-zinc-400"}`}>
                    {g}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        );
      case 2:
        return (
          <View className="min-h-[320px]">
            <Ruler size={40} color="#10b981" className="self-center mb-4" />
            <Text className="text-white text-2xl font-black text-center">What's your current stats?</Text>
            <Text className="text-zinc-500 text-sm text-center mt-1.5 mb-8 font-semibold">Be honest, bro. We don't judge weight plates here.</Text>

            <Text className="text-zinc-200 text-sm font-bold mb-2">Weight (kg)</Text>
            <View className="bg-white/5 rounded-2xl border border-white/10 px-4 h-14 justify-center mb-5">
              <TextInput
                className="color-white text-base"
                placeholder="Weight in kg (e.g. 75)"
                placeholderTextColor="#4b5563"
                keyboardType="numeric"
                value={onboardingData.weight}
                onChangeText={(val) => updateOnboardingData({ weight: val })}
              />
            </View>

            <Text className="text-zinc-200 text-sm font-bold mb-2">Height (cm)</Text>
            <View className="bg-white/5 rounded-2xl border border-white/10 px-4 h-14 justify-center mb-5">
              <TextInput
                className="color-white text-base"
                placeholder="Height in cm (e.g. 180)"
                placeholderTextColor="#4b5563"
                keyboardType="numeric"
                value={onboardingData.height}
                onChangeText={(val) => updateOnboardingData({ height: val })}
              />
            </View>
          </View>
        );
      case 3:
        return (
          <View className="min-h-[320px]">
            <Award size={40} color="#10b981" className="self-center mb-4" />
            <Text className="text-white text-2xl font-black text-center">What's your main goal?</Text>
            <Text className="text-zinc-500 text-sm text-center mt-1.5 mb-8 font-semibold">We will compute targets matching this goal.</Text>

            <View className="flex-col gap-3.5 mb-5">
              {(["Weight Gain", "Weight Loss", "Muscle Gain", "Lean Bulk"] as const).map((g) => (
                <TouchableOpacity
                  key={g}
                  className={`bg-white/5 rounded-2xl border p-4.5 pl-6 ${onboardingData.goal === g ? "border-emerald-500 bg-emerald-500/10" : "border-white/10"}`}
                  onPress={() => updateOnboardingData({ goal: g })}
                >
                  <Text className={`font-bold text-sm ${onboardingData.goal === g ? "text-emerald-500" : "text-zinc-400"}`}>
                    {g}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        );
      case 4:
        return (
          <View className="min-h-[320px]">
            <Dumbbell size={40} color="#10b981" className="self-center mb-4" />
            <Text className="text-white text-2xl font-black text-center">What is your active level?</Text>
            <Text className="text-zinc-500 text-sm text-center mt-1.5 mb-8 font-semibold">How much do you move daily, bro?</Text>

            <View className="flex-col gap-3 mb-5">
              {[
                { key: "Sedentary", label: "Sedentary (Desk Job, little movement)" },
                { key: "Light", label: "Light (Light exercise 1-3 days/week)" },
                { key: "Moderate", label: "Moderate (Moderate gym 3-5 days/week)" },
                { key: "Active", label: "Active (Hard training 6-7 days/week)" },
                { key: "Extreme", label: "Extreme (Double split / physical athlete)" },
              ].map((act) => (
                <TouchableOpacity
                  key={act.key}
                  className={`bg-white/5 rounded-2xl border p-4 pl-6 ${onboardingData.activityLevel === act.key ? "border-emerald-500 bg-emerald-500/10" : "border-white/10"}`}
                  onPress={() => updateOnboardingData({ activityLevel: act.key as any })}
                >
                  <Text className={`font-bold text-sm ${onboardingData.activityLevel === act.key ? "text-emerald-500" : "text-zinc-400"}`}>
                    {act.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        );
      case 5:
        return (
          <View className="min-h-[320px]">
            <Flame size={40} color="#10b981" className="self-center mb-4" />
            <Text className="text-white text-2xl font-black text-center">Gym Experience Level</Text>
            <Text className="text-zinc-500 text-sm text-center mt-1.5 mb-8 font-semibold">How long have you been lifting heavy circles?</Text>

            <View className="flex-col gap-3 mb-5">
              {[
                { key: "Beginner", label: "Beginner (Under 1 Year / Just starting)" },
                { key: "Intermediate", label: "Intermediate (1 to 3 Years / Consistent)" },
                { key: "Advanced", label: "Advanced (3+ Years / Smashed PRs daily)" },
              ].map((exp) => (
                <TouchableOpacity
                  key={exp.key}
                  className={`bg-white/5 rounded-2xl border p-4 pl-6 ${onboardingData.experience === exp.key ? "border-emerald-500 bg-emerald-500/10" : "border-white/10"}`}
                  onPress={() => updateOnboardingData({ experience: exp.key as any })}
                >
                  <Text className={`font-bold text-sm ${onboardingData.experience === exp.key ? "text-emerald-500" : "text-zinc-400"}`}>
                    {exp.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        );
      case 6:
        return (
          <View className="min-h-[320px]">
            <Sparkles size={40} color="#10b981" className="self-center mb-4" />
            <Text className="text-white text-2xl font-black text-center">Dietary Preference</Text>
            <Text className="text-zinc-500 text-sm text-center mt-1.5 mb-8 font-semibold">How do you source your amino acids?</Text>

            <View className="flex-col gap-3 mb-5">
              {(["Vegetarian", "Eggitarian", "Non-Vegetarian"] as const).map((pref) => (
                <TouchableOpacity
                  key={pref}
                  className={`bg-white/5 rounded-2xl border p-4 pl-6 ${onboardingData.dietaryPreference === pref ? "border-emerald-500 bg-emerald-500/10" : "border-white/10"}`}
                  onPress={() => updateOnboardingData({ dietaryPreference: pref })}
                >
                  <Text className={`font-bold text-sm ${onboardingData.dietaryPreference === pref ? "text-emerald-500" : "text-zinc-400"}`}>
                    {pref}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        );
      case 7:
        return (
          <View className="min-h-[320px]">
            <Sparkles size={40} color="#10b981" className="self-center mb-4" />
            <Text className="text-white text-2xl font-black text-center">Protein Sourcing Budget</Text>
            <Text className="text-zinc-500 text-sm text-center mt-1.5 mb-8 font-semibold">How much budget do you allocate to foods?</Text>

            <View className="flex-col gap-3 mb-5">
              {[
                { key: "Economy", label: "Economy (Dal, Milk, Eggs, Oats)" },
                { key: "Moderate", label: "Moderate (Paneer, Chicken, Whey)" },
                { key: "Premium", label: "Premium (Salmon, Avocado, Beef, Supplements)" },
              ].map((bud) => (
                <TouchableOpacity
                  key={bud.key}
                  className={`bg-white/5 rounded-2xl border p-4 pl-6 ${onboardingData.dailyBudget === bud.key ? "border-emerald-500 bg-emerald-500/10" : "border-white/10"}`}
                  onPress={() => updateOnboardingData({ dailyBudget: bud.key as any })}
                >
                  <Text className={`font-bold text-sm ${onboardingData.dailyBudget === bud.key ? "text-emerald-500" : "text-zinc-400"}`}>
                    {bud.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        );
      default:
        return null;
    }
  };

  const handleNext = () => {
    if (onboardingStep === 0 && !onboardingData.name.trim()) return;
    if (onboardingStep === 1 && (!onboardingData.age || parseInt(onboardingData.age) <= 0)) return;
    if (onboardingStep === 2 && (!onboardingData.weight || !onboardingData.height)) return;

    if (onboardingStep < stepsCount - 1) {
      setOnboardingStep(onboardingStep + 1);
    } else {
      if (isGuestMode) {
        handleGuestOnboardingComplete();
      } else {
        handleOnboardingComplete();
      }
    }
  };

  const handleBack = () => {
    if (onboardingStep > 0) {
      setOnboardingStep(onboardingStep - 1);
    } else {
      setIsGuestMode(false);
      resetOnboarding();
    }
  };

  return (
    <View className="flex-1 bg-black pt-12">
      <View className="flex-row items-center justify-between px-4 h-14">
        <TouchableOpacity className="flex-row items-center w-20" onPress={handleBack}>
          <ChevronLeft size={20} color="#ffffff" />
          <Text className="text-white text-sm font-semibold ml-0.5">Back</Text>
        </TouchableOpacity>
        
        <View className="flex-grow h-[6px] bg-white/10 rounded-full mx-3 overflow-hidden">
          <View
            className="h-full bg-emerald-500 rounded-full"
            style={{ width: `${((onboardingStep + 1) / stepsCount) * 100}%` }}
          />
        </View>

        <Text className="text-zinc-400 text-sm font-black text-right w-10">
          {onboardingStep + 1}/{stepsCount}
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 16, paddingBottom: 40 }}>
        <GlassCard className="p-6 border border-white/10">
          {renderOnboardingStep()}
          
          <TouchableOpacity
            className="bg-emerald-500 rounded-2xl h-14 justify-center items-center mt-5"
            onPress={handleNext}
            disabled={isSavingOnboarding}
          >
            {isSavingOnboarding ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <View className="flex-row items-center">
                <Text className="text-black font-black text-base mr-1.5">
                  {onboardingStep === stepsCount - 1 ? "Generate Targets" : "Next Step"}
                </Text>
                <ChevronRight size={18} color="#000000" />
              </View>
            )}
          </TouchableOpacity>
        </GlassCard>
      </ScrollView>
    </View>
  );
}
