import React from "react";
import { TTSHistoryItem } from "../types";
import { Play, Trash2, Download, History, MessageSquare, AudioLines } from "lucide-react";
import { pcmToAudioBuffer, bufferToWav } from "../utils/audioUtils";

interface HistoryListProps {
  history: TTSHistoryItem[];
  activeId: string | null;
  onSelectHistoryItem: (item: TTSHistoryItem) => void;
  onDeleteHistoryItem: (id: string) => void;
}

export default function HistoryList({
  history,
  activeId,
  onSelectHistoryItem,
  onDeleteHistoryItem,
}: HistoryListProps) {
  const handleDownload = (item: TTSHistoryItem) => {
    if (!item.audioBase64) {
      alert("এই অডিও ফাইলটি পূর্বের সেশনের। পুনরায় তৈরি (Re-synthesize) করতে এটিতে ক্লিক করে স্টুডিওতে লোড করুন এবং নতুন করে জেনারেট করুন।");
      return;
    }
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({
        sampleRate: 24000,
      });
      const buffer = pcmToAudioBuffer(audioCtx, item.audioBase64);
      const wavBlob = bufferToWav(buffer);
      const url = URL.createObjectURL(wavBlob);

      const a = document.createElement("a");
      a.href = url;
      a.download = `tts-history-${item.voice.toLowerCase()}-${item.id}.wav`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to export WAV for history item:", err);
    }
  };

  return (
    <div id="history-container" className="bg-slate-900/40 border border-zinc-800 rounded-2xl p-6 space-y-4">
      <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-amber-500" />
          <h3 className="font-semibold text-zinc-200">Session Studio History</h3>
        </div>
        <span className="text-xs bg-zinc-800/80 border border-zinc-700/60 px-2 py-0.5 rounded-full text-zinc-400 font-mono">
          {history.length} {history.length === 1 ? "item" : "items"}
        </span>
      </div>

      {history.length === 0 ? (
        <div className="text-center py-12 space-y-3">
          <div className="w-12 h-12 rounded-full bg-zinc-900 flex items-center justify-center mx-auto text-zinc-600">
            <MessageSquare className="w-5 h-5" />
          </div>
          <p className="text-zinc-500 text-sm">No speech history generated yet</p>
          <p className="text-[11px] text-zinc-600 max-w-xs mx-auto leading-normal">
            Your synthesized voice logs will appear here, allowing you to quickly replay, share, or download them.
          </p>
        </div>
      ) : (
        <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
          {history.map((item) => {
            const isActive = activeId === item.id;
            return (
              <div
                key={item.id}
                id={`history-item-${item.id}`}
                className={`group flex items-start gap-4 p-4 rounded-xl transition-all duration-300 ${
                  isActive
                    ? "bg-amber-500/10 border-l-4 border-amber-500 pl-3.5"
                    : "bg-zinc-950/40 border border-zinc-900 hover:border-zinc-800"
                }`}
              >
                {/* Visual Status Indicator / Quick Play */}
                <button
                  onClick={() => onSelectHistoryItem(item)}
                  className={`w-10 h-10 rounded-lg flex items-center justify-center cursor-pointer flex-shrink-0 transition-all ${
                    isActive
                      ? "bg-amber-500 text-slate-950 scale-[1.05]"
                      : "bg-zinc-800/60 text-zinc-400 group-hover:bg-zinc-800 group-hover:text-zinc-200"
                  }`}
                >
                  {isActive ? <AudioLines className="w-5 h-5 animate-pulse" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                </button>

                {/* Information */}
                <div className="flex-1 min-w-0 space-y-1">
                  <p className="text-sm font-medium text-zinc-200 leading-snug line-clamp-2">
                    {item.text}
                  </p>
                  <div className="flex flex-wrap gap-2 text-[10px] font-mono text-zinc-500">
                    <span className="bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-800">
                      Voice: <strong className="text-zinc-300">{item.voice}</strong>
                    </span>
                    <span className="bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-800">
                      Tone: <strong className="text-zinc-300">{item.emotion}</strong>
                    </span>
                    <span className="text-zinc-600 self-center">
                      {item.timestamp}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1.5 opacity-80 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => handleDownload(item)}
                    className="p-2 text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800/40 rounded-lg transition-colors cursor-pointer"
                    title="Download audio WAV"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onDeleteHistoryItem(item.id)}
                    className="p-2 text-zinc-500 hover:text-red-400 hover:bg-zinc-800/40 rounded-lg transition-colors cursor-pointer"
                    title="Delete session record"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
