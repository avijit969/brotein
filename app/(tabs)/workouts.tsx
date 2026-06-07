import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Modal,
  Platform,
} from "react-native";
import { db } from "@/lib/db";
import { id } from "@instantdb/react-native";
import { GlassCard } from "@/components/GlassCard";
import { playMemeSound } from "@/constants/MemeLibrary";
import { Plus, Trash2, Dumbbell, Calendar, Check, Play, TrendingUp, Info } from "lucide-react-native";

interface ActiveExercise {
  name: string;
  sets: { reps: string; weight: string }[];
}

export default function WorkoutsScreen() {
  const { user } = db.useAuth();
  const todayStr = new Date().toISOString().split("T")[0];

  // Database Queries
  const { isLoading: isUserLoading, data: userData } = db.useQuery(
    user
      ? {
          $users: { $: { where: { id: user.id } } },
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
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [workoutType, setWorkoutType] = useState<"Push" | "Pull" | "Legs" | "Full Body">("Push");
  
  // Active workout editor
  const [activeExercises, setActiveExercises] = useState<ActiveExercise[]>([
    { name: "Bench Press", sets: [{ reps: "10", weight: "60" }] },
  ]);

  if (isUserLoading || isWorkoutsLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#10b981" />
        <Text style={styles.loadingText}>Loading training sheets...</Text>
      </View>
    );
  }

  const currentUser = userData?.$users?.[0];
  const allWorkouts = workoutsData?.workouts || [];
  const todayWorkouts = allWorkouts.filter((w) => w.date === todayStr);

  // Add exercise to active editor
  const handleAddExercise = (name: string) => {
    setActiveExercises([...activeExercises, { name, sets: [{ reps: "10", weight: "60" }] }]);
  };

  // Remove exercise
  const handleRemoveExercise = (idx: number) => {
    setActiveExercises(activeExercises.filter((_, i) => i !== idx));
  };

  // Add set to exercise
  const handleAddSet = (exerciseIdx: number) => {
    const updated = [...activeExercises];
    // Copy stats of last set if available
    const lastSet = updated[exerciseIdx].sets[updated[exerciseIdx].sets.length - 1] || { reps: "10", weight: "60" };
    updated[exerciseIdx].sets.push({ ...lastSet });
    setActiveExercises(updated);
  };

  // Remove set
  const handleRemoveSet = (exerciseIdx: number, setIdx: number) => {
    const updated = [...activeExercises];
    updated[exerciseIdx].sets = updated[exerciseIdx].sets.filter((_, i) => i !== setIdx);
    if (updated[exerciseIdx].sets.length === 0) {
      updated[exerciseIdx].sets.push({ reps: "10", weight: "60" });
    }
    setActiveExercises(updated);
  };

  // Update set details
  const handleUpdateSet = (exerciseIdx: number, setIdx: number, field: "reps" | "weight", val: string) => {
    const updated = [...activeExercises];
    updated[exerciseIdx].sets[setIdx][field] = val;
    setActiveExercises(updated);
  };

  // Save Workout to InstantDB
  const handleSaveWorkout = async () => {
    if (!user || activeExercises.length === 0) return;

    try {
      const transactions = activeExercises.map((ex) => {
        const repsStr = ex.sets.map((s) => s.reps).join(",");
        const weightStr = ex.sets.map((s) => s.weight).join(",");

        return db.tx.workouts[id()]
          .update({
            date: todayStr,
            timestamp: Date.now(),
            exercise: ex.name,
            workoutType: workoutType,
            setsCount: ex.sets.length,
            reps: repsStr,
            weight: weightStr,
          })
          .link({ user: user.id });
      });

      // Reward workout completion XP (30 XP)
      const currentXP = (currentUser?.xp || 0) + 30;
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
      setIsLogModalOpen(false);
      playMemeSound(1);
    } catch (err) {
      console.error("Failed to save workout", err);
    }
  };

  // Delete logged workout
  const handleDeleteWorkout = async (wId: string) => {
    try {
      await db.transact([db.tx.workouts[wId].delete()]);
    } catch (err) {
      console.error(err);
    }
  };

  // Start Template Quick Config
  const handleStartTemplate = (type: "Push" | "Pull" | "Legs" | "Full Body") => {
    setWorkoutType(type);
    let exercises: ActiveExercise[] = [];
    if (type === "Push") {
      exercises = [
        { name: "Bench Press", sets: [{ reps: "10", weight: "60" }, { reps: "8", weight: "70" }] },
        { name: "Incline Dumbbell Press", sets: [{ reps: "10", weight: "24" }, { reps: "10", weight: "24" }] },
        { name: "Lateral Raises", sets: [{ reps: "15", weight: "10" }, { reps: "12", weight: "12" }] },
      ];
    } else if (type === "Pull") {
      exercises = [
        { name: "Lat Pulldowns", sets: [{ reps: "12", weight: "50" }, { reps: "10", weight: "60" }] },
        { name: "Barbell Rows", sets: [{ reps: "10", weight: "40" }, { reps: "8", weight: "50" }] },
        { name: "Hammer Curls", sets: [{ reps: "12", weight: "14" }, { reps: "12", weight: "14" }] },
      ];
    } else if (type === "Legs") {
      exercises = [
        { name: "Barbell Squats", sets: [{ reps: "10", weight: "80" }, { reps: "8", weight: "90" }] },
        { name: "Romanian Deadlifts", sets: [{ reps: "10", weight: "60" }, { reps: "10", weight: "70" }] },
        { name: "Calf Raises", sets: [{ reps: "20", weight: "40" }, { reps: "20", weight: "45" }] },
      ];
    } else {
      exercises = [
        { name: "Deadlifts", sets: [{ reps: "5", weight: "100" }] },
        { name: "Overhead Press", sets: [{ reps: "8", weight: "40" }] },
        { name: "Leg Press", sets: [{ reps: "10", weight: "120" }] },
      ];
    }
    setActiveExercises(exercises);
    setIsLogModalOpen(true);
  };

  // Custom SVG stats drawing - Workout Frequency Chart (Last 7 Days)
  const renderFrequencyChart = () => {
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const todayIndex = new Date().getDay();
    const orderedDays: string[] = [];
    const workoutCounts: number[] = [];

    // Order days to show last 7 days ending today
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      orderedDays.push(days[d.getDay()]);

      const dateStr = d.toISOString().split("T")[0];
      const count = allWorkouts.filter((w) => w.date === dateStr).length;
      workoutCounts.push(count > 0 ? 1 : 0); // 1 if trained, 0 otherwise
    }

    const chartHeight = 80;
    const barWidth = 24;
    const spacing = 16;

    return (
      <View style={styles.chartContainer}>
        <Text style={styles.chartTitle}>Workout Frequency (Last 7 Days)</Text>
        <View style={styles.chartBarsRow}>
          {orderedDays.map((day, idx) => {
            const hasWorkout = workoutCounts[idx] > 0;
            const barHeight = hasWorkout ? 50 : 8;

            return (
              <View key={`b-${idx}`} style={styles.chartBarCol}>
                <View
                  style={[
                    styles.chartBar,
                    {
                      height: barHeight,
                      backgroundColor: hasWorkout ? "#10b981" : "rgba(255, 255, 255, 0.05)",
                      borderRadius: 6,
                      width: barWidth,
                    },
                  ]}
                />
                <Text style={styles.chartDayText}>{day}</Text>
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.pageTitle}>Workout Tracker</Text>

        {/* Template Selectors */}
        <Text style={styles.sectionTitle}>Start Template Routine</Text>
        <View style={styles.templatesGrid}>
          {([
            { type: "Push", label: "Push Day", color: "#ef4444" },
            { type: "Pull", label: "Pull Day", color: "#3b82f6" },
            { type: "Legs", label: "Leg Day", color: "#10b981" },
            { type: "Full Body", label: "Full Body", color: "#8b5cf6" },
          ] as const).map((t) => (
            <TouchableOpacity
              key={t.type}
              style={styles.templateCard}
              onPress={() => handleStartTemplate(t.type)}
            >
              <GlassCard style={[styles.templateGlass, { borderColor: `${t.color}33` }]}>
                <View style={[styles.templateDot, { backgroundColor: t.color }]} />
                <Text style={styles.templateLabel}>{t.label}</Text>
                <Play size={14} color={t.color} />
              </GlassCard>
            </TouchableOpacity>
          ))}
        </View>

        {/* Frequency Graph */}
        <GlassCard style={styles.chartCardWrapper}>
          {renderFrequencyChart()}
        </GlassCard>

        {/* Today's logged workouts */}
        <Text style={styles.sectionTitle}>Today's Logs</Text>
        <GlassCard style={styles.logsCard}>
          {todayWorkouts.length === 0 ? (
            <View style={styles.emptyLogs}>
              <Dumbbell size={32} color="#4b5563" />
              <Text style={styles.emptyLogsText}>No exercises logged today. Choose a routine above!</Text>
            </View>
          ) : (
            todayWorkouts.map((w) => (
              <View key={w.id} style={styles.logItemRow}>
                <View style={{ flex: 1 }}>
                  <View style={styles.logHeadingRow}>
                    <Text style={styles.loggedExerciseName}>{w.exercise}</Text>
                    <View style={styles.workoutTypeBadge}>
                      <Text style={styles.workoutTypeBadgeText}>{w.workoutType}</Text>
                    </View>
                  </View>
                  <Text style={styles.loggedSetsCount}>
                    {w.setsCount} sets logged
                  </Text>
                  
                  {/* Draw sets */}
                  <View style={styles.setsListDetails}>
                    {w.reps.split(",").map((rep: string, idx: number) => {
                      const weightArr = w.weight.split(",");
                      const wt = weightArr[idx] || "0";
                      return (
                        <Text key={idx} style={styles.setDetailLabel}>
                          Set {idx + 1}: {rep} reps @ {wt} kg
                        </Text>
                      );
                    })}
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.deleteBtn}
                  onPress={() => handleDeleteWorkout(w.id)}
                >
                  <Trash2 size={16} color="#ef4444" />
                </TouchableOpacity>
              </View>
            ))
          )}
        </GlassCard>
      </ScrollView>

      {/* Log Workout Modal */}
      {isLogModalOpen && (
        <Modal animationType="slide" transparent={false} visible={isLogModalOpen}>
          <View style={styles.editorContainer}>
            <View style={styles.editorHeader}>
              <Text style={styles.editorTitle}>Active {workoutType} Workout</Text>
              <TouchableOpacity onPress={() => setIsLogModalOpen(false)}>
                <XIcon size={24} color="#ffffff" />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.editorScroll}>
              {activeExercises.map((ex, exIdx) => (
                <GlassCard key={exIdx} style={styles.exerciseCard}>
                  <View style={styles.exerciseHeader}>
                    <Dumbbell size={18} color="#10b981" />
                    <TextInput
                      style={styles.exerciseNameInput}
                      value={ex.name}
                      onChangeText={(val) => {
                        const updated = [...activeExercises];
                        updated[exIdx].name = val;
                        setActiveExercises(updated);
                      }}
                      placeholder="Exercise Name"
                      placeholderTextColor="#4b5563"
                    />
                    <TouchableOpacity onPress={() => handleRemoveExercise(exIdx)}>
                      <Trash2 size={16} color="#ef4444" />
                    </TouchableOpacity>
                  </View>

                  {/* Sets Header */}
                  <View style={styles.setRowHeader}>
                    <Text style={[styles.setHeaderLabel, { width: 40 }]}>Set</Text>
                    <Text style={styles.setHeaderLabel}>Reps</Text>
                    <Text style={styles.setHeaderLabel}>Weight (kg)</Text>
                    <Text style={[styles.setHeaderLabel, { width: 30 }]}></Text>
                  </View>

                  {/* Set Rows */}
                  {ex.sets.map((set, setIdx) => (
                    <View key={setIdx} style={styles.setRow}>
                      <Text style={styles.setNumberText}>{setIdx + 1}</Text>
                      <TextInput
                        style={styles.setInput}
                        keyboardType="number-pad"
                        value={set.reps}
                        onChangeText={(val) => handleUpdateSet(exIdx, setIdx, "reps", val)}
                      />
                      <TextInput
                        style={styles.setInput}
                        keyboardType="numeric"
                        value={set.weight}
                        onChangeText={(val) => handleUpdateSet(exIdx, setIdx, "weight", val)}
                      />
                      <TouchableOpacity onPress={() => handleRemoveSet(exIdx, setIdx)}>
                        <Trash2 size={14} color="#6b7280" />
                      </TouchableOpacity>
                    </View>
                  ))}

                  <TouchableOpacity
                    style={styles.addSetBtn}
                    onPress={() => handleAddSet(exIdx)}
                  >
                    <Plus size={14} color="#10b981" style={{ marginRight: 6 }} />
                    <Text style={styles.addSetBtnText}>Add Set</Text>
                  </TouchableOpacity>
                </GlassCard>
              ))}

              <TouchableOpacity
                style={styles.addNewExerciseBtn}
                onPress={() => handleAddExercise("New Exercise")}
              >
                <Plus size={18} color="#ffffff" style={{ marginRight: 6 }} />
                <Text style={styles.addNewExerciseBtnText}>Add Exercise</Text>
              </TouchableOpacity>
            </ScrollView>

            <View style={styles.editorFooter}>
              <TouchableOpacity style={styles.saveWorkoutBtn} onPress={handleSaveWorkout}>
                <Check size={18} color="#000000" style={{ marginRight: 6 }} />
                <Text style={styles.saveWorkoutBtnText}>Finish Workout</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

// Simple fallback XIcon since lucide-react-native sometimes has X vs XIcon
function XIcon({ size, color }: { size: number; color: string }) {
  return (
    <View style={{ width: size, height: size, justifyContent: "center", alignItems: "center" }}>
      <Text style={{ color, fontSize: size - 4, fontWeight: "bold" }}>✕</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: "#000000",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: "#9ca3af",
    marginTop: 12,
    fontSize: 16,
    fontWeight: "500",
  },
  container: {
    flex: 1,
    backgroundColor: "#000000",
  },
  scrollContent: {
    padding: 16,
    paddingTop: Platform.OS === "ios" ? 64 : 40,
    paddingBottom: 40,
  },
  pageTitle: {
    color: "#ffffff",
    fontSize: 24,
    fontWeight: "900",
    marginBottom: 20,
  },
  sectionTitle: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 12,
  },
  templatesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 20,
  },
  templateCard: {
    width: "48%",
  },
  templateGlass: {
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  templateDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  templateLabel: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "bold",
    flex: 1,
    marginLeft: 10,
  },
  chartCardWrapper: {
    padding: 16,
    marginBottom: 20,
  },
  chartContainer: {
    alignItems: "center",
  },
  chartTitle: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "bold",
    marginBottom: 12,
    alignSelf: "flex-start",
  },
  chartBarsRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    height: 60,
    gap: 12,
  },
  chartBarCol: {
    alignItems: "center",
  },
  chartBar: {
    borderRadius: 4,
  },
  chartDayText: {
    color: "#6b7280",
    fontSize: 10,
    marginTop: 6,
    fontWeight: "500",
  },
  logsCard: {
    padding: 16,
  },
  emptyLogs: {
    alignItems: "center",
    paddingVertical: 32,
  },
  emptyLogsText: {
    color: "#4b5563",
    fontSize: 13,
    marginTop: 8,
    textAlign: "center",
  },
  logItemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.05)",
  },
  logHeadingRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  loggedExerciseName: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "bold",
  },
  workoutTypeBadge: {
    backgroundColor: "rgba(255,255,255,0.06)",
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 6,
    marginLeft: 8,
  },
  workoutTypeBadgeText: {
    color: "#10b981",
    fontSize: 10,
    fontWeight: "bold",
  },
  loggedSetsCount: {
    color: "#9ca3af",
    fontSize: 12,
    marginTop: 4,
  },
  setsListDetails: {
    marginTop: 8,
    paddingLeft: 8,
    borderLeftWidth: 1.5,
    borderLeftColor: "rgba(16, 185, 129, 0.2)",
  },
  setDetailLabel: {
    color: "#6b7280",
    fontSize: 12,
    marginVertical: 1.5,
  },
  deleteBtn: {
    padding: 8,
    alignSelf: "flex-start",
  },
  // Active Workout Editor Modal Style
  editorContainer: {
    flex: 1,
    backgroundColor: "#000000",
  },
  editorHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    height: 60,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.08)",
    paddingTop: Platform.OS === "ios" ? 24 : 0,
  },
  editorTitle: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "bold",
  },
  editorScroll: {
    padding: 16,
    paddingBottom: 40,
  },
  exerciseCard: {
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  exerciseHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  exerciseNameInput: {
    flex: 1,
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "bold",
    marginLeft: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.1)",
    paddingBottom: 2,
  },
  setRowHeader: {
    flexDirection: "row",
    marginBottom: 8,
    gap: 8,
  },
  setHeaderLabel: {
    color: "#6b7280",
    fontSize: 12,
    fontWeight: "bold",
    flex: 1,
    textAlign: "center",
  },
  setRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    gap: 8,
  },
  setNumberText: {
    color: "#9ca3af",
    fontSize: 13,
    fontWeight: "bold",
    width: 40,
    textAlign: "center",
  },
  setInput: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 8,
    color: "#ffffff",
    height: 36,
    flex: 1,
    textAlign: "center",
    fontSize: 13,
  },
  addSetBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    marginTop: 8,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "rgba(16, 185, 129, 0.3)",
    borderRadius: 10,
  },
  addSetBtnText: {
    color: "#10b981",
    fontSize: 12,
    fontWeight: "bold",
  },
  addNewExerciseBtn: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 16,
    height: 50,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    marginBottom: 20,
  },
  addNewExerciseBtnText: {
    color: "#ffffff",
    fontWeight: "bold",
    fontSize: 14,
  },
  editorFooter: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.08)",
    backgroundColor: "#09090b",
  },
  saveWorkoutBtn: {
    backgroundColor: "#10b981",
    height: 52,
    borderRadius: 16,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  saveWorkoutBtnText: {
    color: "#000000",
    fontWeight: "bold",
    fontSize: 15,
  },
});
