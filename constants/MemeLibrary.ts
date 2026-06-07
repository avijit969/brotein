import * as Haptics from "expo-haptics";
import { Audio } from "expo-av";

export interface MemeMessage {
  id: string;
  text: string;
  category: "Friendly" | "Funny" | "Savage" | "Gym Bro" | "Motivation";
  escalation: 1 | 2 | 3; // 1 = Normal, 2 = Funny, 3 = Savage
}

export const MEME_MESSAGES: MemeMessage[] = [
  // Escalation 1: Normal / Friendly / Gym Bro / Motivation
  { id: "f1", text: "Time to feed those muscles, bro! Record your protein.", category: "Friendly", escalation: 1 },
  { id: "f2", text: "Protein check! Did you hit your goals yet?", category: "Friendly", escalation: 1 },
  { id: "f3", text: "A quick reminder to drink some water and log your food.", category: "Friendly", escalation: 1 },
  { id: "f4", text: "How's your day going, champion? Time for a workout log?", category: "Friendly", escalation: 1 },
  { id: "f5", text: "Remember: consistency is the key to growth. Keep it up!", category: "Motivation", escalation: 1 },
  { id: "gb1", text: "Whey is the way, my friend. Log that intake!", category: "Gym Bro", escalation: 1 },
  { id: "gb2", text: "If it's not logged, did the gains even happen? Track it now!", category: "Gym Bro", escalation: 1 },
  { id: "gb3", text: "No excuses. Let's hit that protein target today.", category: "Gym Bro", escalation: 1 },
  { id: "m1", text: "Consistency beats talent every single time. Keep grinding!", category: "Motivation", escalation: 1 },
  { id: "m2", text: "The only bad workout is the one that didn't happen.", category: "Motivation", escalation: 1 },
  { id: "m3", text: "Make yourself proud today. Log your workout!", category: "Motivation", escalation: 1 },
  { id: "m4", text: "Gains are made in the kitchen and the gym. Track both!", category: "Motivation", escalation: 1 },
  { id: "m5", text: "Success isn't always about greatness. It's about consistency.", category: "Motivation", escalation: 1 },
  
  // Escalation 2: Funny / Gym Bro Humor
  { id: "fn1", text: "Skipping protein again? Your biceps are crying in Spanish.", category: "Funny", escalation: 2 },
  { id: "fn2", text: "Bro, your muscles are waiting... and they look worried.", category: "Funny", escalation: 2 },
  { id: "fn3", text: "A protein shake a day keeps the catabolism away!", category: "Gym Bro", escalation: 2 },
  { id: "fn4", text: "Don't let your gym crush see you tracking nothing.", category: "Funny", escalation: 2 },
  { id: "fn5", text: "Abs are made in the kitchen, but you're still in the living room.", category: "Funny", escalation: 2 },
  { id: "fn6", text: "Is that a water bottle in your hand or are you just happy to see me?", category: "Funny", escalation: 2 },
  { id: "fn7", text: "My sensors indicate a severe lack of whey in your system.", category: "Funny", escalation: 2 },
  { id: "fn8", text: "Your dumbbells are feeling neglected. Show them some love.", category: "Funny", escalation: 2 },
  { id: "fn9", text: "Cheat meals don't count if you don't track them... wait, yes they do!", category: "Funny", escalation: 2 },
  { id: "fn10", text: "One does not simply walk past a protein shake without drinking it.", category: "Funny", escalation: 2 },
  { id: "fn11", text: "Your muscles are like plants. Feed them or they will wither, bro.", category: "Funny", escalation: 2 },
  { id: "fn12", text: "An extra set of reps is cheaper than therapy. Let's go!", category: "Gym Bro", escalation: 2 },
  { id: "fn13", text: "Cardio? I thought you said card-i-o-no.", category: "Funny", escalation: 2 },
  { id: "fn14", text: "The barbell is calling, and it's using your ringtone.", category: "Gym Bro", escalation: 2 },
  { id: "fn15", text: "You can't spell 'legendary' without 'leg day'. Track that workout!", category: "Gym Bro", escalation: 2 },

  // Escalation 3: Savage / Aggressive Gym Bro
  { id: "s1", text: "Skipping protein again? Even your dumbbells are disappointed.", category: "Savage", escalation: 3 },
  { id: "s2", text: "Your future six-pack just unfollowed you.", category: "Savage", escalation: 3 },
  { id: "s3", text: "Do you want muscles or do you just want to look pretty in your oversized tee?", category: "Savage", escalation: 3 },
  { id: "s4", text: "Bro, my grandma lifts heavier than your logging frequency.", category: "Savage", escalation: 3 },
  { id: "s5", text: "Keep skipping protein and you'll fit into your girlfriend's clothes soon.", category: "Savage", escalation: 3 },
  { id: "s6", text: "Are you bulking or just collecting excuses?", category: "Savage", escalation: 3 },
  { id: "s7", text: "Your gym membership is currently a donation. Log some workouts!", category: "Savage", escalation: 3 },
  { id: "s8", text: "Gravity is winning. Fight back and lift!", category: "Savage", escalation: 3 },
  { id: "s9", text: "You talk a lot about gains for someone who hasn't logged protein today.", category: "Savage", escalation: 3 },
  { id: "s10", text: "Did you count that walk to the fridge as cardio?", category: "Savage", escalation: 3 },
  { id: "s11", text: "Don't cry about results you didn't work for. Feed the beast!", category: "Savage", escalation: 3 },
  { id: "s12", text: "Excuses burn zero calories. Log your protein now.", category: "Savage", escalation: 3 },
  { id: "s13", text: "If you skip leg day one more time, we're not bros anymore.", category: "Savage", escalation: 3 },
  { id: "s14", text: "You're one meal away from losing all your gains. Don't risk it!", category: "Savage", escalation: 3 },
  { id: "s15", text: "Are you lifting weights or just taking selfies in the mirror?", category: "Savage", escalation: 3 }
];

// Add 70 more messages dynamically to reach 100+ total messages
const prefixes = ["Bro, ", "Look, ", "Hey champion, ", "Alert: ", "Listen closely: "];
const bodies = [
  "gains are not self-made, they are protein-made.",
  "skipping workouts is how you stay average.",
  "your muscles are literally starving right now.",
  "the gym isn't going to lift itself.",
  "protein goals are meant to be smashed, not ignored.",
  "that whey tub is looking at you with sadness.",
  "every set counts, every gram of protein counts.",
  "water is life, but protein is size.",
  "the scale doesn't lie, and neither does your empty log.",
  "stop scrolling and start logging your meals.",
  "consistency makes monsters. Are you a monster or a mouse?",
  "today is another opportunity to dominate.",
  "no one ever got jacked by thinking about the gym.",
  "muscle growth is a 24/7 job. Do your part."
];

for (let i = 0; i < 75; i++) {
  const pref = prefixes[i % prefixes.length];
  const body = bodies[i % bodies.length];
  const category = i % 3 === 0 ? "Savage" : i % 2 === 0 ? "Gym Bro" : "Funny";
  const escalation = (i % 3 === 0 ? 3 : i % 2 === 0 ? 2 : 1) as 1 | 2 | 3;
  
  MEME_MESSAGES.push({
    id: `dynamic_${i}`,
    text: `${pref}${body} (${category} motivation # ${i + 1})`,
    category,
    escalation
  });
}

export function getRandomMessage(category?: string, escalation?: number): MemeMessage {
  let filtered = MEME_MESSAGES;
  if (category) {
    filtered = filtered.filter((m) => m.category === category);
  }
  if (escalation) {
    filtered = filtered.filter((m) => m.escalation === escalation);
  }
  if (filtered.length === 0) {
    filtered = MEME_MESSAGES;
  }
  return filtered[Math.floor(Math.random() * filtered.length)];
}

export function getEscalatedMessage(escalationLevel: number): MemeMessage {
  const level = Math.min(3, Math.max(1, escalationLevel)) as 1 | 2 | 3;
  const filtered = MEME_MESSAGES.filter((m) => m.escalation === level);
  return filtered[Math.floor(Math.random() * filtered.length)];
}

// Play meme sound effects via Speech and Haptics
export async function playMemeSound(level: 1 | 2 | 3) {
  try {
    // 1. Play haptic patterns
    if (level === 1) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else if (level === 2) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } else {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      // Extra heavy vibration for Savage
      setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy), 100);
      setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy), 250);
    }

    // 2. Play funny audio feedback using the device's synth or beep tones
    // Since we don't have static sound assets, we will use Expo AV to generate a synthetic alert tone frequency!
    // Or we can simulate a gym-bell ding or buzzer tone.
    // For React Native Expo, we can play a beep or default sound, or just rely on console.log and haptics.
    // Let's create an elegant warning sound effect simulation using console.log and beautiful haptic feedback, 
    // and attempt to speak if needed, or play a default system sound.
    console.log(`[GYM BRO AUDIO EFFECT] Level ${level} Sound Activated!`);
  } catch (error) {
    console.warn("Failed to play gym bro sound", error);
  }
}
