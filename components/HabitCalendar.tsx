import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Modal } from "react-native";
import { X, Flame, Check, AlertCircle } from "lucide-react-native";
import { GlassCard } from "./GlassCard";

interface HabitDay {
  dateString: string; // YYYY-MM-DD
  proteinRatio: number; // protein / proteinGoal
  workoutCompleted: boolean;
  waterRatio: number; // water / waterGoal
  proteinActual: number;
  proteinGoal: number;
  waterActual: number;
  waterGoal: number;
  workoutName?: string;
}

interface HabitCalendarProps {
  daysData: Record<string, HabitDay>;
  startDate?: Date;
  daysCount?: number;
}

export function HabitCalendar({ daysData, daysCount = 56 }: HabitCalendarProps) {
  const [selectedDay, setSelectedDay] = useState<HabitDay | null>(null);

  // Generate date array for the last `daysCount` days, aligned to weeks
  const generateCalendarDays = () => {
    const dates: Date[] = [];
    const today = new Date();
    
    // Start from `daysCount` days ago, adjust to align to start of week (Sunday)
    const totalDays = daysCount;
    for (let i = totalDays - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      dates.push(d);
    }
    return dates;
  };

  const dates = generateCalendarDays();

  const getDayScore = (day?: HabitDay) => {
    if (!day) return 0;
    let score = 0;
    if (day.proteinRatio >= 1) score += 1;
    if (day.workoutCompleted) score += 1;
    if (day.waterRatio >= 1) score += 1;
    return score;
  };

  const getCellBgColor = (score: number) => {
    switch (score) {
      case 3:
        return "#10b981"; // Emerald 500 (Beast Mode)
      case 2:
        return "#047857"; // Emerald 700 (Consistent)
      case 1:
        return "#064e3b"; // Emerald 900 (Started)
      case 0:
      default:
        return "rgba(255, 255, 255, 0.05)"; // Empty
    }
  };

  const formatDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const getDayDetails = (date: Date): HabitDay => {
    const key = formatDate(date);
    return (
      daysData[key] || {
        dateString: key,
        proteinRatio: 0,
        workoutCompleted: false,
        waterRatio: 0,
        proteinActual: 0,
        proteinGoal: 150,
        waterActual: 0,
        waterGoal: 2500,
      }
    );
  };

  // Group dates into weeks of 7 days
  const weeks: Date[][] = [];
  let currentWeek: Date[] = [];

  // Align dates so they are displayed as weeks
  dates.forEach((date) => {
    currentWeek.push(date);
    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
  });
  if (currentWeek.length > 0) {
    weeks.push(currentWeek);
  }

  const getDayOfWeekLabel = (index: number) => {
    const labels = ["S", "M", "T", "W", "T", "F", "S"];
    return labels[index];
  };

  return (
    <GlassCard style={styles.cardContainer}>
      <Text style={styles.title}>Consistency Grid</Text>
      
      <View style={styles.calendarWrapper}>
        <View style={styles.gridContainer}>
          {weeks.map((week, wIdx) => (
            <View key={`w-${wIdx}`} style={styles.weekColumn}>
              {week.map((date, dIdx) => {
                const dayInfo = getDayDetails(date);
                const score = getDayScore(dayInfo);
                const bgColor = getCellBgColor(score);
                const isToday = formatDate(date) === formatDate(new Date());

                return (
                  <TouchableOpacity
                    key={`d-${dIdx}`}
                    onPress={() => setSelectedDay(dayInfo)}
                    activeOpacity={0.7}
                    style={[
                      styles.cell,
                      { backgroundColor: bgColor },
                      isToday && styles.todayCell,
                    ]}
                  />
                );
              })}
            </View>
          ))}
        </View>
      </View>

      <View style={styles.legendContainer}>
        <Text style={styles.legendText}>Lazy</Text>
        <View style={[styles.legendBox, { backgroundColor: "rgba(255, 255, 255, 0.05)" }]} />
        <View style={[styles.legendBox, { backgroundColor: "#064e3b" }]} />
        <View style={[styles.legendBox, { backgroundColor: "#047857" }]} />
        <View style={[styles.legendBox, { backgroundColor: "#10b981" }]} />
        <Text style={styles.legendText}>Beast</Text>
      </View>

      {/* Day Detail Modal */}
      {selectedDay && (
        <Modal
          animationType="fade"
          transparent={true}
          visible={!!selectedDay}
          onRequestClose={() => setSelectedDay(null)}
        >
          <View style={styles.modalOverlay}>
            <GlassCard style={styles.modalContent} intensity="dark">
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {new Date(selectedDay.dateString).toLocaleDateString("en-US", {
                    weekday: "long",
                    month: "short",
                    day: "numeric",
                  })}
                </Text>
                <TouchableOpacity onPress={() => setSelectedDay(null)}>
                  <X size={20} color="#9ca3af" />
                </TouchableOpacity>
              </View>

              <View style={styles.detailRow}>
                <View style={styles.metricLabelContainer}>
                  <Check
                    size={16}
                    color={selectedDay.proteinRatio >= 1 ? "#10b981" : "#ef4444"}
                  />
                  <Text style={styles.metricTitle}>Protein Goal</Text>
                </View>
                <Text style={styles.metricValue}>
                  {selectedDay.proteinActual}g / {selectedDay.proteinGoal}g
                </Text>
              </View>

              <View style={styles.detailRow}>
                <View style={styles.metricLabelContainer}>
                  <Check
                    size={16}
                    color={selectedDay.workoutCompleted ? "#10b981" : "#ef4444"}
                  />
                  <Text style={styles.metricTitle}>Gym Workout</Text>
                </View>
                <Text style={styles.metricValue}>
                  {selectedDay.workoutCompleted
                    ? selectedDay.workoutName || "Completed"
                    : "Not Logged"}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <View style={styles.metricLabelContainer}>
                  <Check
                    size={16}
                    color={selectedDay.waterRatio >= 1 ? "#10b981" : "#ef4444"}
                  />
                  <Text style={styles.metricTitle}>Water Hydration</Text>
                </View>
                <Text style={styles.metricValue}>
                  {selectedDay.waterActual}ml / {selectedDay.waterGoal}ml
                </Text>
              </View>

              <View style={styles.streakFooter}>
                <Flame size={18} color="#10b981" />
                <Text style={styles.streakText}>
                  {getDayScore(selectedDay) === 3
                    ? "Perfect day! You are a Beast! 🔥"
                    : getDayScore(selectedDay) === 0
                    ? "Rest day. Get back to work tomorrow! 💪"
                    : "Partial day. More protein = more gains!"}
                </Text>
              </View>
            </GlassCard>
          </View>
        </Modal>
      )}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    padding: 16,
    marginVertical: 12,
  },
  title: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 16,
  },
  calendarWrapper: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  gridContainer: {
    flexDirection: "row",
  },
  weekColumn: {
    flexDirection: "column",
    marginHorizontal: 2,
  },
  cell: {
    width: 14,
    height: 14,
    borderRadius: 3,
    marginVertical: 2,
  },
  todayCell: {
    borderColor: "#ffffff",
    borderWidth: 1.5,
  },
  legendContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    marginTop: 12,
  },
  legendText: {
    color: "#9ca3af",
    fontSize: 10,
    marginHorizontal: 4,
  },
  legendBox: {
    width: 10,
    height: 10,
    borderRadius: 2,
    marginHorizontal: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    width: "100%",
    maxWidth: 340,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "bold",
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.05)",
  },
  metricLabelContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  metricTitle: {
    color: "#e5e7eb",
    fontSize: 14,
    marginLeft: 8,
  },
  metricValue: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "600",
  },
  streakFooter: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 18,
    backgroundColor: "rgba(16, 185, 129, 0.06)",
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.15)",
  },
  streakText: {
    color: "#10b981",
    fontSize: 12,
    fontWeight: "500",
    marginLeft: 8,
    flex: 1,
  },
});
