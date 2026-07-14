export interface VoiceConfig {
  id: string;
  name: string;
  displayName: string;
  description: string;
  gender: "Male" | "Female" | "Unspecified";
  tone: string;
  useCase: string;
}

export interface TTSHistoryItem {
  id: string;
  text: string;
  voice: string;
  emotion: string;
  timestamp: string;
  audioBase64: string;
  duration?: number; // in seconds
}

export interface TTSConfig {
  text: string;
  voice: string;
  emotion: string;
}

export interface VoiceprintData {
  id: string;
  name: string;
  sampleName: string;
  recordedAt: string;
  metrics: {
    pitch: number;      // Hz representation
    speed: number;      // multiplier
    clarity: number;    // %
    energy: number;     // %
    genderBias: string; // Male/Female index
  };
}

export interface CustomAIDesignedVoice {
  id: string;
  name: string;
  description: string;
  gender: "Male" | "Female";
  baseVoice: "Kore" | "Zephyr" | "Puck" | "Charon" | "Fenrir";
  metrics: {
    pitch: number;
    speed: number;
    clarity: number;
    energy: number;
  };
  promptModifier: string;
  createdAt: string;
}

export const AVAILABLE_VOICES: VoiceConfig[] = [
  {
    id: "Kore",
    name: "Kore",
    displayName: "কণ্ঠ ১: সুমিষ্ট ও প্রাঞ্জল (শাবানা)",
    description: "সহজ, স্বাভাবিক এবং শ্রুতিমধুর কথন শৈলী। ঘরোয়া এবং গল্প বলার জন্য উপযুক্ত।",
    gender: "Female",
    tone: "প্রাকৃতিক ও আকর্ষণীয় (Natural & Warm)",
    useCase: "অডিওবুক, পডকাস্ট, শিক্ষা বিষয়ক কনটেন্ট",
  },
  {
    id: "Zephyr",
    name: "Zephyr",
    displayName: "কণ্ঠ ২: পেশাদার ও আত্মবিশ্বাসী (আরিফ)",
    description: "উচ্চ ও স্পষ্ট উচ্চারণ বিশিষ্ট আধুনিক স্বর। সংবাদ এবং কর্পোরেট প্রেজেন্টেশনে দারুণ কাজ করে।",
    gender: "Male",
    tone: "গম্ভীর ও পেশাদার (Professional & Confident)",
    useCase: "খবরের আবৃত্তি, কর্পোরেট প্রেজেন্টেশন, টিউটোরিয়াল",
  },
  {
    id: "Puck",
    name: "Puck",
    displayName: "কণ্ঠ ৩: তরুণ ও প্রাণবন্ত (তাহসান)",
    description: "উৎফুল্ল এবং স্বতঃস্ফূর্ত স্বর। বিজ্ঞাপন এবং তরুণদের কনটেন্টে দারুণ সাড়া ফেলে।",
    gender: "Male",
    tone: "চঞ্চল ও উদ্দীপনাপূর্ণ (Vibrant & Energetic)",
    useCase: "ডিজিটাল বিজ্ঞাপন, সামাজিক যোগাযোগ মাধ্যমের রিলস",
  },
  {
    id: "Charon",
    name: "Charon",
    displayName: "কণ্ঠ ৪: গভীর ও ধ্রুপদী (আসাদ)",
    description: "ভারী ও চমৎকার গম্ভীর কণ্ঠস্বর। চমৎকার বাচনভঙ্গি যা গভীর মনোযোগ আকর্ষণ করতে সক্ষম।",
    gender: "Male",
    tone: "ভারী ও ক্লাসিক্যাল (Deep & Authoritative)",
    useCase: "ডকুমেন্টারি, নাটকীয় বাচনভঙ্গি, আবৃত্তি",
  },
  {
    id: "Fenrir",
    name: "Fenrir",
    displayName: "কণ্ঠ ৫: স্পষ্ট ও সাবলীল (সুচরিতা)",
    description: "নিখুঁত উচ্চারণ এবং স্পষ্ট উচ্চারণের স্বর। নির্দেশনামূলক এবং ব্যাখ্যামূলক ভিডিওর জন্য অতুলনীয়।",
    gender: "Female",
    tone: "স্পষ্ট ও দৃঢ় (Clear & Strong)",
    useCase: "দিকনির্দেশনামূলক ভিডিও, কাস্টমার কেয়ার আইভিআর (IVR)",
  },
];

export const EMOTIONS = [
  { value: "neutral", label: "সাধারণ ও স্বাভাবিক (Natural Voiceover)" },
  { value: "cheerful", label: "উৎফুল্ল ও রোমাঞ্চকর (Cheerful & High Energy)" },
  { value: "inspiring", label: "অনুপ্রেরণামূলক ও আবেগঘন (Motivational & Soulful)" },
  { value: "calm", label: "শান্ত ও শান্তিময় (Deep Calm & Poetry)" },
  { value: "dramatic", label: "নাটকীয় ও উত্তেজনাপূর্ণ (Dramatic Narrative)" },
];

