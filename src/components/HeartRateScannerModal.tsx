import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useHealth } from '../context/HealthContext';

interface HeartRateScannerModalProps {
  open: boolean;
  onClose: () => void;
}

interface SamplePoint {
  t: number;
  v: number;
}

type ScanStage = 'ready' | 'measuring' | 'completed' | 'error';

const MEASURE_DURATION_MS = 12000;

export function HeartRateScannerModal({ open, onClose }: HeartRateScannerModalProps) {
  const { recordCameraHeartRate } = useHealth();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const samplesRef = useRef<SamplePoint[]>([]);
  const scanStartRef = useRef<number>(0);

  const [stage, setStage] = useState<ScanStage>('ready');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fingerDetected, setFingerDetected] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [waveform, setWaveform] = useState<number[]>([]);
  const [result, setResult] = useState<{ bpm: number; hrvMs: number | null } | null>(null);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => {
    if (!open) {
      stopCamera();
      setStage('ready');
      setErrorMsg(null);
      setFingerDetected(false);
      setProgressPct(0);
      setWaveform([]);
      setResult(null);
    }
    return () => stopCamera();
  }, [open, stopCamera]);

  const computeBpmAndHrv = (samples: SamplePoint[]): { bpm: number; hrvMs: number | null } | null => {
    if (samples.length < 90) return null;

    // Moving average detrend (~0.45s window)
    const windowSize = 14;
    const detrended: { t: number; v: number }[] = [];
    for (let i = windowSize; i < samples.length - windowSize; i++) {
      let sum = 0;
      for (let j = i - windowSize; j <= i + windowSize; j++) {
        sum += samples[j].v;
      }
      const avg = sum / (windowSize * 2 + 1);
      detrended.push({ t: samples[i].t, v: samples[i].v - avg });
    }

    if (detrended.length < 40) return null;

    // Dynamic threshold based on signal RMS
    const rms = Math.sqrt(
      detrended.reduce((acc, p) => acc + p.v * p.v, 0) / detrended.length
    );
    if (rms < 0.08) return null;

    const minPeakDistanceMs = 330; // max 180 BPM
    const peaks: number[] = [];

    for (let i = 2; i < detrended.length - 2; i++) {
      const curr = detrended[i];
      if (
        curr.v > rms * 0.45 &&
        curr.v >= detrended[i - 1].v &&
        curr.v >= detrended[i - 2].v &&
        curr.v > detrended[i + 1].v &&
        curr.v > detrended[i + 2].v
      ) {
        if (peaks.length === 0 || curr.t - peaks[peaks.length - 1] > minPeakDistanceMs) {
          peaks.push(curr.t);
        }
      }
    }

    if (peaks.length < 4) return null;

    const intervals: number[] = [];
    for (let i = 1; i < peaks.length; i++) {
      const ibi = peaks[i] - peaks[i - 1];
      if (ibi >= 330 && ibi <= 1450) {
        intervals.push(ibi);
      }
    }

    if (intervals.length < 3) return null;

    // Filter outliers beyond 30% of median IBI
    const sorted = [...intervals].sort((a, b) => a - b);
    const medianIbi = sorted[Math.floor(sorted.length / 2)];
    const validIbis = intervals.filter(
      (ibi) => ibi > medianIbi * 0.7 && ibi < medianIbi * 1.3
    );

    if (validIbis.length < 3) return null;

    const meanIbi = validIbis.reduce((a, b) => a + b, 0) / validIbis.length;
    const bpm = Math.round(60000 / meanIbi);

    let hrvMs: number | null = null;
    if (validIbis.length >= 4) {
      let sqDiffSum = 0;
      for (let i = 1; i < validIbis.length; i++) {
        const diff = validIbis[i] - validIbis[i - 1];
        sqDiffSum += diff * diff;
      }
      hrvMs = Math.min(180, Math.max(8, Math.round(Math.sqrt(sqDiffSum / (validIbis.length - 1)))));
    }

    if (bpm < 42 || bpm > 190) return null;
    return { bpm, hrvMs };
  };

  const startMeasurement = async () => {
    setErrorMsg(null);
    setResult(null);
    setProgressPct(0);
    setWaveform([]);
    samplesRef.current = [];
    scanStartRef.current = 0;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStage('error');
      setErrorMsg('Camera hardware API is unavailable on this device.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 160 },
          height: { ideal: 120 },
          frameRate: { ideal: 30 },
        },
        audio: false,
      });

      streamRef.current = stream;
      const track = stream.getVideoTracks()[0];

      // Try enabling phone flashlight/torch if camera hardware supports it
      if (track && typeof track.applyConstraints === 'function') {
        try {
          await track.applyConstraints({
            advanced: [{ torch: true } as MediaTrackConstraintSet],
          });
        } catch {
          // Torch not required; natural light or ambient light still samples if bright enough
        }
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setStage('measuring');

      const sampleFrame = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas || !streamRef.current) return;

        if (video.readyState >= 2) {
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, 0, 0, 32, 32);
            const img = ctx.getImageData(0, 0, 32, 32).data;
            let redSum = 0;
            let greenSum = 0;
            let blueSum = 0;
            const pixelCount = img.length / 4;

            for (let i = 0; i < img.length; i += 4) {
              redSum += img[i];
              greenSum += img[i + 1];
              blueSum += img[i + 2];
            }

            const meanR = redSum / pixelCount;
            const meanG = greenSum / pixelCount;
            const meanB = blueSum / pixelCount;

            // Verify red-channel finger coverage over rear lens
            const isFinger = meanR > 85 && meanR > (meanG + meanB) * 0.72;
            setFingerDetected(isFinger);

            const now = performance.now();
            if (isFinger) {
              if (scanStartRef.current === 0) {
                scanStartRef.current = now;
              }
              samplesRef.current.push({ t: now, v: meanR });
              const elapsed = now - scanStartRef.current;
              const pct = Math.min(100, Math.round((elapsed / MEASURE_DURATION_MS) * 100));
              setProgressPct(pct);

              // Update live waveform preview (last 48 samples normalized)
              const recent = samplesRef.current.slice(-48).map((s) => s.v);
              const min = Math.min(...recent);
              const max = Math.max(...recent);
              const span = Math.max(0.4, max - min);
              setWaveform(recent.map((val) => (val - min) / span));

              if (elapsed >= MEASURE_DURATION_MS) {
                const computed = computeBpmAndHrv(samplesRef.current);
                stopCamera();
                if (computed) {
                  setResult(computed);
                  recordCameraHeartRate(computed.bpm, computed.hrvMs);
                  setStage('completed');
                } else {
                  setStage('error');
                  setErrorMsg(
                    'Pulse waveform was too noisy to read accurately. Hold your fingertip still over the lens and flash, then retry.'
                  );
                }
                return;
              }
            } else if (scanStartRef.current !== 0) {
              // Reset scan if finger lifted
              scanStartRef.current = 0;
              samplesRef.current = [];
              setProgressPct(0);
              setWaveform([]);
            }
          }
        }

        rafRef.current = window.requestAnimationFrame(sampleFrame);
      };

      rafRef.current = window.requestAnimationFrame(sampleFrame);
    } catch (err) {
      stopCamera();
      setStage('error');
      const message = err instanceof Error ? err.message : 'Camera permission was denied.';
      setErrorMsg(`Unable to access rear camera: ${message}`);
    }
  };

  if (!open) return null;

  const wavePoints =
    waveform.length > 1
      ? waveform
          .map((norm, i) => {
            const x = (i / (waveform.length - 1)) * 280;
            const y = 44 - norm * 32;
            return `${x.toFixed(1)},${y.toFixed(1)}`;
          })
          .join(' ')
      : '';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hr-scanner-title"
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[430px] md:max-w-md rounded-t-[28px] md:rounded-[28px] bg-[#17171A] border border-white/[0.08] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-4 md:hidden" aria-hidden="true" />

        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="font-label text-[11px] text-[#3E91FF]">Optical camera PPG sensor</p>
            <h2 id="hr-scanner-title" className="font-headline text-[22px] font-bold text-[#FAFAFC]">
              Measure heart rate
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close heart rate scanner"
            className="pebble-spring w-10 h-10 rounded-full bg-[#242429] hover:bg-[#2E2E35] flex items-center justify-center text-[#FAFAFC] focus-visible:outline-2 focus-visible:outline-[#0381FE]"
          >
            <span className="material-symbols-rounded text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        {/* Hidden processing canvas + camera preview */}
        <canvas ref={canvasRef} width={32} height={32} className="hidden" aria-hidden="true" />

        <div className="rounded-[22px] bg-[#101013] border border-white/[0.06] p-4 flex flex-col items-center gap-4">
          <div className="relative w-24 h-24 rounded-full overflow-hidden bg-[#1D1D22] border border-white/10 flex items-center justify-center">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`w-full h-full object-cover ${
                stage === 'measuring' ? 'opacity-90' : 'opacity-25'
              }`}
            />
            <span
              className={`material-symbols-rounded absolute text-[32px] ${
                fingerDetected ? 'text-[#FF5C77]' : 'text-[#9898A2]'
              }`}
              style={{ fontVariationSettings: "'FILL' 1" }}
              aria-hidden="true"
            >
              favorite
            </span>
          </div>

          {stage === 'ready' && (
            <div className="text-center">
              <p className="font-body text-[13px] leading-[19px] text-[#FAFAFC]">
                Gently cover your rear camera lens and flash with one fingertip.
              </p>
              <p className="font-body text-[12px] text-[#9898A2] mt-1">
                Measures real optical blood-volume pulse over 12 seconds.
              </p>
            </div>
          )}

          {stage === 'measuring' && (
            <div className="w-full flex flex-col gap-3">
              <div className="flex items-center justify-between text-[12px]">
                <span className={fingerDetected ? 'text-[#25C77A] font-medium' : 'text-[#FF7A45]'}>
                  {fingerDetected
                    ? 'Pulse detected — hold steady'
                    : 'Cover rear camera lens with fingertip'}
                </span>
                <span className="font-mono text-[#FAFAFC] tabular-nums">{progressPct}%</span>
              </div>

              <div className="w-full h-2 rounded-full bg-[#242429] overflow-hidden">
                <div
                  style={{ width: `${progressPct}%` }}
                  className="h-full rounded-full bg-gradient-to-r from-[#0381FE] to-[#25C77A] transition-[width] duration-150"
                />
              </div>

              <svg viewBox="0 0 280 52" className="w-full h-14 rounded-xl bg-[#16161A] px-2">
                {wavePoints && (
                  <polyline
                    fill="none"
                    stroke="#FF5C77"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={wavePoints}
                  />
                )}
              </svg>
            </div>
          )}

          {stage === 'completed' && result && (
            <div className="w-full grid grid-cols-2 gap-3 text-center">
              <div className="rounded-[18px] bg-[#1B1B20] p-3">
                <p className="font-label text-[11px] text-[#9898A2]">Heart Rate</p>
                <p className="font-mono text-[22px] font-bold text-[#FAFAFC] tabular-nums mt-0.5">
                  {result.bpm} bpm
                </p>
              </div>
              <div className="rounded-[18px] bg-[#1B1B20] p-3">
                <p className="font-label text-[11px] text-[#9898A2]">HRV (RMSSD)</p>
                <p className="font-mono text-[22px] font-bold text-[#25C77A] tabular-nums mt-0.5">
                  {result.hrvMs !== null ? `${result.hrvMs} ms` : '--'}
                </p>
              </div>
            </div>
          )}

          {stage === 'error' && errorMsg && (
            <p className="font-body text-[12px] leading-[18px] text-[#FF7A45] text-center">
              {errorMsg}
            </p>
          )}
        </div>

        <div className="mt-4 flex gap-3">
          {stage === 'measuring' ? (
            <button
              type="button"
              onClick={() => {
                stopCamera();
                setStage('ready');
              }}
              className="pebble-spring w-full min-h-[48px] rounded-full bg-[#242429] text-[#FAFAFC] font-label text-[14px] font-medium hover:bg-[#2E2E35]"
            >
              Cancel Scan
            </button>
          ) : stage === 'completed' ? (
            <button
              type="button"
              onClick={onClose}
              className="pebble-spring w-full min-h-[48px] rounded-full bg-[#0381FE] text-white font-label text-[14px] font-semibold hover:bg-[#1A8EFF]"
            >
              Done
            </button>
          ) : (
            <button
              type="button"
              onClick={startMeasurement}
              className="pebble-spring w-full min-h-[48px] rounded-full bg-[#0381FE] text-white font-label text-[14px] font-semibold shadow-[0_10px_26px_rgba(3,129,254,0.35)] hover:bg-[#1A8EFF]"
            >
              {stage === 'error' ? 'Retry Camera Sensor' : 'Start Camera Measurement'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
