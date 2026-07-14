import React, { useState, useEffect } from "react";
import { Sparkles, Play, RotateCcw, Volume2, Info, ArrowRight, CornerDownRight, Loader2, Music4, Mic, Mic2 } from "lucide-react";
import VoiceSelector from "./components/VoiceSelector";
import AudioPlayer from "./components/AudioPlayer";
import HistoryList from "./components/HistoryList";
import VoiceCloner from "./components/VoiceCloner";
import AIVoiceDesigner from "./components/AIVoiceDesigner";
import { TTSHistoryItem, EMOTIONS, VoiceprintData, CustomAIDesignedVoice } from "./types";

const DEFAULT_QUOTE = "ঝড় যতই শক্তিশালী হোক, নিজের লক্ষ্যে অটল থাকা মানুষকে থামিয়ে রাখা যায় না। কারণ সাহস সবসময় ভয়ের চেয়ে শক্তিশালী।";
const TRANSLATION = "No matter how strong the storm is, a person who is steadfast in their goal cannot be stopped. Because courage is always stronger than fear.";

export default function App() {
  const [text, setText] = useState(DEFAULT_QUOTE);
  const [selectedVoice, setSelectedVoice] = useState("Kore");
  const [selectedEmotion, setSelectedEmotion] = useState("neutral");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audioBase64, setAudioBase64] = useState<string | null>(null);
  const [history, setHistory] = useState<TTSHistoryItem[]>([]);
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null);

  // Cloned Voice States
  const [clonedVoice, setClonedVoice] = useState<VoiceprintData | null>(null);
  const [isClonerOpen, setIsClonerOpen] = useState(false);

  // AI Voice Designer States
  const [customVoices, setCustomVoices] = useState<CustomAIDesignedVoice[]>([]);
  const [isAIDesignerOpen, setIsAIDesignerOpen] = useState(false);

  // Load history, cloned voice, and custom AI voices from local storage on mount
  useEffect(() => {
    try {
      const storedHistory = localStorage.getItem("bengali_tts_history");
      if (storedHistory) {
        setHistory(JSON.parse(storedHistory));
      }

      const storedClone = localStorage.getItem("bengali_cloned_voice");
      if (storedClone) {
        setClonedVoice(JSON.parse(storedClone));
      }

      const storedCustomVoices = localStorage.getItem("bengali_custom_ai_voices");
      if (storedCustomVoices) {
        setCustomVoices(JSON.parse(storedCustomVoices));
      }
    } catch (e) {
      console.error("Failed to load local storage data:", e);
    }
  }, []);

  // Save history helper
  const saveHistory = (newHistory: TTSHistoryItem[]) => {
    setHistory(newHistory);
    try {
      // Strip out the heavy audioBase64 strings before saving to localStorage
      // to keep local storage compact and prevent QuotaExceededError.
      const historyToSave = newHistory.map(({ audioBase64, ...rest }) => rest);
      localStorage.setItem("bengali_tts_history", JSON.stringify(historyToSave));
    } catch (e) {
      console.error("Failed to save history:", e);
    }
  };

  // Save cloned voice
  const handleSaveClone = (clone: VoiceprintData) => {
    setClonedVoice(clone);
    try {
      localStorage.setItem("bengali_cloned_voice", JSON.stringify(clone));
    } catch (e) {
      console.error("Failed to save cloned voice:", e);
    }
    // Auto-select the newly cloned voice!
    setSelectedVoice("ClonedVoice");
  };

  // Save custom AI voice
  const handleSaveCustomVoice = (voice: CustomAIDesignedVoice) => {
    const updatedCustomVoices = [voice, ...customVoices];
    setCustomVoices(updatedCustomVoices);
    try {
      localStorage.setItem("bengali_custom_ai_voices", JSON.stringify(updatedCustomVoices));
    } catch (e) {
      console.error("Failed to save custom AI voice:", e);
    }
    // Auto-select the designed AI voice character!
    setSelectedVoice(voice.id);
  };

  const handleSynthesize = async () => {
    if (!text.trim()) return;

    setIsLoading(true);
    setError(null);
    setAudioBase64(null);

    const customVoiceData = customVoices.find(v => v.id === selectedVoice) || null;

    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: text,
          voice: selectedVoice,
          emotion: selectedEmotion,
          clonedVoiceData: selectedVoice === "ClonedVoice" ? clonedVoice : null,
          customVoiceData: customVoiceData,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to generate text to speech.");
      }

      if (data.audioBase64) {
        setAudioBase64(data.audioBase64);
        
        // Find human readable voice name for history
        let voiceNameString = selectedVoice;
        if (selectedVoice === "ClonedVoice") {
          voiceNameString = clonedVoice?.name || "Cloned Voice";
        } else if (customVoiceData) {
          voiceNameString = customVoiceData.name;
        }

        // Add to history
        const newItem: TTSHistoryItem = {
          id: Math.random().toString(36).substring(2, 9),
          text: text,
          voice: voiceNameString,
          emotion: selectedEmotion,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          audioBase64: data.audioBase64,
        };
        
        const updatedHistory = [newItem, ...history].slice(0, 30); // Max 30 entries
        saveHistory(updatedHistory);
        setActiveHistoryId(newItem.id);
      } else {
        throw new Error("No audio payload returned from backend.");
      }
    } catch (err: any) {
      console.error("Synthesis error:", err);
      setError(err.message || "An unexpected network error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectHistoryItem = (item: TTSHistoryItem) => {
    setActiveHistoryId(item.id);
    setAudioBase64(item.audioBase64 || null);
    setText(item.text);
    
    // Match against standard voice name, cloned voice, or custom designed voices
    const matchedCustomVoice = customVoices.find(cv => cv.name === item.voice);
    if (matchedCustomVoice) {
      setSelectedVoice(matchedCustomVoice.id);
    } else if (clonedVoice && item.voice === clonedVoice.name) {
      setSelectedVoice("ClonedVoice");
    } else {
      setSelectedVoice(item.voice);
    }
    setSelectedEmotion(item.emotion);
  };

  const handleDeleteHistoryItem = (id: string) => {
    const updated = history.filter((item) => item.id !== id);
    saveHistory(updated);
    if (activeHistoryId === id) {
      setActiveHistoryId(null);
      setAudioBase64(null);
    }
  };

  const handleResetText = () => {
    setText("");
  };

  return (
    <div className="min-h-screen w-full bg-[#050505] text-[#f4f4f4] font-sans flex flex-col relative overflow-x-hidden">
      {/* Background radial soft light gradient to match "Elegant Dark" aesthetic */}
      <div className="absolute top-0 right-0 w-[60%] h-[80%] opacity-10 pointer-events-none" style={{ background: "radial-gradient(circle at 80% 20%, #ffffff 0%, transparent 60%)" }}></div>
      <div className="absolute bottom-0 left-0 w-[50%] h-[50%] opacity-5 pointer-events-none" style={{ background: "radial-gradient(circle at 20% 80%, #ffffff 0%, transparent 60%)" }}></div>

      {/* Elegant Header */}
      <header className="flex justify-between items-center z-10 border-b border-[#222] px-8 md:px-16 py-6 bg-[#050505]/80 backdrop-blur-md sticky top-0">
        <div className="flex flex-col">
          <span className="tracking-[0.3em] text-[10px] font-bold text-[#888] uppercase flex items-center gap-1.5">
            <Mic2 className="w-3 h-3 text-emerald-400 animate-pulse" />
            TEXT TO VOICEOVER IN BANGLA
          </span>
          <span className="text-[11px] font-mono text-[#555] mt-0.5">MOD-024 / ADVANCED SYNTHESIS</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="w-8 h-[1px] bg-[#444] hidden sm:block"></div>
          <div className="text-[10px] tracking-widest text-[#777] uppercase font-mono">
            Professional Voiceover Suite
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-6 md:px-16 py-8 z-10 flex flex-col gap-10">
        
        {/* Visual Quote Banner - Preserved high-fidelity styling for motivation quote */}
        <div className="border border-[#222] bg-[#0c0c0c]/40 rounded-2xl p-8 md:p-12 relative overflow-hidden transition-all hover:border-zinc-800">
          <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-emerald-500 via-amber-500 to-transparent"></div>
          
          <div className="mb-6 flex gap-2">
            <div className="w-2 h-2 rounded-full bg-white opacity-25"></div>
            <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
            <div className="w-2 h-2 rounded-full bg-white opacity-25"></div>
          </div>

          <div className="max-w-4xl space-y-4">
            <h1 className="text-3xl md:text-5xl font-light tracking-tight text-zinc-100 leading-tight">
              {DEFAULT_QUOTE}
            </h1>
            <div className="border-l border-zinc-800 pl-6 py-2">
              <p className="text-zinc-500 text-sm md:text-base font-serif italic">
                "{TRANSLATION}"
              </p>
            </div>
            
            <div className="pt-4 flex flex-wrap gap-3 items-center">
              <button
                onClick={() => setText(DEFAULT_QUOTE)}
                className="px-6 py-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-xs text-zinc-300 rounded-lg tracking-wider uppercase transition-all duration-300 flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
                Load Preset Quote
              </button>
              
              <div className="flex flex-col text-[10px] text-[#555] uppercase tracking-tighter">
                <span className="font-mono">Core Principle</span>
                <span className="text-zinc-400 font-medium">The Indomitable Will</span>
              </div>
            </div>
          </div>
        </div>

        {/* Workspace Console Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Synth Editor & Settings */}
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-zinc-950/40 border border-zinc-900 rounded-2xl p-6 md:p-8 space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-base font-semibold text-zinc-200 flex items-center gap-2">
                  <CornerDownRight className="w-4 h-4 text-emerald-500" />
                  ভয়েস ওভার জেনারেটর (Voiceover Panel)
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleResetText}
                    className="text-[10px] bg-zinc-900/80 border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-zinc-200 px-2 py-1.5 rounded transition-colors uppercase tracking-wider cursor-pointer"
                    title="Clear content"
                  >
                    লেখা মুছুন
                  </button>
                </div>
              </div>

              {/* Text Area */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-400 tracking-wider uppercase font-mono">
                  বাংলা স্ক্রিপ্ট লিখুন বা পেস্ট করুন (Input Script)
                </label>
                <div className="relative">
                  <textarea
                    id="tts-textarea"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="বাংলায় যেকোনো বিজ্ঞাপন, ডকুমেন্টারি বা বইয়ের স্ক্রিপ্ট এখানে লিখুন..."
                    className="w-full h-40 bg-zinc-950/80 border border-zinc-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl p-4 text-zinc-100 placeholder-zinc-700 focus:outline-none transition-all resize-none text-base md:text-lg leading-relaxed"
                  />
                  <div className="absolute bottom-3 right-3 text-[10px] font-mono text-zinc-600">
                    {text.length} characters
                  </div>
                </div>
              </div>

              {/* Advanced Parameters */}
              <div className="space-y-6 pt-2">
                {/* Voice Speaker Selector wrapper */}
                <VoiceSelector
                  selectedVoice={selectedVoice}
                  onSelectVoice={setSelectedVoice}
                  clonedVoice={clonedVoice}
                  onOpenCloner={() => setIsClonerOpen(true)}
                  customVoices={customVoices}
                  onOpenAIDesigner={() => setIsAIDesignerOpen(true)}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Tone / Mood Config */}
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-zinc-400 tracking-wider uppercase font-mono flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      ভয়েসের আবেগ ও বাচনভঙ্গি (Delivery Tone)
                    </label>
                    <select
                      id="emotion-dropdown"
                      value={selectedEmotion}
                      onChange={(e) => setSelectedEmotion(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800 focus:border-emerald-500 text-zinc-200 p-3 rounded-xl focus:outline-none cursor-pointer transition-colors text-sm"
                    >
                      {EMOTIONS.map((emotion) => (
                        <option key={emotion.value} value={emotion.value}>
                          {emotion.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Status or Extra Prompt Guidance */}
                  <div className="flex items-center gap-3 bg-zinc-900/30 border border-zinc-800/80 p-3 rounded-xl text-xs text-zinc-500">
                    <Info className="w-4 h-4 text-emerald-500/80 flex-shrink-0" />
                    <p className="leading-snug">
                      পেশাদার এবং সাবলীল বাংলা ভয়েস ওভার। আমাদের উন্নত AI উচ্চারণ নিখুঁত ও প্রাণবন্ত করতে সাহায্য করে।
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Trigger */}
              <div className="border-t border-zinc-900 pt-6 flex items-center justify-between gap-4">
                {error && (
                  <p className="text-red-400 text-xs font-medium leading-relaxed max-w-[65%]">
                    {error}
                  </p>
                )}
                {!error && (
                  <span className="text-[10px] font-mono text-zinc-600 uppercase">
                    API Protocol: models/gemini-3.1-flash-tts-preview
                  </span>
                )}

                <button
                  id="synthesize-btn"
                  disabled={isLoading || !text.trim()}
                  onClick={handleSynthesize}
                  className={`px-8 py-3.5 rounded-xl font-bold tracking-wider text-xs uppercase flex items-center gap-2 transition-all duration-300 cursor-pointer ${
                    isLoading || !text.trim()
                      ? "bg-zinc-800 text-zinc-600 border border-zinc-900 cursor-not-allowed"
                      : "bg-white text-black hover:bg-emerald-500 hover:text-slate-950 shadow-[0_4px_12px_rgba(255,255,255,0.1)]"
                  }`}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Synthesizing...</span>
                    </>
                  ) : (
                    <>
                      <span>ভয়েস তৈরি করুন</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Active Output Audio Player Studio */}
            <AudioPlayer audioBase64={audioBase64} text={text} voiceName={selectedVoice} />
          </div>

          {/* Right Column: History List */}
          <div className="lg:col-span-4">
            <HistoryList
              history={history}
              activeId={activeHistoryId}
              onSelectHistoryItem={handleSelectHistoryItem}
              onDeleteHistoryItem={handleDeleteHistoryItem}
            />
          </div>
        </div>
      </main>

      {/* Voice Cloner Lab Modal */}
      <VoiceCloner
        isOpen={isClonerOpen}
        onClose={() => setIsClonerOpen(false)}
        onSaveClone={handleSaveClone}
        existingClone={clonedVoice}
      />

      {/* AI Voice Designer Modal */}
      <AIVoiceDesigner
        isOpen={isAIDesignerOpen}
        onClose={() => setIsAIDesignerOpen(false)}
        onSaveVoice={handleSaveCustomVoice}
      />

      {/* Elegant Footer metrics visual indicators to match design theme */}
      <footer className="mt-auto flex flex-col md:flex-row justify-between items-center gap-6 z-10 border-t border-[#111] px-8 md:px-16 py-8 bg-[#050505]/90">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 md:gap-16 w-full md:w-auto">
          <div className="flex flex-col gap-1.5">
            <span className="text-[9px] text-[#444] uppercase tracking-widest font-mono">Storm Intensity</span>
            <div className="h-[2px] w-32 bg-[#1a1a1a]">
              <div className="h-full w-4/5 bg-white opacity-40"></div>
            </div>
            <span className="text-[9px] font-mono text-[#555]">LEVEL_HIGH_V8</span>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-[9px] text-[#444] uppercase tracking-widest font-mono">Human Resolve</span>
            <div className="h-[2px] w-32 bg-[#1a1a1a]">
              <div className="h-full w-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
            </div>
            <span className="text-[9px] font-mono text-[#555]">UNYIELDING</span>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-[9px] text-[#444] uppercase tracking-widest font-mono">Victory Probability</span>
            <div className="h-[2px] w-32 bg-[#1a1a1a]">
              <div className="h-full w-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.5)]"></div>
            </div>
            <span className="text-[9px] font-mono text-[#555]">100.00%</span>
          </div>
        </div>
        <div className="text-center md:text-right w-full md:w-auto flex justify-between md:flex-col items-center md:items-end gap-1">
          <span className="block text-[32px] md:text-[40px] font-extralight leading-none text-white opacity-10">01</span>
          <span className="text-[10px] text-zinc-500 font-mono tracking-widest uppercase bg-zinc-950 px-2 py-0.5 rounded border border-zinc-900/40">Developed by Urfat Hasan</span>
          <span className="text-[9px] text-[#333] uppercase tracking-widest font-mono">Fragment_A1</span>
        </div>
      </footer>
    </div>
  );
}
