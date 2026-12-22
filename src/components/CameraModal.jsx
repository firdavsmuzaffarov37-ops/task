import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Check, RefreshCw, RotateCcw, Upload, AlertCircle } from 'lucide-react';
import Modal from './Modal';
import { useLanguage } from '../context/LanguageContext';
import { Spinner } from './ui';

/**
 * Live webcam / mobile camera capture modal for profile avatars.
 * Crops to a 256x256 JPEG data URL matching resizeImage().
 */
export default function CameraModal({ open, onClose, onCapture, onUploadFallback }) {
  const { t } = useLanguage();
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [facingMode, setFacingMode] = useState('user');
  const [photo, setPhoto] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startStream = useCallback(
    async (mode) => {
      stopStream();
      setError('');
      setLoading(true);
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('unsupported');
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: mode, width: { ideal: 640 }, height: { ideal: 640 } },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
      } catch {
        setError(t('profilePage.cameraDenied'));
      } finally {
        setLoading(false);
      }
    },
    [stopStream, t],
  );

  useEffect(() => {
    if (open && !photo) {
      startStream(facingMode);
    }
    return () => {
      if (!open) {
        stopStream();
        setPhoto(null);
        setError('');
      }
    };
  }, [open, photo, facingMode, startStream, stopStream]);

  // Ensure tracks always stop on unmount
  useEffect(() => () => stopStream(), [stopStream]);

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const min = Math.min(video.videoWidth, video.videoHeight);
    const sx = (video.videoWidth - min) / 2;
    const sy = (video.videoHeight - min) / 2;

    if (facingMode === 'user') {
      ctx.translate(size, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, sx, sy, min, min, 0, 0, size, size);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    stopStream();
    setPhoto(dataUrl);
  };

  const handleRetake = () => {
    setPhoto(null);
  };

  const handleConfirm = () => {
    if (!photo) return;
    onCapture(photo);
    stopStream();
    setPhoto(null);
    onClose();
  };

  const handleSwitch = () => {
    setFacingMode((m) => (m === 'user' ? 'environment' : 'user'));
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        stopStream();
        setPhoto(null);
        onClose();
      }}
      size="sm"
      title={t('profilePage.cameraTitle')}
      description={t('profilePage.cameraDesc')}
    >
      <div className="space-y-4">
        <div className="relative mx-auto aspect-square w-full max-w-[300px] overflow-hidden rounded-3xl bg-slate-900 ring-2 ring-slate-200 dark:ring-slate-700">
          {photo ? (
            <img src={photo} alt="Captured preview" className="h-full w-full object-cover" />
          ) : error ? (
            <div className="flex h-full flex-col items-center justify-center p-6 text-center text-slate-300">
              <AlertCircle size={32} className="mb-3 text-amber-400" />
              <p className="text-sm">{error}</p>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`h-full w-full object-cover ${facingMode === 'user' ? '-scale-x-100' : ''}`}
              />
              {loading && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-900/70 text-white">
                  <Spinner className="h-7 w-7" />
                </div>
              )}
              <div className="pointer-events-none absolute inset-4 rounded-full border-2 border-dashed border-white/50" />
            </>
          )}
        </div>

        {error ? (
          <div className="flex flex-col gap-2 sm:flex-row">
            <button type="button" onClick={() => startStream(facingMode)} className="btn-secondary flex-1">
              <RotateCcw size={16} /> {t('common.reset')}
            </button>
            <button
              type="button"
              onClick={() => {
                stopStream();
                onClose();
                onUploadFallback?.();
              }}
              className="btn-primary flex-1"
            >
              <Upload size={16} /> {t('profilePage.cameraUploadInstead')}
            </button>
          </div>
        ) : photo ? (
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={handleRetake} className="btn-secondary">
              <RotateCcw size={16} /> {t('profilePage.cameraRetake')}
            </button>
            <button type="button" onClick={handleConfirm} className="btn-primary">
              <Check size={16} /> {t('profilePage.cameraUse')}
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSwitch}
              className="btn-secondary px-3"
              aria-label={t('profilePage.cameraSwitch')}
              title={t('profilePage.cameraSwitch')}
              disabled={loading}
            >
              <RefreshCw size={18} />
            </button>
            <button type="button" onClick={handleCapture} className="btn-primary flex-1" disabled={loading}>
              <Camera size={18} /> {t('profilePage.cameraCapture')}
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}
