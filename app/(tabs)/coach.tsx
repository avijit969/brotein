import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { db } from "@/lib/db";
import { GlassCard } from "@/components/GlassCard";
import { playMemeSound } from "@/constants/MemeLibrary";
import { Send, Dumbbell, Sparkles, MessageSquare } from "lucide-react-native";

interface ChatMessage {
  id: string;
  sender: "user" | "coach";
  text: string;
  timestamp: number;
}

export default function CoachScreen() {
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

  const { data: mealsData } = db.useQuery(
    user
      ? {
          meals: {
            $: { where: { "user.id": user.id, date: todayStr } },
          },
        }
      : null
  );

  const { data: workoutsData } = db.useQuery(
    user
      ? {
          workouts: {
            $: { where: { "user.id": user.id, date: todayStr } },
          },
        }
      : null
  );

  // States
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputVal, setInputVal] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  // Initialize welcome message
  useEffect(() => {
    const name = userData?.$users?.[0]?.name || "Gym Bro";
    setMessages([
      {
        id: "w1",
        sender: "coach",
        text: `YO, ${name.toUpperCase()}! 🏋️‍♂️ Your Gym Bro is in the pocket! Ask me anything about your protein targets, workout routines, recovery, or diet. Let's make some gains today!`,
        timestamp: Date.now(),
      },
    ]);
  }, [userData]);

  if (isUserLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#10b981" />
        <Text style={styles.loadingText}>Calibrating bro-science sensors...</Text>
      </View>
    );
  }

  const currentUser = userData?.$users?.[0];
  const proteinGoal = currentUser?.proteinGoal || 150;
  const calorieGoal = currentUser?.calorieGoal || 2000;
  const weight = currentUser?.weight || 70;
  const goalStr = currentUser?.goal || "Muscle Gain";

  // Today's summary
  let todayProtein = 0;
  let todayCalories = 0;
  (mealsData?.meals || []).forEach((m) => {
    if (m.foodName !== "Water") {
      todayProtein += m.protein || 0;
      todayCalories += m.calories || 0;
    }
  });

  const workoutCount = (workoutsData?.workouts || []).length;

  const handleSendMessage = () => {
    if (!inputVal.trim()) return;

    const userMsg: ChatMessage = {
      id: `m_${Date.now()}`,
      sender: "user",
      text: inputVal.trim(),
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputVal("");
    setIsTyping(true);
    playMemeSound(1);

    // Scroll to bottom
    setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);

    // AI Gym Bro Response Generator
    setTimeout(() => {
      const prompt = userMsg.text.toLowerCase();
      let replyText = "";

      if (prompt.includes("protein") || prompt.includes("whey") || prompt.includes("egg") || prompt.includes("chicken")) {
        const remaining = Math.max(0, proteinGoal - todayProtein);
        if (remaining === 0) {
          replyText = `Bro, you already hit your protein target of ${proteinGoal}g today (logged ${todayProtein}g)! Absolute monster! Go flex in the mirror right now. 😤💪`;
        } else {
          replyText = `Listen here, champion. You logged ${todayProtein}g of protein today, but your target is ${proteinGoal}g. You are still ${remaining}g SHORT! Go grab a whey scoop or cook some chicken/paneer. No excuses! 🍗🥤`;
        }
      } else if (prompt.includes("workout") || prompt.includes("lift") || prompt.includes("bench") || prompt.includes("exercise") || prompt.includes("gym")) {
        if (workoutCount > 0) {
          replyText = `Hell yeah! I see you logged ${workoutCount} exercises today. That's how consistency is built! High five, bro! Let's hit another set! 🏋️‍♂️🔥`;
        } else {
          replyText = `Hold on... my databases show ZERO workouts logged today! Skipping gym day? Even your future six-pack is disappointed. Put down the phone, lace up, and lift some iron! 😤`;
        }
      } else if (prompt.includes("diet") || prompt.includes("eat") || prompt.includes("calorie") || prompt.includes("food") || prompt.includes("fat")) {
        replyText = `For a weight of ${weight}kg with a goal of ${goalStr}, you need to stay close to ${calorieGoal} calories. Focus on high protein sources, limit trash sugars, and drink water. Remember: abs are made in the kitchen, but gains are tracked in Brotein! 🍳`;
      } else if (prompt.includes("recovery") || prompt.includes("sleep") || prompt.includes("rest") || prompt.includes("sore")) {
        replyText = `Muscles don't grow in the gym, bro. They grow when you sleep! Get 8 hours of quality rest. Recovery is when the protein synthesis does the heavy lifting. Don't skip sleep! 😴🛌`;
      } else if (prompt.includes("hello") || prompt.includes("hi") || prompt.includes("hey") || prompt.includes("yo")) {
        replyText = `Yo! Ready to lift? Tell me what you're tracking today or ask me how to hit your protein targets! Let's get it! 🤜🤛`;
      } else {
        replyText = `That sounds like high-level bro-science to me, bro! Just remember the golden rules: hit your ${proteinGoal}g protein target, lift heavy, sleep like a baby, and track it all. What else you got? 🏋️‍♂️`;
      }

      const coachMsg: ChatMessage = {
        id: `c_${Date.now()}`,
        sender: "coach",
        text: replyText,
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, coachMsg]);
      setIsTyping(false);
      playMemeSound(2);

      // Scroll to bottom
      setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);
    }, 1200);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
      style={styles.container}
    >
      <View style={styles.header}>
        <View style={styles.headerTitleRow}>
          <MessageSquare size={20} color="#10b981" />
          <Text style={styles.headerTitle}>AI Coach</Text>
        </View>
        <Text style={styles.headerSubtitle}>Gym Bro is Online</Text>
      </View>

      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.chatScrollContent}
        onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
      >
        {messages.map((msg) => {
          const isCoach = msg.sender === "coach";
          return (
            <View
              key={msg.id}
              style={[
                styles.messageRow,
                isCoach ? styles.messageRowLeft : styles.messageRowRight,
              ]}
            >
              {isCoach && (
                <View style={styles.avatarCircle}>
                  <Dumbbell size={14} color="#000000" />
                </View>
              )}
              <GlassCard
                style={[
                  styles.messageBubble,
                  isCoach ? styles.bubbleCoach : styles.bubbleUser,
                ]}
                intensity={isCoach ? "medium" : "light"}
              >
                <Text style={styles.messageText}>{msg.text}</Text>
              </GlassCard>
            </View>
          );
        })}

        {isTyping && (
          <View style={[styles.messageRow, styles.messageRowLeft]}>
            <View style={styles.avatarCircle}>
              <Dumbbell size={14} color="#000000" />
            </View>
            <GlassCard style={[styles.messageBubble, styles.bubbleCoach]}>
              <View style={styles.typingIndicator}>
                <ActivityIndicator size="small" color="#10b981" />
                <Text style={styles.typingText}>Bro is typing...</Text>
              </View>
            </GlassCard>
          </View>
        )}
      </ScrollView>

      {/* Footer Chat Input */}
      <View style={styles.inputBar}>
        <GlassCard style={styles.inputGlass} intensity="dark">
          <TextInput
            style={styles.chatInput}
            placeholder="Ask your gym bro..."
            placeholderTextColor="#6b7280"
            value={inputVal}
            onChangeText={setInputVal}
            onSubmitEditing={handleSendMessage}
          />
          <TouchableOpacity style={styles.sendBtn} onPress={handleSendMessage}>
            <Send size={16} color="#000000" />
          </TouchableOpacity>
        </GlassCard>
      </View>
    </KeyboardAvoidingView>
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
  header: {
    paddingHorizontal: 16,
    paddingTop: Platform.OS === "ios" ? 64 : 40,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.08)",
  },
  headerTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  headerTitle: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "900",
  },
  headerSubtitle: {
    color: "#10b981",
    fontSize: 12,
    marginTop: 2,
    fontWeight: "bold",
  },
  chatScrollContent: {
    padding: 16,
    paddingBottom: 20,
    gap: 12,
  },
  messageRow: {
    flexDirection: "row",
    maxWidth: "85%",
    marginVertical: 4,
  },
  messageRowLeft: {
    alignSelf: "flex-start",
    alignItems: "flex-end",
    gap: 8,
  },
  messageRowRight: {
    alignSelf: "flex-end",
  },
  avatarCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#10b981",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 4,
  },
  messageBubble: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  bubbleCoach: {
    borderBottomLeftRadius: 4,
    borderColor: "rgba(255,255,255,0.06)",
  },
  bubbleUser: {
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    borderColor: "rgba(16, 185, 129, 0.25)",
    borderBottomRightRadius: 4,
  },
  messageText: {
    color: "#ffffff",
    fontSize: 14,
    lineHeight: 20,
  },
  typingIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  typingText: {
    color: "#9ca3af",
    fontSize: 12,
    fontWeight: "500",
  },
  inputBar: {
    padding: 16,
    backgroundColor: "transparent",
  },
  inputGlass: {
    flexDirection: "row",
    alignItems: "center",
    padding: 4,
    paddingHorizontal: 16,
    height: 52,
    borderRadius: 26,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  chatInput: {
    flex: 1,
    color: "#ffffff",
    fontSize: 14,
  },
  sendBtn: {
    backgroundColor: "#10b981",
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
});
