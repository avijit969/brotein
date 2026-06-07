import type { InstantRules } from "@instantdb/react-native";

const rules = {
  $users: {
    allow: {
      view: "auth.id != null",
      create: "true",
      update: "auth.id == data.id",
    },
  },
  meals: {
    allow: {
      view: "auth.id != null && auth.id in data.ref('user.id')",
      create: "auth.id != null",
      update: "auth.id != null && auth.id in data.ref('user.id')",
      delete: "auth.id != null && auth.id in data.ref('user.id')",
    },
  },
  workouts: {
    allow: {
      view: "auth.id != null && auth.id in data.ref('user.id')",
      create: "auth.id != null",
      update: "auth.id != null && auth.id in data.ref('user.id')",
      delete: "auth.id != null && auth.id in data.ref('user.id')",
    },
  },
  photos: {
    allow: {
      view: "auth.id != null && auth.id in data.ref('user.id')",
      create: "auth.id != null",
      update: "auth.id != null && auth.id in data.ref('user.id')",
      delete: "auth.id != null && auth.id in data.ref('user.id')",
    },
  },
  streaks: {
    allow: {
      view: "auth.id != null && auth.id in data.ref('user.id')",
      create: "auth.id != null",
      update: "auth.id != null && auth.id in data.ref('user.id')",
      delete: "auth.id != null && auth.id in data.ref('user.id')",
    },
  },
  notifications: {
    allow: {
      view: "auth.id != null && auth.id in data.ref('user.id')",
      create: "auth.id != null",
      update: "auth.id != null && auth.id in data.ref('user.id')",
      delete: "auth.id != null && auth.id in data.ref('user.id')",
    },
  },
  achievements: {
    allow: {
      view: "auth.id != null && auth.id in data.ref('user.id')",
      create: "auth.id != null",
      update: "auth.id != null && auth.id in data.ref('user.id')",
      delete: "auth.id != null && auth.id in data.ref('user.id')",
    },
  },
} satisfies InstantRules;

export default rules;
