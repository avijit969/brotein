import { i } from "@instantdb/react-native";

const _schema = i.schema({
  entities: {
    $files: i.entity({
      path: i.string().unique().indexed(),
      url: i.string(),
    }),
    $users: i.entity({
      email: i.string().unique().indexed().optional(),
      imageURL: i.string().optional(),
      type: i.string().optional(),
      name: i.string().optional(),
      age: i.number().optional(),
      gender: i.string().optional(),
      weight: i.number().optional(),
      height: i.number().optional(),
      goal: i.string().optional(), // Weight Gain, Weight Loss, Muscle Gain, Lean Bulk
      activityLevel: i.string().optional(), // Sedentary, Light, Moderate, Active, Extreme
      experience: i.string().optional(), // Beginner, Intermediate, Advanced
      dietaryPreference: i.string().optional(), // Vegetarian, Eggitarian, Non-Vegetarian
      dailyBudget: i.string().optional(), // Economy, Moderate, Premium
      proteinGoal: i.number().optional(),
      calorieGoal: i.number().optional(),
      waterGoal: i.number().optional(),
      xp: i.number().optional(),
      level: i.number().optional(),
      isOnboarded: i.any().optional(), // using any/boolean to track onboarding status
    }),
    colors: i.entity({
      value: i.string(),
    }),
    meals: i.entity({
      date: i.string().indexed(), // YYYY-MM-DD
      timestamp: i.number().indexed(),
      foodName: i.string(),
      protein: i.number(),
      calories: i.number(),
      carbs: i.number(),
      fat: i.number(),
      mealType: i.string(), // Breakfast, Lunch, Dinner, Snack, Pre Workout, Post Workout
    }),
    workouts: i.entity({
      date: i.string().indexed(), // YYYY-MM-DD
      timestamp: i.number().indexed(),
      exercise: i.string(),
      workoutType: i.string(), // Push, Pull, Legs, Full Body
      setsCount: i.number(),
      reps: i.string(), // comma-separated reps e.g., "10,10,8"
      weight: i.string(), // comma-separated weights e.g., "60,60,65"
    }),
    photos: i.entity({
      date: i.string().indexed(), // YYYY-MM-DD
      timestamp: i.number().indexed(),
      pose: i.string(), // Front, Side, Back
      weight: i.number(),
      localUri: i.string().optional(),
    }),
    streaks: i.entity({
      currentStreak: i.number(),
      bestStreak: i.number(),
      lastActiveDate: i.string(), // YYYY-MM-DD
    }),
    notifications: i.entity({
      title: i.string(),
      body: i.string(),
      type: i.string(), // Breakfast, Lunch, Dinner, Water, Workout, Sleep
      timestamp: i.number().indexed(),
      read: i.any(),
    }),
    achievements: i.entity({
      badge: i.string(), // Bronze, Silver, Gold, Diamond
      xpReward: i.number(),
      unlockedAt: i.number().indexed(),
    }),
  },
  rooms: {},
  links: {
    $usersLinkedPrimaryUser: {
      forward: {
        on: "$users",
        has: "one",
        label: "linkedPrimaryUser",
        onDelete: "cascade",
      },
      reverse: {
        on: "$users",
        has: "many",
        label: "linkedGuestUsers",
      },
    },
    userMeals: {
      forward: { on: "meals", has: "one", label: "user" },
      reverse: { on: "$users", has: "many", label: "meals" },
    },
    userWorkouts: {
      forward: { on: "workouts", has: "one", label: "user" },
      reverse: { on: "$users", has: "many", label: "workouts" },
    },
    userPhotos: {
      forward: { on: "photos", has: "one", label: "user" },
      reverse: { on: "$users", has: "many", label: "photos" },
    },
    photoImage: {
      forward: { on: "photos", has: "one", label: "image" },
      reverse: { on: "$files", has: "many", label: "photos" },
    },
    userStreak: {
      forward: { on: "streaks", has: "one", label: "user" },
      reverse: { on: "$users", has: "one", label: "streak" },
    },
    userNotifications: {
      forward: { on: "notifications", has: "one", label: "user" },
      reverse: { on: "$users", has: "many", label: "notifications" },
    },
    userAchievements: {
      forward: { on: "achievements", has: "one", label: "user" },
      reverse: { on: "$users", has: "many", label: "achievements" },
    },
  },
});

type _AppSchema = typeof _schema;
interface AppSchema extends _AppSchema {}
const schema: AppSchema = _schema;

export type { AppSchema };
export default schema;
