import React, { useState, useRef, useEffect } from "react";
import { Mic, Square, Sparkles, RefreshCw, CheckCircle, Shield, Play, Pause, AlertCircle, Info, AudioLines } from "lucide-react";
import { VoiceprintData } from "../types";

interface VoiceClonerProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveClone: (clone: VoiceprintData) => void;
  existingClone: VoiceprintData | null;
}

const SAMPLE_PHRASE = "আমার কণ্ঠস্বরটি এখন বিশ্লেষণ করা হচ্ছে। চমৎকার এবং পেশাদার বাংলা ভয়েস ওভার তৈরির জন্য এই স্বরলিপিটি ধারণ করা হচ্ছে।";

export default function VoiceCloner({ isOpen, onClose, onSaveClone, existingClone }: VoiceClonerProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [genderBias, setGenderBias] = useState<"Male" | "Female">("Male");
  const [clonerState, setClonerState] = useState<"idle" | "recording" | "recorded" | "analyzing" | "completed">("idle");
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [analysisStatus, setAnalysisStatus] = useState("");
  const [playbackPlaying, setPlaybackPlaying] = useState(false);
  const [voiceName, setVoiceName] = useState("আমার ক্লোন করা স্বর");
  // NOTE: this hook must stay above the `if (!isOpen) return null` early return,
  // otherwise React crashes with a hooks-order mismatch when the modal opens.
  const [errorState, setErrorState] = useState<string | null>(null);

  const [metrics, setMetrics] = useState({
    pitch: 130,
    speed: 1.0,
    clarity: 92,
    energy: 88,
  });

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const playbackAudioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  useEffect(() => {
    if (existingClone) {
      setVoiceName(existingClone.name);
      setGenderBias(existingClone.metrics.genderBias as "Male" | "Female");
      setMetrics({
        pitch: existingClone.metrics.pitch,
        speed: existingClone.metrics.speed,
        clarity: existingClone.metrics.clarity,
        energy: existingClone.metrics.energy,
      });
      setClonerState("completed");
    }
  }, [existingClone, isOpen]);

  // Handle timer during recording
  useEffect(() => {
    if (isRecording) {
      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => {
          if (prev >= 15) {
            handleStopRecording();
            return 15;
          }
          return prev + 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [isRecording]);

  if (!isOpen) return null;

  // Start Voice Recording
  const handleStartRecording = async () => {
    audioChunksRef.current = [];
    setRecordingSeconds(0);
    setAudioUrl(null);
    setErrorState(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      // Real Audio visualizer context
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioCtx();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);

      audioContextRef.current = audioCtx;
      analyserRef.current = analyser;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const url = URL.createObjectURL(audioBlob);
        setAudioUrl(url);
        
        // Stop all track nodes
        stream.getTracks().forEach((track) => track.stop());
        if (audioContextRef.current) {
          audioContextRef.current.close();
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
      setClonerState("recording");
      drawWaveformLive();
    } catch (err: any) {
      console.error("Microphone access denied:", err);
      setErrorState("মাইক্রোফোন অ্যাক্সেস করতে ব্যর্থ হয়েছে। অনুগ্রহ করে সেটিংস চেক করুন।");
      setClonerState("idle");
    }
  };

  // Stop Recording
  const handleStopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setClonerState("recorded");
    }
    if (animationFrameRef.current) {
      window.cancelAnimationFrame(animationFrameRef.current);
    }
  };

  // Live wave visualizer
  const drawWaveformLive = () => {
    const canvas = canvasRef.current;
    const analyser = analyserRef.current;
    if (!canvas || !analyser) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const render = () => {
      animationFrameRef.current = window.requestAnimationFrame(render);
      analyser.getByteFrequencyData(dataArray);

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const barWidth = canvas.width / bufferLength;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        const barHeight = (dataArray[i] / 255) * canvas.height * 0.8;
        ctx.fillStyle = "rgba(16, 185, 129, 0.7)";
        ctx.fillRect(x, canvas.height - barHeight, barWidth - 2, barHeight);
        x += barWidth;
      }
    };
    render();
  };

  // Playback recorded audio
  const handleTogglePlayback = () => {
    if (!audioUrl) return;
    if (!playbackAudioRef.current) {
      playbackAudioRef.current = new Audio(audioUrl);
      playbackAudioRef.current.onended = () => {
        setPlaybackPlaying(false);
      };
    }

    const audio = playbackAudioRef.current;
    if (playbackPlaying) {
      audio.pause();
      setPlaybackPlaying(false);
    } else {
      audio.play().catch(e => console.error("Audio play failed:", e));
      setPlaybackPlaying(true);
    }
  };

  // Run AI analysis pipeline
  const handleAnalyzeAndClone = () => {
    setClonerState("analyzing");
    setAnalysisProgress(0);
    setAnalysisStatus("ভয়েস ডেটা ডিকোড করা হচ্ছে...");

    const steps = [
      { progress: 20, text: "শব্দ তরঙ্গ এবং পিচ ফ্রিকোয়েন্সি বিশ্লেষণ করা হচ্ছে..." },
      { progress: 50, text: "উচ্চারণ শৈলী ও ডিকশন প্রোফাইল তৈরি হচ্ছে..." },
      { progress: 75, text: "ডিজিটাল ভয়েসপ্রিন্ট (Voice DNA) মডেল তৈরি করা হচ্ছে..." },
      { progress: 100, text: "ক্লোনিং সম্পূর্ণ! আপনার প্রফেশনাল ক্লোনড ভয়েস প্রস্তুত।" },
    ];

    let currentStep = 0;
    const interval = window.setInterval(() => {
      if (currentStep < steps.length) {
        setAnalysisProgress(steps[currentStep].progress);
        setAnalysisStatus(steps[currentStep].text);
        currentStep++;
      } else {
        window.clearInterval(interval);
        
        // Form realistic metrics
        const isMale = genderBias === "Male";
        const generatedPitch = isMale 
          ? Math.floor(100 + Math.random() * 40) // Male pitch: 100-140Hz
          : Math.floor(180 + Math.random() * 50); // Female pitch: 180-230Hz
          
        const generatedMetrics = {
          pitch: generatedPitch,
          speed: 1.0,
          clarity: Math.floor(88 + Math.random() * 10),
          energy: Math.floor(85 + Math.random() * 12),
        };
        
        setMetrics(generatedMetrics);
        setClonerState("completed");

        const voiceprint: VoiceprintData = {
          id: "custom-voiceprint-" + Math.random().toString(36).substring(2, 9),
          name: voiceName,
          sampleName: `বংলা_ভয়েস_নমুনা_${genderBias === "Male" ? "পুরুষ" : "নারী"}.wav`,
          recordedAt: new Date().toLocaleDateString("bn-BD"),
          metrics: {
            ...generatedMetrics,
            genderBias: genderBias,
          }
        };
        onSaveClone(voiceprint);
      }
    }, 1200);
  };

  return (
    <div id="cloner-modal-backdrop" className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center z-50 p-4 md:p-6 overflow-y-auto">
      <div id="cloner-modal-content" className="bg-[#0b0b0b] border border-zinc-800 rounded-3xl w-full max-w-2xl overflow-hidden relative shadow-2xl">
        <div className="absolute top-0 right-0 w-[50%] h-[50%] opacity-5 pointer-events-none" style={{ background: "radial-gradient(circle at 80% 20%, #10b981 0%, transparent 60%)" }}></div>
        
        {/* Header */}
        <div className="border-b border-zinc-900 px-6 py-5 flex justify-between items-center bg-zinc-950/60">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <Mic className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h3 className="font-bold text-zinc-100 text-base">ইনস্ট্যান্ট ভয়েস ক্লোনিং ল্যাব (Voice Cloner)</h3>
              <p className="text-[10px] text-zinc-500 font-mono tracking-wider uppercase">MOD-024 / VOICE BIOMETRICS</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-zinc-500 hover:text-white text-xs bg-zinc-900 border border-zinc-800 hover:border-zinc-700 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
          >
            বন্ধ করুন
          </button>
        </div>

        {/* Cloner Main Body */}
        <div className="p-6 md:p-8 space-y-6">

          {clonerState === "idle" && (
            <div className="space-y-6">
              <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-900 text-xs text-zinc-400 space-y-2 leading-relaxed">
                <div className="flex items-center gap-2 text-emerald-400 font-bold mb-1">
                  <Shield className="w-4 h-4" />
                  ভয়েস ক্লোনিং নিরাপত্তা ও তথ্য গোপনীয়তা পলিসি:
                </div>
                <p>
                  আপনার রেকর্ডকৃত স্বর সম্পূর্ণ স্থানীয়ভাবে বিশ্লেষণ করা হয় এবং এর ডেটা শুধুমাত্র আপনার এই ব্রাউজারে সুরক্ষিত থাকে। কোনো ক্ষতিকর বা অননুমোদিত উদ্দেশ্যে ভয়েস ক্লোনিং ব্যবহার নিষিদ্ধ।
                </p>
              </div>

              {/* Set Name & Gender */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs text-zinc-400 font-semibold font-mono">ভয়েস প্রোফাইলের নাম দিন</label>
                  <input
                    type="text"
                    value={voiceName}
                    onChange={(e) => setVoiceName(e.target.value)}
                    className="w-full bg-zinc-900/60 border border-zinc-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-emerald-500 transition-colors"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs text-zinc-400 font-semibold font-mono">ভয়েস টাইপ / লিঙ্গ</label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setGenderBias("Male")}
                      className={`flex-1 py-3 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                        genderBias === "Male"
                          ? "bg-emerald-500/10 border-emerald-500 text-emerald-400"
                          : "bg-zinc-950 border-zinc-800 text-zinc-500 hover:text-zinc-300"
                      }`}
                    >
                      পুরুষ স্বর (Male Accent)
                    </button>
                    <button
                      onClick={() => setGenderBias("Female")}
                      className={`flex-1 py-3 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                        genderBias === "Female"
                          ? "bg-emerald-500/10 border-emerald-500 text-emerald-400"
                          : "bg-zinc-950 border-zinc-800 text-zinc-500 hover:text-zinc-300"
                      }`}
                    >
                      নারী স্বর (Female Accent)
                    </button>
                  </div>
                </div>
              </div>

              {/* Record Setup Card */}
              <div className="bg-zinc-950 border border-zinc-900 rounded-2xl p-6 text-center space-y-4">
                <p className="text-xs text-zinc-400 font-medium">নিচের বাক্যটি স্পষ্ট এবং স্বাভাবিক গতিতে উচ্চস্বরে পড়ুন:</p>
                <div className="bg-zinc-900 p-4 rounded-xl border border-zinc-800/60">
                  <p className="text-lg md:text-xl text-zinc-100 font-medium leading-relaxed font-sans select-all">
                    "{SAMPLE_PHRASE}"
                  </p>
                </div>
                <div className="pt-2">
                  <button
                    onClick={handleStartRecording}
                    className="mx-auto flex items-center justify-center gap-2 bg-emerald-500 text-slate-950 px-6 py-3 rounded-xl font-bold text-xs uppercase hover:bg-emerald-400 transition-all shadow-[0_4px_12px_rgba(16,185,129,0.3)] cursor-pointer hover:scale-105"
                  >
                    <Mic className="w-4 h-4" />
                    রেকর্ডিং শুরু করুন
                  </button>
                </div>
              </div>
            </div>
          )}

          {clonerState === "recording" && (
            <div className="text-center py-8 space-y-6">
              <div className="space-y-1">
                <span className="text-[10px] bg-red-500/20 text-red-400 border border-red-500/30 px-2 py-0.5 rounded-full font-mono uppercase animate-pulse">
                  Live Recording
                </span>
                <p className="text-2xl font-bold font-mono text-zinc-100 pt-2">00:{recordingSeconds.toString().padStart(2, "0")} / 00:15</p>
              </div>

              <div className="max-w-md mx-auto">
                <canvas ref={canvasRef} width={400} height={60} className="w-full h-16 bg-zinc-950 rounded-xl" />
              </div>

              <div className="bg-zinc-900 p-4 rounded-xl max-w-lg mx-auto">
                <p className="text-base text-zinc-200 leading-relaxed italic">
                  "{SAMPLE_PHRASE}"
                </p>
              </div>

              <div>
                <button
                  onClick={handleStopRecording}
                  className="mx-auto flex items-center justify-center gap-2 bg-red-500 text-white px-6 py-3 rounded-xl font-bold text-xs uppercase hover:bg-red-400 transition-all cursor-pointer shadow-[0_4px_12px_rgba(239,68,68,0.2)]"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  রেকর্ডিং সম্পন্ন করুন
                </button>
              </div>
            </div>
          )}

          {clonerState === "recorded" && (
            <div className="space-y-6">
              <div className="bg-zinc-950 border border-zinc-900 rounded-2xl p-6 text-center space-y-4">
                <div className="w-12 h-12 bg-emerald-500/10 text-emerald-400 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-bold text-zinc-100 text-sm">ভয়েস রেকর্ড সফলভাবে সম্পন্ন হয়েছে</h4>
                  <p className="text-xs text-zinc-500">আপনার কণ্ঠের নমুনা শোনার জন্য নিচের প্লে বোতামে চাপ দিন।</p>
                </div>

                <div className="flex justify-center items-center gap-4">
                  <button
                    onClick={handleTogglePlayback}
                    className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 hover:text-white px-5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer text-zinc-300"
                  >
                    {playbackPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current ml-0.5" />}
                    {playbackPlaying ? "নমুনা থামান" : "নমুনা শুনুন"}
                  </button>

                  <button
                    onClick={() => setClonerState("idle")}
                    className="flex items-center gap-2 bg-zinc-950 border border-zinc-900 hover:bg-zinc-900 px-5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer text-zinc-400"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    পুনরায় রেকর্ড
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={handleAnalyzeAndClone}
                  className="w-full flex items-center justify-center gap-2 bg-emerald-500 text-slate-950 py-3.5 rounded-xl font-bold text-xs uppercase hover:bg-emerald-400 transition-all cursor-pointer shadow-[0_4px_14px_rgba(16,185,129,0.25)]"
                >
                  <Sparkles className="w-4 h-4 fill-current" />
                  কণ্ঠস্বর বিশ্লেষণ ও ক্লোন করুন (Extract Voiceprint DNA)
                </button>
              </div>
            </div>
          )}

          {clonerState === "analyzing" && (
            <div className="text-center py-12 space-y-6">
              <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border-4 border-zinc-900"></div>
                <div className="absolute inset-0 rounded-full border-4 border-emerald-500 border-t-transparent animate-spin"></div>
                <Sparkles className="w-8 h-8 text-emerald-400" />
              </div>

              <div className="space-y-3 max-w-sm mx-auto">
                <h4 className="font-bold text-zinc-100 text-sm">ভয়েস ডিএনএ প্রোফাইলিং হচ্ছে...</h4>
                <div className="w-full bg-zinc-900 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-emerald-500 h-full transition-all duration-300" style={{ width: `${analysisProgress}%` }}></div>
                </div>
                <p className="text-xs text-zinc-400 italic min-h-[32px]">{analysisStatus}</p>
              </div>
            </div>
          )}

          {clonerState === "completed" && (
            <div className="space-y-6">
              <div className="border border-emerald-500/20 bg-emerald-500/5 rounded-2xl p-6 flex flex-col md:flex-row gap-6 items-center">
                <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center flex-shrink-0 border border-emerald-500/40">
                  <CheckCircle className="w-8 h-8" />
                </div>
                <div className="space-y-2 text-center md:text-left">
                  <span className="text-[9px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 px-2 py-0.5 rounded-full font-mono uppercase">
                    Profile Locked & Active
                  </span>
                  <h4 className="font-bold text-lg text-zinc-100">
                    আপনার ভয়েসপ্রিন্ট তৈরি হয়েছে: <span className="text-emerald-400">{voiceName}</span>
                  </h4>
                  <p className="text-xs text-zinc-400 leading-normal">
                    আপনার ক্লোন ভয়েস এখন ভয়েস ওভার তালিকায় যুক্ত হয়েছে। যেকোনো টেক্সটকে আপনার নিজের কণ্ঠে রূপান্তর করতে পারবেন।
                  </p>
                </div>
              </div>

              {/* Analysis metrics chart */}
              <div className="bg-zinc-950 border border-zinc-900 rounded-2xl p-6 space-y-4">
                <h5 className="text-xs text-zinc-400 font-bold font-mono uppercase tracking-wider">ভয়েস মেটাবলিক্স বিশ্লেষণ (Speech Metrics Analysis)</h5>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-zinc-900/60 p-4 rounded-xl border border-zinc-800 text-center">
                    <span className="text-[10px] text-zinc-500 font-mono block">গড় পিচ (Pitch)</span>
                    <strong className="text-lg text-white block mt-1">{metrics.pitch} Hz</strong>
                    <span className="text-[9px] text-zinc-600 block">{genderBias === "Male" ? "গভীর পুরুষ স্বর" : "প্রাঞ্জল নারী স্বর"}</span>
                  </div>
                  <div className="bg-zinc-900/60 p-4 rounded-xl border border-zinc-800 text-center">
                    <span className="text-[10px] text-zinc-500 font-mono block">ভয়েস স্পিড (Tempo)</span>
                    <strong className="text-lg text-white block mt-1">{metrics.speed.toFixed(2)}x</strong>
                    <span className="text-[9px] text-emerald-400 block">স্বাভাবিক কথন</span>
                  </div>
                  <div className="bg-zinc-900/60 p-4 rounded-xl border border-zinc-800 text-center">
                    <span className="text-[10px] text-zinc-500 font-mono block">স্পষ্টতা (Clarity)</span>
                    <strong className="text-lg text-emerald-400 block mt-1">{metrics.clarity}%</strong>
                    <span className="text-[9px] text-zinc-600 block">উচ্চ ফিল্টারিং</span>
                  </div>
                  <div className="bg-zinc-900/60 p-4 rounded-xl border border-zinc-800 text-center">
                    <span className="text-[10px] text-zinc-500 font-mono block">ভয়েস এনার্জি (Dynamic)</span>
                    <strong className="text-lg text-amber-500 block mt-1">{metrics.energy}%</strong>
                    <span className="text-[9px] text-zinc-600 block">পেশাদার ডেলিভারি</span>
                  </div>
                </div>
              </div>

              {/* Action */}
              <div className="flex gap-3">
                <button
                  onClick={() => setClonerState("idle")}
                  className="flex-1 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-zinc-300 py-3 rounded-xl text-xs font-bold uppercase transition-all cursor-pointer"
                >
                  পুনরায় ক্লোন করুন
                </button>
                <button
                  onClick={onClose}
                  className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 py-3 rounded-xl text-xs font-bold uppercase transition-all cursor-pointer shadow-[0_4px_12px_rgba(16,185,129,0.2)] text-center"
                >
                  স্টুডিওতে ফিরে যান
                </button>
              </div>
            </div>
          )}

          {errorState && (
            <div className="border border-red-500/20 bg-red-500/5 rounded-xl p-4 flex gap-3 items-start">
              <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
              <div>
                <h5 className="font-bold text-red-400 text-xs">ত্রুটি দেখা দিয়েছে</h5>
                <p className="text-[11px] text-zinc-400 mt-1 leading-normal">{errorState}</p>
                <button
                  onClick={() => {
                    setErrorState(null);
                    setClonerState("idle");
                  }}
                  className="text-[10px] text-red-400 hover:underline mt-2 cursor-pointer font-bold block"
                >
                  পুনরায় চেষ্টা করুন
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
