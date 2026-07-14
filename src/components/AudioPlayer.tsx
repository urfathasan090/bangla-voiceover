import React, { useEffect, useRef, useState } from "react";
import { pcmToAudioBuffer, bufferToWav, bufferToMp3 } from "../utils/audioUtils";
import { Play, Pause, Square, Download, Sparkles, Volume2, Clock } from "lucide-react";

interface AudioPlayerProps {
  audioBase64: string | null;
  text: string;
  voiceName: string;
}

export default function AudioPlayer({ audioBase64, text, voiceName }: AudioPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1.0);
  const [volume, setVolume] = useState(0.8);
  const [wavUrl, setWavUrl] = useState<string | null>(null);
  const [mp3Url, setMp3Url] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const analyserNodeRef = useRef<AnalyserNode | null>(null);
  const audioBufferRef = useRef<AudioBuffer | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Playback tracking
  const startTimeRef = useRef<number>(0);
  const pausedTimeRef = useRef<number>(0);
  const playbackTimerRef = useRef<number | null>(null);
  const visualizerAnimRef = useRef<number | null>(null);

  // Initialize and decode base64 audio when it changes
  useEffect(() => {
    let currentWavUrl: string | null = null;
    let currentMp3Url: string | null = null;

    if (!audioBase64) {
      cleanup();
      audioBufferRef.current = null;
      setDuration(0);
      setCurrentTime(0);
      setIsPlaying(false);
      setWavUrl(null);
      setMp3Url(null);
      return;
    }

    // Reset player state
    cleanup();
    setCurrentTime(0);
    setIsPlaying(false);

    try {
      // Lazy init AudioContext
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({
          sampleRate: 24000, // Gemini 3.1 TTS outputs at 24000Hz
        });
      }

      const decodedBuffer = pcmToAudioBuffer(audioCtxRef.current, audioBase64);
      audioBufferRef.current = decodedBuffer;
      setDuration(decodedBuffer.duration);

      // Generate downloadable WAV Blob
      const wavBlob = bufferToWav(decodedBuffer);
      currentWavUrl = URL.createObjectURL(wavBlob);
      setWavUrl(currentWavUrl);

      // Generate downloadable MP3 Blob
      const mp3Blob = bufferToMp3(decodedBuffer);
      currentMp3Url = URL.createObjectURL(mp3Blob);
      setMp3Url(currentMp3Url);
    } catch (e) {
      console.error("Failed to decode PCM audio:", e);
    }

    return () => {
      cleanup();
      if (currentWavUrl) URL.revokeObjectURL(currentWavUrl);
      if (currentMp3Url) URL.revokeObjectURL(currentMp3Url);
    };
  }, [audioBase64]);

  // Clean up nodes
  const cleanup = () => {
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.stop();
      } catch (err) {}
      sourceNodeRef.current.disconnect();
      sourceNodeRef.current = null;
    }
    if (playbackTimerRef.current) {
      window.clearInterval(playbackTimerRef.current);
      playbackTimerRef.current = null;
    }
    if (visualizerAnimRef.current) {
      window.cancelAnimationFrame(visualizerAnimRef.current);
      visualizerAnimRef.current = null;
    }
  };

  // Synchronize gain node volume
  useEffect(() => {
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.value = volume;
    }
  }, [volume]);

  // Handle Play / Pause
  const handlePlayPause = async () => {
    if (!audioBufferRef.current || !audioCtxRef.current) return;

    // Resume context if suspended (browser security)
    if (audioCtxRef.current.state === "suspended") {
      await audioCtxRef.current.resume();
    }

    if (isPlaying) {
      // Pause
      cleanup();
      pausedTimeRef.current = currentTime;
      setIsPlaying(false);
    } else {
      // Play
      cleanup();

      const ctx = audioCtxRef.current;
      const buffer = audioBufferRef.current;

      // Recreate routing graph
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = speed;

      // Gain Node for Volume
      const gainNode = ctx.createGain();
      gainNode.gain.value = volume;
      gainNodeRef.current = gainNode;

      // Analyser for Visualizer
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyserNodeRef.current = analyser;

      // Connect: Source -> Gain -> Analyser -> Destination
      source.connect(gainNode);
      gainNode.connect(analyser);
      analyser.connect(ctx.destination);

      sourceNodeRef.current = source;

      // Calculate start offset
      let startOffset = pausedTimeRef.current;
      if (startOffset >= buffer.duration) {
        startOffset = 0;
      }

      source.start(0, startOffset);
      startTimeRef.current = ctx.currentTime - startOffset / speed;
      setIsPlaying(true);

      // Listen for buffer end
      source.onended = () => {
        // Only trigger ended if it naturally played to the end
        const currentElapsed = ctx.currentTime - startTimeRef.current;
        if (currentElapsed * speed >= buffer.duration - 0.1) {
          setIsPlaying(false);
          setCurrentTime(0);
          pausedTimeRef.current = 0;
          cleanup();
        }
      };

      // Poll current playing position
      playbackTimerRef.current = window.setInterval(() => {
        if (isPlaying || sourceNodeRef.current) {
          const elapsed = (ctx.currentTime - startTimeRef.current) * speed;
          if (elapsed <= buffer.duration) {
            setCurrentTime(elapsed);
          } else {
            setCurrentTime(buffer.duration);
          }
        }
      }, 50);

      // Start canvas visualizer loop
      drawVisualizer();
    }
  };

  // Stop playback completely
  const handleStop = () => {
    cleanup();
    setCurrentTime(0);
    pausedTimeRef.current = 0;
    setIsPlaying(false);
    drawStaticVisualizer();
  };

  // Speed Adjustment
  const handleSpeedChange = (newSpeed: number) => {
    setSpeed(newSpeed);
    if (isPlaying && sourceNodeRef.current) {
      // Dynamically update speed without resetting node
      sourceNodeRef.current.playbackRate.value = newSpeed;
      // Adjust start reference time to keep timer sync correct
      if (audioCtxRef.current) {
        const elapsed = currentTime;
        startTimeRef.current = audioCtxRef.current.currentTime - elapsed / newSpeed;
      }
    }
  };

  // Draw real-time canvas visualization
  const drawVisualizer = () => {
    const canvas = canvasRef.current;
    const analyser = analyserNodeRef.current;
    if (!canvas || !analyser) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const render = () => {
      if (!isPlaying) return;

      visualizerAnimRef.current = window.requestAnimationFrame(render);
      analyser.getByteFrequencyData(dataArray);

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw background pulse lines or beautiful smooth wave bars
      const barWidth = (canvas.width / bufferLength) * 1.5;
      let barHeight;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        barHeight = dataArray[i] / 2;

        // Custom Gradient: Gold to Amber/Orange
        const gradient = ctx.createLinearGradient(0, canvas.height, 0, 0);
        gradient.addColorStop(0, "rgba(245, 158, 11, 0.2)");
        gradient.addColorStop(0.5, "rgba(245, 158, 11, 0.6)");
        gradient.addColorStop(1, "#f59e0b");

        ctx.fillStyle = gradient;
        // Symmetric top and bottom rendering to make an elegant soundwave
        const y = canvas.height / 2 - barHeight / 2;
        ctx.fillRect(x, y, barWidth - 1, barHeight);

        x += barWidth;
      }
    };

    render();
  };

  // Draw static beautiful wave when idle/paused
  const drawStaticVisualizer = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "rgba(245, 158, 11, 0.3)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, canvas.height / 2);

    const step = 8;
    for (let i = 0; i < canvas.width; i += step) {
      // Simulate static wave curves
      const amplitude = 3 + Math.sin(i * 0.05) * 4;
      ctx.lineTo(i, canvas.height / 2 + (i % (step * 2) === 0 ? amplitude : -amplitude));
    }
    ctx.stroke();
  };

  // Update visualizer layout on start/stop
  useEffect(() => {
    if (!isPlaying) {
      drawStaticVisualizer();
    }
  }, [isPlaying, audioBase64]);

  // Formatter for seconds to standard MM:SS
  const formatTime = (timeInSeconds: number) => {
    const minutes = Math.floor(timeInSeconds / 60);
    const seconds = Math.floor(timeInSeconds % 60);
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  return (
    <div id="audio-player-container" className="bg-slate-900/50 border border-zinc-800 rounded-2xl p-6 space-y-6">
      {/* Header Info */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-400 animate-pulse" />
          <h3 className="font-semibold text-zinc-100 text-base">Speech Studio Player</h3>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono text-zinc-500">
          <Clock className="w-3 h-3 text-zinc-500" />
          <span>Speed: {speed.toFixed(2)}x</span>
        </div>
      </div>

      {/* Real-time Waveform Canvas */}
      <div className="relative bg-zinc-950/80 rounded-xl p-4 border border-zinc-800/80 flex items-center justify-center">
        {!audioBase64 ? (
          <div className="text-zinc-500 text-sm font-medium py-10 text-center space-y-2">
            <p>No audio loaded</p>
            <p className="text-xs text-zinc-600">Synthesize text above to generate interactive waveform</p>
          </div>
        ) : (
          <div className="w-full space-y-3">
            <canvas
              ref={canvasRef}
              width={600}
              height={80}
              className="w-full h-20 bg-transparent rounded-lg"
            />
            {/* Playback Progress */}
            <div className="space-y-1">
              <div className="relative h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className="absolute top-0 left-0 h-full bg-amber-500 transition-all duration-75"
                  style={{ width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-zinc-500 font-mono">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Control Buttons and Parameters */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        {/* Buttons */}
        <div className="md:col-span-4 flex items-center gap-3">
          <button
            id="play-pause-btn"
            disabled={!audioBase64}
            onClick={handlePlayPause}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-medium transition-all duration-200 cursor-pointer ${
              !audioBase64
                ? "bg-zinc-800 text-zinc-500 cursor-not-allowed"
                : isPlaying
                ? "bg-amber-500/10 text-amber-400 border border-amber-500/30 hover:bg-amber-500/20"
                : "bg-amber-500 text-slate-950 hover:bg-amber-400 hover:scale-[1.02] shadow-[0_4px_14px_rgba(245,158,11,0.25)]"
            }`}
          >
            {isPlaying ? (
              <>
                <Pause className="w-4 h-4 fill-current" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>Play Speech</span>
              </>
            )}
          </button>

          <button
            id="stop-playback-btn"
            disabled={!audioBase64}
            onClick={handleStop}
            className={`p-3 rounded-xl border transition-all duration-200 cursor-pointer ${
              !audioBase64
                ? "border-zinc-800 text-zinc-600 cursor-not-allowed"
                : "border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-zinc-100"
            }`}
          >
            <Square className="w-4 h-4 fill-current" />
          </button>
        </div>

        {/* Speed Modifier */}
        <div className="md:col-span-4 flex items-center gap-2 bg-zinc-900/60 p-2 rounded-xl border border-zinc-800">
          <span className="text-[11px] text-zinc-500 font-semibold px-2 uppercase font-mono">Speed</span>
          <div className="flex-1 flex justify-around gap-1">
            {[0.75, 1.0, 1.25, 1.5].map((s) => (
              <button
                key={s}
                onClick={() => handleSpeedChange(s)}
                className={`flex-1 text-xs py-1.5 rounded-lg transition-all font-mono cursor-pointer ${
                  speed === s
                    ? "bg-amber-500 text-slate-950 font-bold"
                    : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40"
                }`}
              >
                {s.toFixed(2)}x
              </button>
            ))}
          </div>
        </div>

        {/* Volume & Download Section */}
        <div className="md:col-span-4 flex items-center gap-3">
          {/* Volume Slider */}
          <div className="flex-1 flex items-center gap-2 bg-zinc-900/40 border border-zinc-800/80 px-3 py-2 rounded-xl">
            <Volume2 className="w-4 h-4 text-zinc-500" />
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer h-1 rounded-full bg-zinc-800"
            />
          </div>

          {/* Export WAV */}
          {wavUrl ? (
            <a
              id="download-wav-btn"
              href={wavUrl}
              download={`tts-${voiceName.toLowerCase()}-${Date.now()}.wav`}
              className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 px-3 py-2.5 rounded-xl transition-all duration-200 hover:text-white flex items-center gap-1.5 cursor-pointer text-xs font-mono"
              title="Download high fidelity WAV file"
            >
              <Download className="w-3.5 h-3.5" />
              <span>WAV</span>
            </a>
          ) : (
            <button
              disabled
              className="bg-zinc-900 text-zinc-700 border border-zinc-800 px-3 py-2.5 rounded-xl cursor-not-allowed flex items-center gap-1.5 text-xs font-mono"
            >
              <Download className="w-3.5 h-3.5" />
              <span>WAV</span>
            </button>
          )}

          {/* Export MP3 */}
          {mp3Url ? (
            <a
              id="download-mp3-btn"
              href={mp3Url}
              download={`tts-${voiceName.toLowerCase()}-${Date.now()}.mp3`}
              className="bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 hover:text-emerald-300 px-3 py-2.5 rounded-xl transition-all duration-200 flex items-center gap-1.5 cursor-pointer text-xs font-mono"
              title="Download standard MP3 file"
            >
              <Download className="w-3.5 h-3.5" />
              <span>MP3</span>
            </a>
          ) : (
            <button
              disabled
              className="bg-zinc-900 text-zinc-700 border border-zinc-800 px-3 py-2.5 rounded-xl cursor-not-allowed flex items-center gap-1.5 text-xs font-mono"
            >
              <Download className="w-3.5 h-3.5" />
              <span>MP3</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
