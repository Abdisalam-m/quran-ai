import { useRef, useState, useCallback } from 'react';

// One-shot mode: starts listening, waits for natural pause, then fires onFinal.
// onInterim fires with live text while speaking.
export function useSpeechRecognition({ onFinal, onInterim }) {
  const [status, setStatus] = useState('idle'); // 'idle' | 'listening' | 'processing'
  const [error, setError] = useState(null);
  const recognitionRef = useRef(null);
  const accumulatedRef = useRef('');

  const start = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setError('Speech recognition not supported. Please use Chrome.');
      return;
    }
    setError(null);
    accumulatedRef.current = '';

    const recognition = new SR();
    recognition.lang = 'ar-SA';
    recognition.continuous = false;      // stops after natural pause
    recognition.interimResults = true;
    recognition.maxAlternatives = 3;

    recognition.onresult = (e) => {
      let interim = '';
      let final = '';
      for (let i = 0; i < e.results.length; i++) {
        if (e.results[i].isFinal) {
          final += e.results[i][0].transcript;
        } else {
          interim += e.results[i][0].transcript;
        }
      }
      if (interim) onInterim?.(interim);
      if (final) {
        accumulatedRef.current += ' ' + final;
        onInterim?.(accumulatedRef.current.trim());
      }
    };

    recognition.onerror = (e) => {
      if (e.error === 'no-speech') {
        // treat silence as done
        if (accumulatedRef.current.trim()) {
          setStatus('processing');
          onFinal(accumulatedRef.current.trim());
        }
        setStatus('idle');
      } else {
        setError(`Error: ${e.error}`);
        setStatus('idle');
      }
    };

    recognition.onend = () => {
      recognitionRef.current = null;
      setStatus('processing');
      const text = accumulatedRef.current.trim();
      if (text) {
        onFinal(text);
      }
      setStatus('idle');
    };

    recognitionRef.current = recognition;
    recognition.start();
    setStatus('listening');
  }, [onFinal, onInterim]);

  const cancel = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.onend = null;
      recognitionRef.current.onerror = null;
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setStatus('idle');
    accumulatedRef.current = '';
  }, []);

  return { status, error, start, cancel };
}
