import React from "react";
import { AVAILABLE_VOICES, VoiceConfig, VoiceprintData, CustomAIDesignedVoice } from "../types";
import { User, Volume2, Sparkles, Check, Mic, HelpCircle } from "lucide-react";

interface VoiceSelectorProps {
  selectedVoice: string;
  onSelectVoice: (voiceName: string) => void;
  clonedVoice: VoiceprintData | null;
  onOpenCloner: () => void;
  customVoices: CustomAIDesignedVoice[];
  onOpenAIDesigner: () => void;
}

export default function VoiceSelector({
  selectedVoice,
  onSelectVoice,
  clonedVoice,
  onOpenCloner,
  customVoices,
  onOpenAIDesigner,
}: VoiceSelectorProps) {
  const totalOptions = 5 + (clonedVoice ? 1 : 0) + customVoices.length + 1; // 5 prebuilt + clone + custom list + designer trigger

  return (
    <div id="voice-selector-container" className="space-y-4">
      <div className="flex items-center justify-between">
        <label className="text-sm font-semibold text-zinc-300 flex items-center gap-2">
          <Volume2 className="w-4 h-4 text-amber-400" />
          বাংলানির্ভর ভয়েস ওভার নির্বাচন করুন (Voiceover Speaker Model)
        </label>
        <span className="text-xs text-zinc-500 font-mono">
          {totalOptions - 1}টি কণ্ঠ অপশন উপলব্ধ
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {AVAILABLE_VOICES.map((voice: VoiceConfig) => {
          const isSelected = voice.name === selectedVoice;
          return (
            <button
              key={voice.name}
              id={`voice-btn-${voice.name.toLowerCase()}`}
              onClick={() => onSelectVoice(voice.name)}
              className={`relative group text-left p-4 rounded-xl transition-all duration-300 overflow-hidden cursor-pointer ${
                isSelected
                  ? "bg-amber-500/10 border-2 border-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.15)]"
                  : "bg-zinc-950 border border-zinc-800/80 hover:border-zinc-700 hover:bg-zinc-900/40"
              }`}
            >
              {/* Selector Checkmark */}
              {isSelected && (
                <div className="absolute top-2 right-2 bg-amber-500 text-slate-950 p-0.5 rounded-full z-10">
                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                </div>
              )}

              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                      isSelected ? "bg-amber-500/20 text-amber-400" : "bg-zinc-900 text-zinc-400 group-hover:text-zinc-200"
                    }`}
                  >
                    <User className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-zinc-100 text-xs leading-tight truncate">
                      {voice.displayName.split(":")[1]?.trim() || voice.name}
                    </h4>
                    <span className="text-[9px] text-zinc-500 font-mono tracking-wider uppercase">
                      {voice.gender === "Female" ? "নারী কণ্ঠ" : "পুরুষ কণ্ঠ"}
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <p className="text-[10px] text-zinc-400 leading-normal line-clamp-3 h-10">
                    {voice.description}
                  </p>
                  <div className="pt-1.5 border-t border-zinc-900">
                    <div className="text-[9px] text-zinc-500 font-mono font-medium truncate">
                      ব্যবহার: {voice.useCase}
                    </div>
                  </div>
                </div>
              </div>
            </button>
          );
        })}

        {/* Custom AI Designed Voices */}
        {customVoices.map((voice) => {
          const isSelected = voice.id === selectedVoice;
          return (
            <button
              key={voice.id}
              id={`voice-btn-${voice.id}`}
              onClick={() => onSelectVoice(voice.id)}
              className={`relative group text-left p-4 rounded-xl transition-all duration-300 overflow-hidden cursor-pointer ${
                isSelected
                  ? "bg-amber-500/10 border-2 border-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.15)]"
                  : "bg-zinc-950 border border-amber-950/40 hover:border-amber-500/40 hover:bg-zinc-900/40"
              }`}
            >
              {/* Selector Checkmark */}
              {isSelected && (
                <div className="absolute top-2 right-2 bg-amber-500 text-slate-950 p-0.5 rounded-full z-10">
                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                </div>
              )}

              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                      isSelected ? "bg-amber-500/20 text-amber-400" : "bg-amber-950/40 text-amber-500"
                    }`}
                  >
                    <Sparkles className="w-4 h-4 fill-current" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-zinc-100 text-xs leading-tight truncate">
                      {voice.name}
                    </h4>
                    <span className="text-[9px] text-zinc-500 font-mono tracking-wider uppercase">
                      {voice.gender === "Female" ? "নারী এআই" : "পুরুষ এআই"}
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <p className="text-[10px] text-zinc-400 leading-normal line-clamp-3 h-10">
                    {voice.description}
                  </p>
                  <div className="pt-1.5 border-t border-zinc-900 flex justify-between items-center text-[9px]">
                    <span className="text-zinc-500 font-mono">বেস: {voice.baseVoice}</span>
                    <span className="text-amber-500 font-mono">{voice.metrics.pitch}Hz</span>
                  </div>
                </div>
              </div>
            </button>
          );
        })}

        {/* Custom Cloned Voice Card */}
        {clonedVoice ? (
          <button
            id="voice-btn-cloned"
            onClick={() => onSelectVoice("ClonedVoice")}
            className={`relative group text-left p-4 rounded-xl transition-all duration-300 overflow-hidden cursor-pointer ${
              selectedVoice === "ClonedVoice"
                ? "bg-emerald-500/10 border-2 border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.15)]"
                : "bg-zinc-950 border border-emerald-950/40 hover:border-emerald-800/80 hover:bg-emerald-950/10"
            }`}
          >
            {/* Selector Checkmark */}
            {selectedVoice === "ClonedVoice" && (
              <div className="absolute top-2 right-2 bg-emerald-500 text-slate-950 p-0.5 rounded-full z-10">
                <Check className="w-2.5 h-2.5 stroke-[3]" />
              </div>
            )}

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                    selectedVoice === "ClonedVoice"
                      ? "bg-emerald-500/20 text-emerald-400"
                      : "bg-emerald-950/30 text-emerald-400"
                  }`}
                >
                  <Mic className="w-4 h-4 animate-pulse" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold text-emerald-300 text-xs leading-tight truncate">
                    {clonedVoice.name}
                  </h4>
                  <span className="text-[9px] text-zinc-500 font-mono tracking-wider uppercase">
                    আমার ক্লোন স্বর
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-[10px] text-zinc-400 leading-normal line-clamp-3 h-10">
                  আপনার নিজের রেকর্ডকৃত ভয়েস ক্লোন প্রোফাইল। চমৎকার ও সাবলীল বাচনভঙ্গি।
                </p>
                <div className="pt-1.5 border-t border-zinc-900 flex justify-between items-center">
                  <span className="text-[9px] text-emerald-400 font-mono">
                    সক্রিয় কণ্ঠ
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenCloner();
                    }}
                    className="text-[9px] text-zinc-500 hover:text-white underline cursor-pointer"
                  >
                    রিস্যাম্পল
                  </button>
                </div>
              </div>
            </div>
          </button>
        ) : (
          <button
            id="voice-btn-clone-placeholder"
            onClick={onOpenCloner}
            className="relative group text-center p-4 rounded-xl transition-all duration-300 overflow-hidden border border-dashed border-zinc-800 hover:border-emerald-500/50 hover:bg-emerald-500/5 bg-zinc-950 flex flex-col justify-center items-center gap-3 cursor-pointer h-full min-h-[148px]"
          >
            <div className="w-10 h-10 rounded-full bg-zinc-900 text-zinc-500 group-hover:bg-emerald-500/20 group-hover:text-emerald-400 flex items-center justify-center transition-all duration-300">
              <Mic className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h4 className="font-bold text-zinc-300 text-xs leading-tight group-hover:text-emerald-300 transition-colors">
                ভয়েস ক্লোন করুন
              </h4>
              <p className="text-[9px] text-zinc-500 leading-normal max-w-[120px] mx-auto">
                ১০ সেকেন্ডের রেকর্ড দিয়ে নিজের কণ্ঠ ক্লোন করুন
              </p>
            </div>
          </button>
        )}

        {/* Custom AI Voice Designer Button Card */}
        <button
          id="voice-btn-ai-designer-trigger"
          onClick={onOpenAIDesigner}
          className="relative group text-center p-4 rounded-xl transition-all duration-300 overflow-hidden border border-dashed border-amber-500/30 hover:border-amber-500 hover:bg-amber-500/5 bg-zinc-950 flex flex-col justify-center items-center gap-3 cursor-pointer h-full min-h-[148px]"
        >
          <div className="w-10 h-10 rounded-full bg-zinc-900 text-amber-500 group-hover:bg-amber-500/20 group-hover:text-amber-400 flex items-center justify-center transition-all duration-300">
            <Sparkles className="w-5 h-5 fill-current" />
          </div>
          <div className="space-y-1">
            <h4 className="font-bold text-zinc-300 text-xs leading-tight group-hover:text-amber-300 transition-colors">
              ভয়েস ক্যারেক্টার বানান
            </h4>
            <p className="text-[9px] text-zinc-500 leading-normal max-w-[120px] mx-auto">
              এআই দিয়ে নিজের ইচ্ছেমতো কণ্ঠ বানিয়ে নিন
            </p>
          </div>
        </button>
      </div>
    </div>
  );
}

