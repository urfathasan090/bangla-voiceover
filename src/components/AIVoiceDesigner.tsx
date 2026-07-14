import React, { useState } from "react";
import { Sparkles, HelpCircle, Loader2, Play, CheckCircle, Sliders, RefreshCw, Star, ArrowRight, Heart, Volume2 } from "lucide-react";
import { CustomAIDesignedVoice } from "../types";

interface AIVoiceDesignerProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveVoice: (voice: CustomAIDesignedVoice) => void;
}

const PRESETS = [
  {
    title: "ক্ল্যাসিক খবরের পাঠক (News Anchor)",
    prompt: "একটি গভীর গম্ভীর এবং অত্যন্ত সুষ্পষ্ট পুরুষ কণ্ঠস্বর, উচ্চারণ হবে একদম নিখুঁত এবং উপস্থাপনা হবে পেশাদার সংবাদ পাঠকের মতো।",
    tag: "গম্ভীর ও শান্ত"
  },
  {
    title: "রূপকথার দাদু (Grandpa Storyteller)",
    prompt: "একটি বয়স্ক মানুষের কণ্ঠস্বর যার গলায় রয়েছে অত্যন্ত স্নেহ, মমতা এবং প্রবীণতার শান্ত কোমল ভাব। কথা বলার গতি হবে ধীর ও গল্প বলার মতো।",
    tag: "কোমল ও ধীর"
  },
  {
    title: "চঞ্চল অ্যানিমে চরিত্র (Vibrant Anime RJ)",
    prompt: "একটি তরুণী বা বাচ্চার চঞ্চল প্রাণবন্ত কণ্ঠস্বর, অনেক খুশির আমেজ নিয়ে দ্রুত লয়ে এবং হাস্যোজ্জ্বলভাবে কথা বলবে।",
    tag: "উচ্চ পিচ ও দ্রুত"
  },
  {
    title: "বিজ্ঞাপন কমার্শিয়াল ভয়েস (Ad RJ Persona)",
    prompt: "একটি আধুনিক রেডিও আরজে স্টাইলের চমৎকার মডুলেশন যুক্ত কণ্ঠ, যা শ্রোতাদের আকৃষ্ট করতে পারে এবং চমৎকার শক্তির সাথে কথা বলে।",
    tag: "আকর্ষণীয় ও গতিশীল"
  }
];

export default function AIVoiceDesigner({ isOpen, onClose, onSaveVoice }: AIVoiceDesignerProps) {
  const [prompt, setPrompt] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedVoice, setGeneratedVoice] = useState<CustomAIDesignedVoice | null>(null);

  if (!isOpen) return null;

  const handleGenerate = async () => {
    if (!prompt.trim()) return;

    setIsLoading(true);
    setError(null);
    setGeneratedVoice(null);

    try {
      const response = await fetch("/api/design-voice", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prompt }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "ভয়েস ক্যারেক্টার তৈরি করতে ব্যর্থ হয়েছে।");
      }

      if (data.voiceProfile) {
        const voice: CustomAIDesignedVoice = {
          id: "custom-ai-" + Math.random().toString(36).substring(2, 9),
          name: data.voiceProfile.name,
          description: data.voiceProfile.description,
          gender: data.voiceProfile.gender,
          baseVoice: data.voiceProfile.baseVoice,
          metrics: data.voiceProfile.metrics,
          promptModifier: data.voiceProfile.promptModifier,
          createdAt: new Date().toLocaleDateString("bn-BD"),
        };
        setGeneratedVoice(voice);
      } else {
        throw new Error("ভয়েস ডেটা পাওয়া যায়নি।");
      }
    } catch (err: any) {
      console.error("Design Voice Error:", err);
      setError(err.message || "একটি আকস্মিক ত্রুটি দেখা দিয়েছে।");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveAndSelect = () => {
    if (generatedVoice) {
      onSaveVoice(generatedVoice);
      onClose();
    }
  };

  return (
    <div id="ai-voice-designer-backdrop" className="fixed inset-0 bg-black/95 backdrop-blur-md flex items-center justify-center z-50 p-4 md:p-6 overflow-y-auto">
      <div id="ai-voice-designer-content" className="bg-[#090909] border border-zinc-800 rounded-3xl w-full max-w-2xl overflow-hidden relative shadow-2xl">
        {/* Decorative dynamic ambient glow */}
        <div className="absolute top-0 right-0 w-[40%] h-[40%] opacity-10 pointer-events-none" style={{ background: "radial-gradient(circle at 80% 20%, #f59e0b 0%, transparent 60%)" }}></div>
        <div className="absolute bottom-0 left-0 w-[40%] h-[40%] opacity-10 pointer-events-none" style={{ background: "radial-gradient(circle at 20% 80%, #3b82f6 0%, transparent 60%)" }}></div>

        {/* Modal Header */}
        <div className="border-b border-zinc-900 px-6 py-5 flex justify-between items-center bg-zinc-950/80">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Sparkles className="w-5 h-5 fill-amber-400 animate-pulse" />
            </div>
            <div>
              <h3 className="font-bold text-zinc-100 text-sm md:text-base">এআই ভয়েস ক্যারেক্টার ডিজাইনার (AI Voice Designer)</h3>
              <p className="text-[10px] text-zinc-500 font-mono tracking-wider uppercase">MOD-025 / NEURAL ACOUSTIC MODELING</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-zinc-500 hover:text-white text-xs bg-zinc-900 border border-zinc-800 hover:border-zinc-700 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
          >
            বন্ধ করুন
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 md:p-8 space-y-6">
          {!generatedVoice ? (
            <div className="space-y-6">
              <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-900 text-xs text-zinc-400 space-y-1.5 leading-relaxed">
                <div className="flex items-center gap-2 text-amber-400 font-bold mb-1">
                  <Sliders className="w-4 h-4" />
                  ভয়েস ক্যারেক্টার ডিজাইনার কীভাবে কাজ করে?
                </div>
                <p>
                  আপনার স্ক্রিপ্টের জন্য ঠিক কেমন কণ্ঠের চরিত্র চান তা নিচে বাংলায় অথবা ইংরেজিতে বর্ণনা করুন। যেমন: "একটি রহস্যময় গম্ভীর কণ্ঠ" বা "একটি খুব হাসিখুশি নারী কণ্ঠ"। Gemini AI আপনার বর্ণনা বিশ্লেষণ করে নিখুঁত ভোকাল পিচ, স্পিড, স্পষ্টতা এবং কণ্ঠের বাচনভঙ্গি নির্ধারণ করবে।
                </p>
              </div>

              {/* Suggestions Presets */}
              <div className="space-y-2">
                <label className="text-xs text-zinc-400 font-semibold font-mono uppercase tracking-wider">দ্রুত ভয়েস প্রিসেট নির্বাচন করুন (Quick Presets)</label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {PRESETS.map((p, index) => (
                    <button
                      key={index}
                      onClick={() => setPrompt(p.prompt)}
                      className="text-left p-3.5 rounded-xl border border-zinc-900 bg-zinc-950/40 hover:bg-zinc-900/60 hover:border-zinc-800 transition-all cursor-pointer group"
                    >
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs font-bold text-zinc-200 group-hover:text-amber-400 transition-colors">{p.title}</span>
                        <span className="text-[8px] font-mono px-2 py-0.5 rounded-full bg-zinc-900 text-zinc-500">{p.tag}</span>
                      </div>
                      <p className="text-[10px] text-zinc-500 leading-normal line-clamp-2">{p.prompt}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Textarea Prompt */}
              <div className="space-y-2">
                <label className="text-xs text-zinc-400 font-semibold font-mono uppercase tracking-wider">ভয়েসের কাল্পনিক চরিত্র বা স্বভাবের বর্ণনা দিন (Description)</label>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="যেমন: শান্ত মিষ্টভাষী তরুণী, রেডিও জকি কন্ঠ, গম্ভীর নাটকীয় উপস্থাপক..."
                  className="w-full h-28 bg-zinc-950 border border-zinc-800 focus:border-amber-500 focus:ring-1 focus:ring-amber-500 rounded-xl p-3 text-sm text-zinc-100 placeholder-zinc-700 focus:outline-none transition-all resize-none leading-relaxed"
                />
              </div>

              {/* Error block */}
              {error && (
                <div className="bg-red-500/5 border border-red-500/20 p-3 rounded-xl text-xs text-red-400">
                  {error}
                </div>
              )}

              {/* Generate button */}
              <div className="pt-2">
                <button
                  disabled={isLoading || !prompt.trim()}
                  onClick={handleGenerate}
                  className={`w-full flex items-center justify-center gap-2 py-3.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-[0_4px_15px_rgba(245,158,11,0.2)] ${
                    isLoading || !prompt.trim()
                      ? "bg-zinc-800 text-zinc-600 border border-zinc-900 cursor-not-allowed"
                      : "bg-amber-500 text-slate-950 hover:bg-amber-400"
                  }`}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>এআই ক্যারেক্টার তৈরি হচ্ছে...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 fill-current" />
                      <span>এআই দিয়ে ক্যারেক্টার ডিজাইন করুন</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            /* Completed Generated View */
            <div className="space-y-6">
              <div className="bg-amber-500/5 border border-amber-500/20 rounded-2xl p-6 flex gap-4 items-start">
                <div className="w-12 h-12 bg-amber-500/10 text-amber-400 rounded-full flex items-center justify-center flex-shrink-0 border border-amber-500/30">
                  <CheckCircle className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <span className="text-[9px] bg-amber-500/20 text-amber-400 border border-amber-500/40 px-2 py-0.5 rounded-full font-mono uppercase">
                    AI MODEL SYNTHESIZED SUCCESSFULLY
                  </span>
                  <h4 className="font-bold text-base text-zinc-100 pt-1">
                    কণ্ঠ চরিত্র তৈরি সম্পন্ন: <span className="text-amber-400">{generatedVoice.name}</span>
                  </h4>
                  <p className="text-xs text-zinc-400 leading-normal">
                    {generatedVoice.description}
                  </p>
                </div>
              </div>

              {/* Detailed metrics analysis bento style */}
              <div className="bg-zinc-950 border border-zinc-900 rounded-2xl p-6 space-y-4">
                <h5 className="text-[10px] text-zinc-500 font-bold font-mono uppercase tracking-wider flex justify-between">
                  <span>ভোকাল প্রোফাইল বিশ্লেষণ (Acoustic DNA Metrics)</span>
                  <span className="text-amber-400">বেস মডেল: {generatedVoice.baseVoice}</span>
                </h5>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-zinc-900/40 p-4 rounded-xl border border-zinc-800 text-center">
                    <span className="text-[9px] text-zinc-500 font-mono block">ভয়েস পিচ</span>
                    <strong className="text-lg text-white block mt-1">{generatedVoice.metrics.pitch} Hz</strong>
                    <span className="text-[8px] text-zinc-600 block">
                      {generatedVoice.gender === "Male" ? "গভীর পুরুষালি" : "উচ্চ ও সুমিষ্ট"}
                    </span>
                  </div>
                  <div className="bg-zinc-900/40 p-4 rounded-xl border border-zinc-800 text-center">
                    <span className="text-[9px] text-zinc-500 font-mono block">গতি (Tempo)</span>
                    <strong className="text-lg text-white block mt-1">{generatedVoice.metrics.speed.toFixed(2)}x</strong>
                    <span className="text-[8px] text-amber-500 block">অত্যন্ত সাবলীল</span>
                  </div>
                  <div className="bg-zinc-900/40 p-4 rounded-xl border border-zinc-800 text-center">
                    <span className="text-[9px] text-zinc-500 font-mono block">উচ্চারণ স্পষ্টতা</span>
                    <strong className="text-lg text-amber-400 block mt-1">{generatedVoice.metrics.clarity}%</strong>
                    <span className="text-[8px] text-zinc-600 block">হাই-ডেফিনিশন</span>
                  </div>
                  <div className="bg-zinc-900/40 p-4 rounded-xl border border-zinc-800 text-center">
                    <span className="text-[9px] text-zinc-500 font-mono block">ভোকাল এনার্জি</span>
                    <strong className="text-lg text-blue-400 block mt-1">{generatedVoice.metrics.energy}%</strong>
                    <span className="text-[8px] text-zinc-600 block">প্রাণবন্ত পরিবেশনা</span>
                  </div>
                </div>

                <div className="bg-zinc-900/20 p-4 rounded-xl border border-zinc-900 space-y-1">
                  <span className="text-[9px] text-zinc-500 font-mono block uppercase">এআই ডিকশন প্রম্পট (Synthesis Guidelines)</span>
                  <p className="text-xs text-zinc-400 font-mono leading-relaxed bg-zinc-950 p-2.5 rounded-lg border border-zinc-800/40 select-all">
                    {generatedVoice.promptModifier}
                  </p>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex gap-3">
                <button
                  onClick={() => setGeneratedVoice(null)}
                  className="flex-1 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-zinc-300 py-3 rounded-xl text-xs font-bold uppercase transition-all cursor-pointer"
                >
                  নতুন চরিত্র তৈরি করুন
                </button>
                <button
                  onClick={handleSaveAndSelect}
                  className="flex-1 bg-amber-500 hover:bg-amber-400 text-slate-950 py-3 rounded-xl text-xs font-bold uppercase transition-all cursor-pointer shadow-[0_4px_12px_rgba(245,158,11,0.2)] text-center flex items-center justify-center gap-1.5"
                >
                  <span>স্টুডিওতে ক্যারেক্টারটি ব্যবহার করুন</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
