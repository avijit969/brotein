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
  FlatList,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { db } from "@/lib/db";
import { id } from "@instantdb/react-native";
import { useBroteinStore } from "@/hooks/useBroteinStore";
import { GlassCard } from "@/components/GlassCard";
import { CameraView, useCameraPermissions } from "expo-camera";
import { playMemeSound } from "@/constants/MemeLibrary";
import { Search, Plus, Trash2, Camera, X, Check, Dumbbell, ShieldAlert } from "lucide-react-native";

export default function ProteinScreen() {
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

  const { isLoading: isMealsLoading, data: mealsData } = db.useQuery(
    user
      ? {
          meals: {
            $: { where: { "user.id": user.id, date: todayStr } },
          },
        }
      : null
  );

  // Zustand
  const { presetFoods, customFoods, addCustomFood } = useBroteinStore();

  // Local States
  const [searchQuery, setSearchQuery] = useState("");
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  // Custom Food Form
  const [foodName, setFoodName] = useState("");
  const [protein, setProtein] = useState("");
  const [calories, setCalories] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");
  const [serving, setServing] = useState("1 serving");

  // Camera permissions
  const [permission, requestPermission] = useCameraPermissions();

  if (isUserLoading || isMealsLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#10b981" />
        <Text style={styles.loadingText}>Counting protein molecules...</Text>
      </View>
    );
  }

  const currentUser = userData?.$users?.[0];
  const proteinGoal = currentUser?.proteinGoal || 150;
  const calorieGoal = currentUser?.calorieGoal || 2000;
  const loggedMeals = (mealsData?.meals || []).filter((m) => m.foodName !== "Water");

  // Totals
  let totalProtein = 0;
  let totalCalories = 0;
  loggedMeals.forEach((m) => {
    totalProtein += m.protein || 0;
    totalCalories += m.calories || 0;
  });

  const remainingProtein = Math.max(0, proteinGoal - totalProtein);
  const completionPercentage = Math.round((totalProtein / proteinGoal) * 100);

  // Search filter
  const allFoods = [...presetFoods, ...customFoods];
  const filteredFoods = allFoods.filter((f) =>
    f.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Quick log helper
  const logFood = async (name: string, p: number, c: number, cb: number, f: number) => {
    if (!user) return;
    try {
      await db.transact([
        db.tx.meals[id()]
          .update({
            date: todayStr,
            timestamp: Date.now(),
            foodName: name,
            protein: p,
            calories: c,
            carbs: cb,
            fat: f,
            mealType: "Snack", // Default
          })
          .link({ user: user.id }),
        // Reward user XP for logging food (10 XP)
        db.tx.$users[user.id].update({
          xp: (currentUser?.xp || 0) + 10,
        }),
      ]);

      // Check level up
      const currentXP = (currentUser?.xp || 0) + 10;
      const currentLevel = currentUser?.level || 1;
      const xpNeeded = currentLevel * 100;
      if (currentXP >= xpNeeded) {
        await db.transact([
          db.tx.$users[user.id].update({
            level: currentLevel + 1,
            xp: currentXP - xpNeeded,
          }),
        ]);
      }

      playMemeSound(1);
    } catch (err) {
      console.error(err);
    }
  };

  // Log custom food
  const handleSaveCustomFood = async () => {
    if (!foodName.trim() || !protein || !calories) return;

    const p = parseFloat(protein) || 0;
    const c = parseFloat(calories) || 0;
    const cb = parseFloat(carbs) || 0;
    const ft = parseFloat(fat) || 0;

    addCustomFood({
      name: foodName,
      protein: p,
      calories: c,
      carbs: cb,
      fat: ft,
      serving,
    });

    await logFood(foodName, p, c, cb, ft);

    // Reset Form
    setFoodName("");
    setProtein("");
    setCalories("");
    setCarbs("");
    setFat("");
    setServing("1 serving");
    setIsCustomModalOpen(false);
  };

  // Delete Logged Meal
  const handleDeleteMeal = async (mealId: string) => {
    try {
      await db.transact([db.tx.meals[mealId].delete()]);
    } catch (err) {
      console.error(err);
    }
  };

  // Barcode Scanner Action
  const handleBarCodeScanned = ({ data }: { data: string }) => {
    setIsScannerOpen(false);
    // Simulate a scanned item based on some fake code
    const scannedItems = [
      { name: "Savage Protein Shake (RTD)", p: 30, c: 160, cb: 5, f: 2.5 },
      { name: "Bulk Oats Bar", p: 12, c: 220, cb: 35, f: 6 },
      { name: "Chunky Peanut Butter Spread", p: 8, c: 190, cb: 6, f: 16 },
    ];
    // Random select
    const item = scannedItems[Math.floor(Math.random() * scannedItems.length)];
    logFood(item.name, item.p, item.c, item.cb, item.f);
  };

  const startScanner = async () => {
    if (!permission || !permission.granted) {
      const res = await requestPermission();
      if (!res.granted) {
        // Fallback for emulator / permission denied: simulate scan immediately
        simulateScan();
        return;
      }
    }
    setIsScannerOpen(true);
  };

  const simulateScan = () => {
    setIsScannerOpen(false);
    const mockScanned = { name: "Scanned Greek Yogurt (Gym Pack)", p: 15, c: 90, cb: 4, f: 1 };
    logFood(mockScanned.name, mockScanned.p, mockScanned.c, mockScanned.cb, mockScanned.f);
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header Title */}
        <Text style={styles.pageTitle}>Protein Tracker</Text>

        {/* Real-time goals card */}
        <GlassCard style={styles.statsCard}>
          <View style={styles.statsHeaderRow}>
            <View>
              <Text style={styles.statsHeading}>Protein Logged</Text>
              <Text style={styles.statsValue}>{totalProtein}g</Text>
            </View>
            <View style={styles.percentageBadge}>
              <Text style={styles.percentageText}>{completionPercentage}%</Text>
            </View>
          </View>
          <View style={styles.progressLineBg}>
            <View style={[styles.progressLineFill, { width: `${Math.min(100, completionPercentage)}%` }]} />
          </View>
          <View style={styles.statsFooter}>
            <Text style={styles.statsFooterText}>Remaining: {remainingProtein}g</Text>
            <Text style={styles.statsFooterText}>Goal: {proteinGoal}g</Text>
          </View>
        </GlassCard>

        {/* Barcode scan and Custom food logs trigger */}
        <View style={styles.actionsRow}>
          <TouchableOpacity style={styles.actionBtn} onPress={startScanner}>
            <Camera size={18} color="#10b981" />
            <Text style={styles.actionBtnText}>Scan Barcode</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={() => setIsCustomModalOpen(true)}>
            <Plus size={18} color="#10b981" />
            <Text style={styles.actionBtnText}>Add Custom</Text>
          </TouchableOpacity>
        </View>

        {/* Search preloaded Foods */}
        <GlassCard style={styles.searchCard}>
          <View style={styles.searchBar}>
            <Search size={18} color="#6b7280" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search gym foods (e.g. Whey, Chicken)"
              placeholderTextColor="#6b7280"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          {/* Preset list */}
          <FlatList
            data={filteredFoods.slice(0, 5)}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
            renderItem={({ item }) => (
              <View style={styles.presetItemRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.foodName}>{item.name}</Text>
                  <Text style={styles.foodDetails}>
                    {item.serving} • {item.protein}g Protein • {item.calories} kcal
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.logBtn}
                  onPress={() => logFood(item.name, item.protein, item.calories, item.carbs, item.fat)}
                >
                  <Plus size={16} color="#000000" />
                </TouchableOpacity>
              </View>
            )}
            ListEmptyComponent={
              <Text style={styles.emptyText}>No preloaded food matches. Add custom food instead!</Text>
            }
          />
        </GlassCard>

        {/* Logged Foods Feed */}
        <Text style={styles.sectionTitle}>Today's Logged Foods</Text>
        <GlassCard style={styles.logsCard}>
          {loggedMeals.length === 0 ? (
            <View style={styles.emptyLogs}>
              <Dumbbell size={32} color="#4b5563" />
              <Text style={styles.emptyLogsText}>No protein logged today. Feed the muscles, bro!</Text>
            </View>
          ) : (
            loggedMeals.map((meal) => (
              <View key={meal.id} style={styles.logItemRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.loggedFoodName}>{meal.foodName}</Text>
                  <Text style={styles.loggedFoodMacros}>
                    {meal.protein}g Protein • {meal.calories} kcal (C: {meal.carbs}g F: {meal.fat}g)
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.deleteBtn}
                  onPress={() => handleDeleteMeal(meal.id)}
                >
                  <Trash2 size={16} color="#ef4444" />
                </TouchableOpacity>
              </View>
            ))
          )}
        </GlassCard>
      </ScrollView>

      {/* Barcode Scanner Viewport Modal */}
      {isScannerOpen && (
        <Modal animationType="slide" transparent={false} visible={isScannerOpen}>
          <View style={styles.scannerOverlay}>
            <CameraView
              style={StyleSheet.absoluteFillObject}
              onBarcodeScanned={handleBarCodeScanned}
            />
            {/* Overlay View box */}
            <View style={styles.scanTargetBox}>
              <View style={styles.scanLine} />
            </View>
            <View style={styles.scanHeader}>
              <Text style={styles.scanHeaderText}>Position barcode inside box</Text>
              <TouchableOpacity style={styles.closeScannerBtn} onPress={() => setIsScannerOpen(false)}>
                <X size={24} color="#ffffff" />
              </TouchableOpacity>
            </View>
            <View style={styles.scannerFooter}>
              <TouchableOpacity style={styles.simulateBtn} onPress={simulateScan}>
                <Text style={styles.simulateBtnText}>Simulate Barcode Scan (Developer Bypass)</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* Add Custom Food Modal */}
      {isCustomModalOpen && (
        <Modal
          animationType="fade"
          transparent={true}
          visible={isCustomModalOpen}
          onRequestClose={() => setIsCustomModalOpen(false)}
        >
          <View style={styles.modalOverlay}>
            <GlassCard style={styles.modalContent} intensity="dark">
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Log Custom Food</Text>
                <TouchableOpacity onPress={() => setIsCustomModalOpen(false)}>
                  <X size={20} color="#9ca3af" />
                </TouchableOpacity>
              </View>

              <ScrollView style={{ maxHeight: 400 }}>
                <Text style={styles.inputLabel}>Food Name</Text>
                <View style={styles.formInputContainer}>
                  <TextInput
                    style={styles.formInput}
                    placeholder="e.g. Scrambled Eggs"
                    placeholderTextColor="#4b5563"
                    value={foodName}
                    onChangeText={setFoodName}
                  />
                </View>

                <Text style={styles.inputLabel}>Protein (grams)</Text>
                <View style={styles.formInputContainer}>
                  <TextInput
                    style={styles.formInput}
                    placeholder="e.g. 12"
                    placeholderTextColor="#4b5563"
                    keyboardType="numeric"
                    value={protein}
                    onChangeText={setProtein}
                  />
                </View>

                <Text style={styles.inputLabel}>Calories (kcal)</Text>
                <View style={styles.formInputContainer}>
                  <TextInput
                    style={styles.formInput}
                    placeholder="e.g. 150"
                    placeholderTextColor="#4b5563"
                    keyboardType="numeric"
                    value={calories}
                    onChangeText={setCalories}
                  />
                </View>

                <Text style={styles.inputLabel}>Carbs (grams, optional)</Text>
                <View style={styles.formInputContainer}>
                  <TextInput
                    style={styles.formInput}
                    placeholder="e.g. 2"
                    placeholderTextColor="#4b5563"
                    keyboardType="numeric"
                    value={carbs}
                    onChangeText={setCarbs}
                  />
                </View>

                <Text style={styles.inputLabel}>Fat (grams, optional)</Text>
                <View style={styles.formInputContainer}>
                  <TextInput
                    style={styles.formInput}
                    placeholder="e.g. 10"
                    placeholderTextColor="#4b5563"
                    keyboardType="numeric"
                    value={fat}
                    onChangeText={setFat}
                  />
                </View>

                <Text style={styles.inputLabel}>Serving Size</Text>
                <View style={styles.formInputContainer}>
                  <TextInput
                    style={styles.formInput}
                    placeholder="e.g. 2 eggs or 100g"
                    placeholderTextColor="#4b5563"
                    value={serving}
                    onChangeText={setServing}
                  />
                </View>
              </ScrollView>

              <TouchableOpacity style={styles.saveBtn} onPress={handleSaveCustomFood}>
                <Text style={styles.saveBtnText}>Save Food & Log</Text>
              </TouchableOpacity>
            </GlassCard>
          </View>
        </Modal>
      )}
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
  statsCard: {
    padding: 20,
    marginBottom: 16,
  },
  statsHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  statsHeading: {
    color: "#6b7280",
    fontSize: 14,
    fontWeight: "500",
  },
  statsValue: {
    color: "#ffffff",
    fontSize: 32,
    fontWeight: "900",
    marginTop: 4,
  },
  percentageBadge: {
    backgroundColor: "rgba(16, 185, 129, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.2)",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  percentageText: {
    color: "#10b981",
    fontSize: 14,
    fontWeight: "bold",
  },
  progressLineBg: {
    height: 8,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 4,
    marginVertical: 16,
    overflow: "hidden",
  },
  progressLineFill: {
    height: "100%",
    backgroundColor: "#10b981",
    borderRadius: 4,
  },
  statsFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  statsFooterText: {
    color: "#9ca3af",
    fontSize: 13,
    fontWeight: "600",
  },
  actionsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  actionBtn: {
    flex: 1,
    backgroundColor: "rgba(20, 20, 20, 0.65)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  actionBtnText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "bold",
  },
  searchCard: {
    padding: 16,
    marginBottom: 16,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    paddingHorizontal: 12,
    height: 48,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    color: "#ffffff",
    fontSize: 14,
    marginLeft: 8,
  },
  presetItemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.05)",
  },
  foodName: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "bold",
  },
  foodDetails: {
    color: "#9ca3af",
    fontSize: 12,
    marginTop: 2,
  },
  logBtn: {
    backgroundColor: "#10b981",
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyText: {
    color: "#4b5563",
    fontSize: 12,
    textAlign: "center",
    paddingVertical: 12,
  },
  sectionTitle: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 12,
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
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.05)",
  },
  loggedFoodName: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "bold",
  },
  loggedFoodMacros: {
    color: "#10b981",
    fontSize: 12,
    marginTop: 2,
  },
  deleteBtn: {
    padding: 8,
  },
  scannerOverlay: {
    flex: 1,
    backgroundColor: "#000000",
    justifyContent: "center",
    alignItems: "center",
  },
  scanTargetBox: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: "#10b981",
    borderRadius: 16,
    backgroundColor: "transparent",
    justifyContent: "center",
    position: "relative",
  },
  scanLine: {
    height: 2,
    backgroundColor: "#ef4444",
    width: "100%",
  },
  scanHeader: {
    position: "absolute",
    top: 60,
    left: 20,
    right: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  scanHeaderText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "bold",
  },
  closeScannerBtn: {
    padding: 6,
    backgroundColor: "rgba(0,0,0,0.5)",
    borderRadius: 20,
  },
  scannerFooter: {
    position: "absolute",
    bottom: 50,
    left: 20,
    right: 20,
  },
  simulateBtn: {
    backgroundColor: "#10b981",
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
  },
  simulateBtnText: {
    color: "#000000",
    fontWeight: "bold",
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  modalContent: {
    width: "100%",
    maxWidth: 360,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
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
  inputLabel: {
    color: "#e5e7eb",
    fontSize: 13,
    fontWeight: "bold",
    marginBottom: 6,
    marginTop: 10,
  },
  formInputContainer: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    height: 44,
    paddingHorizontal: 12,
    justifyContent: "center",
  },
  formInput: {
    color: "#ffffff",
    fontSize: 14,
  },
  saveBtn: {
    backgroundColor: "#10b981",
    borderRadius: 16,
    height: 50,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 24,
  },
  saveBtnText: {
    color: "#000000",
    fontWeight: "bold",
    fontSize: 15,
  },
});
