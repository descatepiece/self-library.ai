import { useState, useEffect, useRef, useCallback } from 'react';

export interface SlowNetworkState {
  isSlow: boolean;
  isDataSaver: boolean;
  elapsedSeconds: number;
  stage: 'normal' | 'slow_hint' | 'cancellable' | 'timeout';
  startTracking: () => () => void;
}

export function useSlowNetwork(): SlowNetworkState {
  const [isSlow, setIsSlow] = useState(false);
  const [isDataSaver, setIsDataSaver] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [stage, setStage] = useState<'normal' | 'slow_hint' | 'cancellable' | 'timeout'>('normal');

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    // Check navigator.connection if supported
    const nav = navigator as any;
    const conn = nav.connection || nav.mozConnection || nav.webkitConnection;
    if (conn) {
      if (conn.saveData) {
        setIsDataSaver(true);
      }
      if (conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g') {
        setIsSlow(true);
      }

      const updateConnection = () => {
        setIsDataSaver(!!conn.saveData);
        setIsSlow(conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g');
      };

      conn.addEventListener?.('change', updateConnection);
      return () => conn.removeEventListener?.('change', updateConnection);
    }
  }, []);

  const startTracking = useCallback(() => {
    let seconds = 0;
    setElapsedSeconds(0);
    setStage('normal');

    if (timerRef.current) clearInterval(timerRef.current);

    timerRef.current = setInterval(() => {
      seconds += 1;
      setElapsedSeconds(seconds);

      if (seconds >= 30) {
        setStage('timeout');
      } else if (seconds >= 10) {
        setStage('cancellable');
        setIsSlow(true);
      } else if (seconds >= 3) {
        setStage('slow_hint');
        setIsSlow(true);
      }
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      setStage('normal');
      setElapsedSeconds(0);
    };
  }, []);

  return {
    isSlow,
    isDataSaver,
    elapsedSeconds,
    stage,
    startTracking,
  };
}

