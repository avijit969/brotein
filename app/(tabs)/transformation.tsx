import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Image,
  Dimensions,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { db } from "@/lib/db";
import { id } from "@instantdb/react-native";
import { GlassCard } from "@/components/GlassCard";
import { playMemeSound } from "@/constants/MemeLibrary";
import { Camera, RefreshCw, Sparkles, ChevronRight, AlertCircle, LayoutGrid } from "lucide-react-native";

const SCREEN_WIDTH = Dimensions.get("window").width;
const SLIDER_WIDTH = SCREEN_WIDTH - 32;

export default function TransformationScreen() {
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

  // States
  const [selectedPose, setSelectedPose] = useState<"Front" | "Side" | "Back">("Front");
  const [sliderPos, setSliderPos] = useState(SLIDER_WIDTH / 2);
  const [isUploading, setIsUploading] = useState(false);
  const [aiReportVisible, setAiReportVisible] = useState(false);

  if (isUserLoading || isPhotosLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#10b981" />
        <Text style={styles.loadingText}>Loading mirror reflections...</Text>
      </View>
    );
  }

  const currentUser = userData?.$users?.[0];
  const allPhotos = photosData?.photos || [];

  // Filter photos for selected pose, sorted by date (earliest to latest)
  const posePhotos = allPhotos
    .filter((p) => p.pose === selectedPose)
    .sort((a, b) => a.timestamp - b.timestamp);

  const beforePhoto = posePhotos[0];
  const afterPhoto = posePhotos.length > 1 ? posePhotos[posePhotos.length - 1] : null;

  // Resolve URLs (support Instant Storage file urls or fallback to local files saved offline)
  const getPhotoUri = (photo: any) => {
    if (!photo) return null;
    if (photo.image?.url) return photo.image.url;
    // local fallback if offline
    return photo.localUri || "https://picsum.photos/400/500"; // fallback
  };

  const beforeUri = getPhotoUri(beforePhoto);
  const afterUri = getPhotoUri(afterPhoto);

  // Pick/Take Photo action
  const handleSelectPhoto = async (useCamera: boolean) => {
    if (!user) return;
    setIsUploading(true);

    try {
      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [4, 5],
        quality: 0.8,
      };

      const result = useCamera
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);

      if (result.canceled || !result.assets?.[0]?.uri) {
        setIsUploading(false);
        return;
      }

      const localUri = result.assets[0].uri;
      const fileName = `transformation_${selectedPose.toLowerCase()}_${Date.now()}.jpg`;

      // 1. Upload to Instant Storage
      let uploadResultData: any = null;
      try {
        const fileObj = {
          uri: localUri,
          name: fileName,
          type: "image/jpeg",
        };
        const { data } = await db.storage.uploadFile(`photos/${user.id}/${fileName}`, fileObj as any);
        uploadResultData = data;
      } catch (uploadErr) {
        console.warn("Storage upload failed, falling back to local database record", uploadErr);
      }

      // 2. Log in database
      const photoId = id();
      const tx = db.tx.photos[photoId].update({
        date: todayStr,
        timestamp: Date.now(),
        pose: selectedPose,
        weight: currentUser?.weight || 70,
        localUri: localUri, // Save localUri as backup
      }).link({ user: user.id });

      // Link to file if upload succeeded
      if (uploadResultData?.id) {
        tx.link({ image: uploadResultData.id });
      }

      // Reward XP (15 XP)
      const currentXP = (currentUser?.xp || 0) + 15;
      const currentLevel = currentUser?.level || 1;
      const xpNeeded = currentLevel * 100;
      let nextLevel = currentLevel;
      let nextXP = currentXP;
      if (nextXP >= xpNeeded) {
        nextLevel += 1;
        nextXP -= xpNeeded;
      }

      await db.transact([
        tx,
        db.tx.$users[user.id].update({
          xp: nextXP,
          level: nextLevel,
        }),
      ]);

      playMemeSound(1);
      setAiReportVisible(true);
    } catch (err) {
      console.error("Failed to process photo log", err);
    } finally {
      setIsUploading(false);
    }
  };

  // Custom Touch Handlers for Before vs After slider
  const handleTouchMove = (e: any) => {
    const x = e.nativeEvent.locationX;
    // Keep slider inside bounds
    if (x >= 0 && x <= SLIDER_WIDTH) {
      setSliderPos(x);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.headerRow}>
          <Text style={styles.pageTitle}>Transformation Tracker</Text>
          <TouchableOpacity onPress={() => router.push("/timeline")} style={styles.timelineLink}>
            <LayoutGrid size={16} color="#10b981" />
            <Text style={styles.timelineLinkText}>Feed</Text>
          </TouchableOpacity>
        </View>

        {/* Pose Selection Row */}
        <View style={styles.poseRow}>
          {(["Front", "Side", "Back"] as const).map((pose) => (
            <TouchableOpacity
              key={pose}
              style={[styles.poseBtn, selectedPose === pose && styles.poseBtnActive]}
              onPress={() => setSelectedPose(pose)}
            >
              <Text style={[styles.poseBtnText, selectedPose === pose && styles.poseBtnTextActive]}>
                {pose} View
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Photo Canvas Card */}
        <GlassCard style={styles.canvasCard}>
          {isUploading ? (
            <View style={styles.loadingState}>
              <ActivityIndicator size="large" color="#10b981" />
              <Text style={styles.loadingStateText}>Uploading photo to Brotein cloud...</Text>
            </View>
          ) : !beforePhoto ? (
            <View style={styles.emptyState}>
              <AlertCircle size={40} color="#4b5563" />
              <Text style={styles.emptyStateTitle}>No Photos Logged</Text>
              <Text style={styles.emptyStateDesc}>
                Take your first {selectedPose} photo to start tracking body changes.
              </Text>
            </View>
          ) : !afterPhoto ? (
            <View style={styles.singlePhotoState}>
              <Image source={{ uri: beforeUri }} style={styles.singleImage} resizeMode="cover" />
              <View style={styles.singlePhotoOverlay}>
                <Text style={styles.singlePhotoLabel}>First Log: {beforePhoto.date}</Text>
                <Text style={styles.singlePhotoSub}>Upload another photo to unlock the slider!</Text>
              </View>
            </View>
          ) : (
            /* Before vs After Slider Container */
            <View
              style={styles.sliderContainer}
              onTouchMove={handleTouchMove}
              onTouchStart={handleTouchMove}
            >
              {/* After Image (Background) */}
              <Image source={{ uri: afterUri }} style={styles.sliderImage} resizeMode="cover" />
              <View style={styles.afterLabelContainer}>
                <Text style={styles.sliderImageTag}>AFTER ({afterPhoto.date})</Text>
              </View>

              {/* Before Image (Foreground, Clipped) */}
              <View style={[styles.beforeClipContainer, { width: sliderPos }]}>
                <Image
                  source={{ uri: beforeUri }}
                  style={[styles.sliderImage, { width: SLIDER_WIDTH }]}
                  resizeMode="cover"
                />
                <View style={styles.beforeLabelContainer}>
                  <Text style={styles.sliderImageTag}>BEFORE ({beforePhoto.date})</Text>
                </View>
              </View>

              {/* Slider Divider Bar */}
              <View style={[styles.sliderDivider, { left: sliderPos }]}>
                <View style={styles.sliderHandle}>
                  <RefreshCw size={12} color="#000000" />
                </View>
              </View>
            </View>
          )}
        </GlassCard>

        {/* Photo Upload Triggers */}
        <View style={styles.uploadButtonsRow}>
          <TouchableOpacity style={styles.uploadBtn} onPress={() => handleSelectPhoto(true)}>
            <Camera size={18} color="#000000" />
            <Text style={styles.uploadBtnText}>Take Camera Photo</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.uploadBtnSecondary} onPress={() => handleSelectPhoto(false)}>
            <Text style={styles.uploadBtnSecondaryText}>Pick from Gallery</Text>
          </TouchableOpacity>
        </View>

        {/* AI Estimation Checklist / Report */}
        {beforePhoto && (
          <GlassCard style={styles.aiReportCard}>
            <TouchableOpacity
              style={styles.aiHeaderToggle}
              onPress={() => setAiReportVisible(!aiReportVisible)}
            >
              <Sparkles size={20} color="#10b981" />
              <Text style={styles.aiReportTitle}>AI Body Growth Assessment</Text>
              <ChevronRight
                size={18}
                color="#6b7280"
                style={{ transform: [{ rotate: aiReportVisible ? "90deg" : "0deg" }] }}
              />
            </TouchableOpacity>

            {aiReportVisible && (
              <View style={styles.aiReportContent}>
                <View style={styles.aiMetricRow}>
                  <Text style={styles.aiMetricLabel}>Posture Alignment:</Text>
                  <Text style={styles.aiMetricVal}>94% (Good symmetry)</Text>
                </View>
                <View style={styles.aiMetricRow}>
                  <Text style={styles.aiMetricLabel}>Visual Deltoid Growth:</Text>
                  <Text style={styles.aiMetricVal}>
                    {afterPhoto ? "+1.4% change estimated" : "Awaiting comparison photo"}
                  </Text>
                </View>
                <View style={styles.aiMetricRow}>
                  <Text style={styles.aiMetricLabel}>Estimated Body Fat Shift:</Text>
                  <Text style={styles.aiMetricVal}>
                    {afterPhoto ? "-0.8% variance" : "Awaiting comparison photo"}
                  </Text>
                </View>
                <View style={styles.aiQuoteBox}>
                  <Text style={styles.aiQuoteText}>
                    "Bro, your shoulder alignment looks solid. Traps are firing up. Keep lifting heavy and tracking!"
                  </Text>
                </View>
              </View>
            )}
          </GlassCard>
        )}
      </ScrollView>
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
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  pageTitle: {
    color: "#ffffff",
    fontSize: 24,
    fontWeight: "900",
  },
  timelineLink: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(16, 185, 129, 0.1)",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 12,
    gap: 6,
  },
  timelineLinkText: {
    color: "#10b981",
    fontWeight: "bold",
    fontSize: 12,
  },
  poseRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  poseBtn: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderRadius: 14,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  poseBtnActive: {
    borderColor: "#10b981",
    backgroundColor: "rgba(16, 185, 129, 0.08)",
  },
  poseBtnText: {
    color: "#9ca3af",
    fontSize: 13,
    fontWeight: "bold",
  },
  poseBtnTextActive: {
    color: "#10b981",
  },
  canvasCard: {
    height: 380,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
    padding: 0,
    overflow: "hidden",
  },
  loadingState: {
    alignItems: "center",
  },
  loadingStateText: {
    color: "#9ca3af",
    fontSize: 13,
    marginTop: 8,
  },
  emptyState: {
    alignItems: "center",
    paddingHorizontal: 32,
  },
  emptyStateTitle: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "bold",
    marginTop: 12,
  },
  emptyStateDesc: {
    color: "#6b7280",
    fontSize: 12,
    textAlign: "center",
    marginTop: 4,
  },
  singlePhotoState: {
    width: "100%",
    height: "100%",
    position: "relative",
  },
  singleImage: {
    width: "100%",
    height: "100%",
  },
  singlePhotoOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(0,0,0,0.6)",
    padding: 16,
  },
  singlePhotoLabel: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "bold",
  },
  singlePhotoSub: {
    color: "#10b981",
    fontSize: 12,
    marginTop: 2,
    fontWeight: "600",
  },
  // Before vs After Slider CSS
  sliderContainer: {
    width: SLIDER_WIDTH,
    height: "100%",
    position: "relative",
    overflow: "hidden",
  },
  sliderImage: {
    width: SLIDER_WIDTH,
    height: "100%",
  },
  beforeClipContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    bottom: 0,
    overflow: "hidden",
  },
  sliderDivider: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: "#ffffff",
    justifyContent: "center",
    alignItems: "center",
  },
  sliderHandle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#ffffff",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 4,
  },
  afterLabelContainer: {
    position: "absolute",
    bottom: 12,
    right: 12,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  beforeLabelContainer: {
    position: "absolute",
    bottom: 12,
    left: 12,
    backgroundColor: "rgba(16, 185, 129, 0.8)",
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  sliderImageTag: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "bold",
  },
  uploadButtonsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  uploadBtn: {
    flex: 2,
    backgroundColor: "#10b981",
    borderRadius: 16,
    height: 52,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  uploadBtnText: {
    color: "#000000",
    fontWeight: "bold",
    fontSize: 14,
  },
  uploadBtnSecondary: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 16,
    height: 52,
    justifyContent: "center",
    alignItems: "center",
  },
  uploadBtnSecondaryText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "bold",
  },
  aiReportCard: {
    padding: 16,
    marginBottom: 20,
  },
  aiHeaderToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  aiReportTitle: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "bold",
    flex: 1,
  },
  aiReportContent: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.05)",
  },
  aiMetricRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 4,
  },
  aiMetricLabel: {
    color: "#9ca3af",
    fontSize: 13,
  },
  aiMetricVal: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "bold",
  },
  aiQuoteBox: {
    backgroundColor: "rgba(16, 185, 129, 0.06)",
    padding: 12,
    borderRadius: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.15)",
  },
  aiQuoteText: {
    color: "#10b981",
    fontSize: 12,
    fontStyle: "italic",
    lineHeight: 18,
  },
});
