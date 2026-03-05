import { useEffect, useRef, useState, useCallback } from 'react';
import Quagga from '@ericblade/quagga2';

interface UseBarcodeScannerProps {
  onDetected: (code: string) => void;
  enabled: boolean;
}

export const useBarcodeScanner = ({ onDetected, enabled }: UseBarcodeScannerProps) => {
  const scannerRef = useRef<HTMLDivElement>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [torch, setTorch] = useState(false);

  const startScanner = useCallback(async () => {
    if (!scannerRef.current) return;

    try {
      await Quagga.init({
        inputStream: {
          type: "LiveStream",
          target: scannerRef.current,
          constraints: {
            width: { min: 640 },
            height: { min: 480 },
            facingMode: "environment",
            aspectRatio: { min: 1, max: 2 }
          },
        },
        locator: {
          patchSize: "medium",
          halfSample: true,
        },
        numOfWorkers: navigator.hardwareConcurrency || 4,
        decoder: {
          readers: [
            "ean_reader",
            "ean_8_reader",
            "code_128_reader",
            "code_39_reader",
            "upc_reader",
            "upc_e_reader"
          ],
        },
        locate: true,
      });

      Quagga.onDetected((data) => {
        if (data.codeResult && data.codeResult.code) {
          onDetected(data.codeResult.code);
        }
      });

      await Quagga.start();
      setIsScanning(true);
      setError(null);
    } catch (err: any) {
      console.error("Quagga init error:", err);
      setError("Camera access denied or not supported.");
      setIsScanning(false);
    }
  }, [onDetected]);

  const stopScanner = useCallback(async () => {
    try {
      await Quagga.stop();
      Quagga.offDetected();
      setIsScanning(false);
    } catch (err) {
      console.error("Quagga stop error:", err);
    }
  }, []);

  const toggleTorch = useCallback(() => {
    const track = Quagga.CameraAccess.getActiveTrack();
    if (track && typeof track.getCapabilities === 'function') {
      const capabilities = track.getCapabilities() as any;
      if (capabilities.torch) {
        track.applyConstraints({
          advanced: [{ torch: !torch }]
        } as any);
        setTorch(!torch);
      }
    }
  }, [torch]);

  useEffect(() => {
    if (enabled) {
      startScanner();
    } else {
      stopScanner();
    }

    return () => {
      stopScanner();
    };
  }, [enabled, startScanner, stopScanner]);

  return {
    scannerRef,
    isScanning,
    error,
    torch,
    toggleTorch
  };
};
