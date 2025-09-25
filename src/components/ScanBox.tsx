import { useCallback, useEffect, useRef, useState } from "react";

type ScanBoxProps = {
  onDetected: (payload: { text: string }) => Promise<void> | void;
};

type CameraDevice = MediaDeviceInfo & { kind: "videoinput" };

export default function ScanBox({ onDetected }: ScanBoxProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [devices, setDevices] = useState<CameraDevice[]>([]);
  const [deviceIndex, setDeviceIndex] = useState(0);
  const [active, setActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const detectingRef = useRef(false);
  const cooldownRef = useRef(false);

  // List cameras
  const refreshDevices = useCallback(async () => {
    const list = await navigator.mediaDevices.enumerateDevices();
    const cams = list.filter(
      (d): d is CameraDevice => d.kind === "videoinput"
    );
    setDevices(cams);
    if (cams.length > 0 && deviceIndex >= cams.length) setDeviceIndex(0);
  }, [deviceIndex]);

  // Stop tracks and loop
  const stopEverything = useCallback(() => {
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    const v = videoRef.current;
    if (v) {
      v.srcObject = null;
      v.removeAttribute("srcObject" as any);
    }
    setActive(false);
  }, []);

  // Start camera with selected device
  const startCamera = useCallback(async () => {
    setError(null);
    try {
      // Prefer selected device; fall back to facingMode if no deviceId yet
      const deviceId =
        devices[deviceIndex]?.deviceId || undefined;

      const constraints: MediaStreamConstraints = {
        video: deviceId
          ? { deviceId: { exact: deviceId } }
          : {
              facingMode: { ideal: "environment" },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
        audio: false,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      const v = videoRef.current;
      if (!v) throw new Error("Video element missing");

      v.playsInline = true; // iOS
      (v as any).muted = true; // autoplay allowance
      v.srcObject = stream;

      await new Promise<void>((resolve) => {
        v.onloadedmetadata = () => resolve();
      });

      await v.play();
      setActive(true);
      // start scanning after video is actually playing
      startScanningLoop();
    } catch (e: any) {
      console.error(e);
      setError(e?.message || "Failed to start camera");
      stopEverything();
    }
  }, [devices, deviceIndex, stopEverything]);

  // Scanning loop with jsQR
  const startScanningLoop = useCallback(() => {
    const v = videoRef.current;
    const c = canvasRef.current;
    if (!v || !c) return;

    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    const loop = async () => {
      rafRef.current = requestAnimationFrame(loop);
      if (!v.videoWidth || !v.videoHeight) return;
      if (cooldownRef.current) return;
      if (detectingRef.current) return;

      c.width = v.videoWidth;
      c.height = v.videoHeight;
      ctx.drawImage(v, 0, 0, c.width, c.height);

      // dynamic import keeps bundle light
      detectingRef.current = true;
      try {
        const { default: jsQR } = await import("jsqr");
        const imageData = ctx.getImageData(0, 0, c.width, c.height);
        const qr = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: "dontInvert",
        });

        if (qr?.data) {
          cooldownRef.current = true; // debounce detections
          // Optional: draw a quick outline (visual confirmation)
          if (qr.location) {
            ctx.lineWidth = 4;
            ctx.strokeStyle = "#3b82f6"; // tailwind blue-500 (only for canvas)
            ctx.beginPath();
            ctx.moveTo(qr.location.topLeftCorner.x, qr.location.topLeftCorner.y);
            ctx.lineTo(qr.location.topRightCorner.x, qr.location.topRightCorner.y);
            ctx.lineTo(qr.location.bottomRightCorner.x, qr.location.bottomRightCorner.y);
            ctx.lineTo(qr.location.bottomLeftCorner.x, qr.location.bottomLeftCorner.y);
            ctx.closePath();
            ctx.stroke();
          }

          // Fire callback (you wire this to your record function)
          await onDetected({ text: qr.data });

          // short cooldown so it won't spam
          setTimeout(() => {
            cooldownRef.current = false;
          }, 1200);
        }
      } catch (e) {
        // swallow per-frame errors to keep loop alive
      } finally {
        detectingRef.current = false;
      }
    };

    loop();
  }, [onDetected]);

  // lifecycle
  useEffect(() => {
    // get device permissions early so enumerateDevices returns labels
    (async () => {
      try {
        await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      } catch {
        // ignore; user will grant when pressing Start
      } finally {
        await refreshDevices();
      }
    })();

    const vis = () => {
      if (document.hidden) {
        stopEverything();
      }
    };
    document.addEventListener("visibilitychange", vis);
    return () => {
      document.removeEventListener("visibilitychange", vis);
      stopEverything();
    };
  }, [refreshDevices, stopEverything]);

  // switch camera
  const handleSwitch = async () => {
    const next = devices.length > 0 ? (deviceIndex + 1) % devices.length : 0;
    setDeviceIndex(next);
    stopEverything();
    await startCamera();
  };

  return (
    <div className="w-full">
      {/* 16:9 live preview */}
      <div className="relative w-full bg-slate-900 rounded-xl overflow-hidden aspect-video">
        <video
          ref={videoRef}
          className="absolute inset-0 h-full w-full object-cover"
          // visible element ensures the live feed is actually shown
        />
        {/* Canvas used for scanning + outline; kept hidden to the eye */}
        <canvas ref={canvasRef} className="hidden" />
        {!active && (
          <div className="absolute inset-0 flex items-center justify-center text-white/80">
            <div className="flex flex-col items-center gap-2">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
                <path d="M7 5h3l1 2h6v10H7V5z" stroke="currentColor" strokeWidth="1.5"/>
              </svg>
              <p>Camera inactive</p>
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {!active ? (
          <button
            onClick={startCamera}
            className="h-10 px-4 rounded-lg bg-blue-600 text-white font-medium"
          >
            Start Scanning
          </button>
        ) : (
          <>
            <button
              onClick={stopEverything}
              className="h-10 px-4 rounded-lg bg-red-600 text-white font-medium"
            >
              Stop Scanning
            </button>
            <button
              onClick={handleSwitch}
              className="h-10 px-4 rounded-lg bg-gray-200 text-gray-900 font-medium"
            >
              Switch Camera
            </button>
          </>
        )}
      </div>

      {devices.length > 0 && (
        <p className="mt-2 text-sm text-gray-600">
          Active device: {devices[deviceIndex]?.label || "Unknown camera"}
        </p>
      )}
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
