import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { motion, AnimatePresence } from 'motion/react';
import { Camera, RefreshCw, AlertTriangle, ShieldCheck, CheckCircle, Info, FlipHorizontal } from 'lucide-react';

interface QrCameraScannerProps {
  onScanSuccess: (data: string) => void;
  onClose: () => void;
}

export function QrCameraScanner({ onScanSuccess, onClose }: QrCameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [permissionState, setPermissionState] = useState<'checking' | 'granted' | 'denied' | 'error'>('checking');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [isScanning, setIsScanning] = useState<boolean>(true);
  const [lastScannedText, setLastScannedText] = useState<string | null>(null);
  const [isMirrored, setIsMirrored] = useState<boolean>(false);

  // Initialize and request camera stream
  useEffect(() => {
    let activeStream: MediaStream | null = null;
    
    const startCamera = async () => {
      try {
        setPermissionState('checking');
        const constraints: MediaStreamConstraints = {
          video: {
            facingMode: 'environment', // prefer back camera
            width: { ideal: 640 },
            height: { ideal: 480 }
          }
        };
        
        const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
        activeStream = mediaStream;
        setStream(mediaStream);
        setPermissionState('granted');
        
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          videoRef.current.setAttribute('playsinline', 'true'); // Required for iOS
          videoRef.current.play().catch(err => {
            console.warn("Autoplay was blocked or interrupted by system rules:", err);
          });
        }
      } catch (err: any) {
        console.error("Camera access failure:", err);
        setPermissionState('denied');
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          setErrorMessage('Camera access was denied by the browser settings. Please authorize camera authorization for this app.');
        } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
          setErrorMessage('No functional camera device could be found on this platform.');
        } else {
          setErrorMessage(err.message || 'An unexpected error occurred while bootstrapping video hardware.');
        }
      }
    };

    startCamera();

    // Cleanup: Ensure MediaStream tracks are stopped when the overlay closes
    return () => {
      if (activeStream) {
        activeStream.getTracks().forEach(track => {
          track.stop();
          console.log(`Live camera track stopped: ${track.label}`);
        });
      }
    };
  }, []);

  // Frame processing loop using requestAnimationFrame
  useEffect(() => {
    if (permissionState !== 'granted' || !isScanning) return;

    let animFrameId: number;
    const canvas = canvasRef.current || document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    
    const processFrame = () => {
      const video = videoRef.current;
      if (video && video.readyState === video.HAVE_ENOUGH_DATA && ctx) {
        // Set match canvas size to match raw video dimensions
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        
        // Paint active frame onto offscreen matrix
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Grab pixel components to feed jsQR
        try {
          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imgData.data, imgData.width, imgData.height, {
            inversionAttempts: 'dontInvert',
          });

          if (code && code.data) {
            // Found a valid code!
            setLastScannedText(code.data);
            setIsScanning(false);
            
            // Short timeout to let the user see the success visual state
            setTimeout(() => {
              onScanSuccess(code.data);
            }, 800);
            return; // Exit scanning loop
          }
        } catch (ex) {
          // Log parsing or bound index updates
          console.debug("Frame processing check bypassed:", ex);
        }
      }
      
      // Continue loop if scanning hasn't stopped
      animFrameId = requestAnimationFrame(processFrame);
    };

    animFrameId = requestAnimationFrame(processFrame);

    return () => {
      cancelAnimationFrame(animFrameId);
    };
  }, [permissionState, isScanning, onScanSuccess]);

  // Restart the scanning visual loops
  const handleResetScanner = () => {
    setLastScannedText(null);
    setIsScanning(true);
  };

  return (
    <div className="flex flex-col space-y-4">
      {/* Upper Status / Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-blue-500/10 border border-blue-500/15 rounded-lg text-blue-400">
            <Camera className="w-4 h-4 animate-pulse text-blue-400" />
          </div>
          <div>
            <h4 className="text-xs font-black text-white uppercase tracking-wider">Secure Video Scanner</h4>
            <span className="text-[10px] text-slate-500 font-mono">Camera: {permissionState === 'granted' ? 'Live Capture Active' : 'Initializing'}</span>
          </div>
        </div>

        {permissionState === 'granted' && !lastScannedText && (
          <button 
            type="button"
            onClick={() => setIsMirrored(!isMirrored)}
            className="p-1 px-2.5 bg-slate-900 border border-slate-800 hover:text-white hover:bg-slate-850 rounded text-[10px] text-slate-400 inline-flex items-center gap-1 transition-all cursor-pointer"
            title="Mirror feed horizontal orientation"
          >
            <FlipHorizontal className="w-3.5 h-3.5" />
            <span>Mirror</span>
          </button>
        )}
      </div>

      {/* Main scan viewfinder container */}
      <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-black border border-slate-800 flex items-center justify-center">
        {permissionState === 'checking' && (
          <div className="text-center p-4 space-y-3 z-10">
            <RefreshCw className="w-8 h-8 text-blue-500 animate-spin mx-auto" />
            <p className="text-[11px] text-slate-400 font-medium">Requesting browser camera video stream hardware...</p>
          </div>
        )}

        {permissionState === 'denied' && (
          <div className="text-center p-6 space-y-3 z-10 max-w-xs">
            <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto" />
            <span className="text-xs font-bold text-white block">Camera Access Blocked</span>
            <p className="text-[10px] text-slate-400 leading-normal">{errorMessage}</p>
            <div className="pt-2 text-[9px] text-slate-500 font-mono bg-slate-950/40 p-2 rounded border border-slate-900">
              Check browser permissions bar at the top or site lock icon to toggle permissions.
            </div>
          </div>
        )}

        {permissionState === 'granted' && (
          <>
            {/* Native Video Feed Stream */}
            <video
              ref={videoRef}
              className="w-full h-full object-cover transition-transform"
              style={{ transform: isMirrored ? 'scaleX(-1)' : 'none' }}
              muted
              playsInline
            />

            {/* Hidden canvas used exclusively for frame pixel scraping */}
            <canvas ref={canvasRef} className="hidden" />

            {/* Viewfinder Scopes & Overlays */}
            {isScanning ? (
              <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4">
                {/* Visual Scanner HUD Border Frame */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-48 h-48 sm:w-56 sm:h-56 border-2 border-dashed border-blue-500/40 rounded-2xl relative shadow-2xl shadow-black/80">
                    {/* Corners brackets */}
                    <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-blue-400 -mt-1 -ml-1 rounded-tl-md" />
                    <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-blue-400 -mt-1 -mr-1 rounded-tr-md" />
                    <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-blue-400 -mb-1 -ml-1 rounded-bl-md" />
                    <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-blue-400 -mb-1 -mr-1 rounded-br-md" />

                    {/* Laser scanning sweep line */}
                    <motion.div 
                      className="absolute left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-blue-400 to-transparent shadow-[0_0_8px_rgba(59,130,246,0.8)]"
                      animate={{ top: ['0%', '100%', '0%'] }}
                      transition={{ repeat: Infinity, duration: 2.2, ease: "easeInOut" }}
                    />
                  </div>
                </div>

                {/* Ambient Status Label */}
                <div className="absolute bottom-4 left-0 right-0 text-center">
                  <span className="inline-flex items-center gap-1.5 bg-blue-600/90 text-white text-[10px] uppercase font-mono font-black tracking-widest px-3 py-1 rounded-full shadow-lg border border-blue-400/45 animate-pulse">
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-100" />
                    Targeting Identity Matrix
                  </span>
                </div>
              </div>
            ) : (
              /* Success scanning feedback */
              <div className="absolute inset-0 bg-emerald-950/90 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center z-20">
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="space-y-3"
                >
                  <CheckCircle className="w-12 h-12 text-emerald-400 mx-auto animate-bounce" />
                  <div>
                    <h5 className="text-xs font-black text-white uppercase tracking-wider">Sync Matrix Verified</h5>
                    <p className="text-[10px] text-emerald-300 font-mono mt-1 bg-emerald-900/30 border border-emerald-500/25 px-2.5 py-1 rounded">
                      Payload Loaded Successfully
                    </p>
                  </div>
                </motion.div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Lower Helper Details Panel */}
      <div className="flex items-start gap-2.5 text-[10px] text-slate-500 font-mono bg-slate-900/30 p-2.5 border border-slate-850/50 rounded-xl leading-relaxed">
        <Info className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
        <span>
          Align the customer card QR code within the viewport box frame. The analyzer resolves, verifies indices, and pulls database details instantly.
        </span>
      </div>

      {lastScannedText && (
        <div className="flex justify-between items-center gap-2 pt-1">
          <span className="text-[9px] text-slate-500 italic">Holding scanning loop buffer.</span>
          <button
            type="button"
            onClick={handleResetScanner}
            className="text-[10px] bg-blue-600 hover:bg-blue-500 text-white font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 transition-all cursor-pointer shadow"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Scan Another</span>
          </button>
        </div>
      )}
    </div>
  );
}
