import { useCallback, useEffect, useRef, useState } from "react";
import { getDirectionFromKey, isBackKey, isOkKey } from "./remote";

export function useTvPlayerRemote() {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [hudVisible, setHudVisible] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [volume, setVolume] = useState(100);
  const [feedback, setFeedback] = useState<string | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  const showFeedback = useCallback((text: string) => {
    setFeedback(text);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedback(null);
      feedbackTimerRef.current = null;
    }, 1500);
  }, []);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const postPlayerCommand = useCallback((command: string, value?: number) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;

    try {
      win.postMessage({ type: command, value }, "*");
      win.postMessage({ action: command, value }, "*");
      win.postMessage(
        { event: "command", func: command, args: value !== undefined ? [value] : [] },
        "*",
      );
    } catch {
      // Ignore cross-origin postMessage errors
    }

    try {
      const video = iframeRef.current?.contentDocument?.querySelector("video");
      if (video) {
        if (command === "play") void video.play();
        else if (command === "pause") video.pause();
        else if (command === "seek" && value !== undefined) video.currentTime += value;
        else if (command === "volume" && value !== undefined) {
          video.volume = Math.max(0, Math.min(1, value / 100));
        }
      }
    } catch {
      // Cross-origin iframe document is not directly accessible
    }
  }, []);

  useEffect(() => {
    if (hudVisible) return;

    const handleCaptureKeyDown = (e: KeyboardEvent) => {
      if (isBackKey(e)) {
        e.preventDefault();
        e.stopPropagation();
        setHudVisible(true);
        showFeedback("Controls Shown");
        return;
      }

      const dir = getDirectionFromKey(e);
      if (dir === "up") {
        e.preventDefault();
        e.stopPropagation();
        setVolume((prev) => {
          const next = Math.min(100, prev + 10);
          postPlayerCommand("volume", next);
          showFeedback(`Volume ${next}%`);
          return next;
        });
        return;
      }

      if (dir === "down") {
        e.preventDefault();
        e.stopPropagation();
        setVolume((prev) => {
          const next = Math.max(0, prev - 10);
          postPlayerCommand("volume", next);
          showFeedback(`Volume ${next}%`);
          return next;
        });
        return;
      }

      if (dir === "right") {
        e.preventDefault();
        e.stopPropagation();
        postPlayerCommand("seek", 10);
        showFeedback("Forward +10s");
        return;
      }

      if (dir === "left") {
        e.preventDefault();
        e.stopPropagation();
        postPlayerCommand("seek", -10);
        showFeedback("Rewind -10s");
        return;
      }

      if (isOkKey(e)) {
        e.preventDefault();
        e.stopPropagation();
        setIsPaused((prev) => {
          const nextPaused = !prev;
          postPlayerCommand(nextPaused ? "pause" : "play");
          showFeedback(nextPaused ? "Paused" : "Playing");
          return nextPaused;
        });
      }
    };

    window.addEventListener("keydown", handleCaptureKeyDown, true);
    return () => window.removeEventListener("keydown", handleCaptureKeyDown, true);
  }, [hudVisible, postPlayerCommand, showFeedback]);

  return {
    iframeRef,
    hudVisible,
    setHudVisible,
    isPaused,
    volume,
    feedback,
  };
}
