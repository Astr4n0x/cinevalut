import { useCallback, useEffect, useRef, useState } from "react";
import { getDirectionFromKey, getMediaActionFromKey, isBackKey, isOkKey } from "./remote";

export function useTvPlayerRemote() {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [hudVisible, setHudVisible] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [volume, setVolume] = useState(100);
  const [feedback, setFeedback] = useState<string | null>(null);

  const currentTimeRef = useRef(0);
  const durationRef = useRef(0);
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

  // Track playback time from embed iframe postMessage events
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) {
        return;
      }
      let payload: Record<string, unknown> | null = null;
      if (typeof event.data === "string") {
        try {
          const parsed: unknown = JSON.parse(event.data);
          if (parsed && typeof parsed === "object") {
            payload = parsed as Record<string, unknown>;
          }
        } catch {
          return;
        }
      } else if (event.data && typeof event.data === "object") {
        payload = event.data as Record<string, unknown>;
      }
      if (!payload) return;

      // PlayerJS: { event: "time", answer: 123 } or { event: "duration", answer: 3600 }
      if (payload["event"] === "time" && typeof payload["answer"] === "number") {
        currentTimeRef.current = payload["answer"];
      } else if (payload["event"] === "duration" && typeof payload["answer"] === "number") {
        durationRef.current = payload["answer"];
      }

      // Generic / Vidstack / JWPlayer / Plyr formats
      if (typeof payload["currentTime"] === "number") {
        currentTimeRef.current = payload["currentTime"];
      }
      if (typeof payload["duration"] === "number") {
        durationRef.current = payload["duration"];
      }

      const nested = payload["data"];
      if (nested && typeof nested === "object") {
        const d = nested as Record<string, unknown>;
        if (typeof d["currentTime"] === "number") {
          currentTimeRef.current = d["currentTime"];
        }
        if (typeof d["duration"] === "number") {
          durationRef.current = d["duration"];
        }
      }

      if (payload["event"] === "pause" || payload["type"] === "pause") {
        setIsPaused(true);
      } else if (payload["event"] === "play" || payload["type"] === "play") {
        setIsPaused(false);
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  // Fallback local clock + periodic PlayerJS time query while playing
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!isPaused) {
        currentTimeRef.current += 1;
      }
      const win = iframeRef.current?.contentWindow;
      if (win) {
        try {
          win.postMessage({ api: "time" }, "*");
          win.postMessage(JSON.stringify({ api: "time" }), "*");
        } catch {
          // Ignore cross-origin errors
        }
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  // Keep keyboard focus on parent window when HUD is hidden
  useEffect(() => {
    if (!hudVisible) {
      try {
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
        window.focus();
      } catch {
        // Ignore focus errors
      }
    }
  }, [hudVisible]);

  const postPlayerCommand = useCallback((command: string, value?: number) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;

    const send = (msg: unknown) => {
      try {
        win.postMessage(msg, "*");
      } catch {
        // Ignore cross-origin postMessage errors
      }
    };

    if (command === "seek" && value !== undefined) {
      const nextTime = Math.max(
        0,
        durationRef.current > 0
          ? Math.min(durationRef.current, currentTimeRef.current + value)
          : currentTimeRef.current + value,
      );
      currentTimeRef.current = nextTime;

      // PlayerJS (used by Videasy / VidCore / VidFast)
      send({ api: "seek", set: nextTime });
      send(JSON.stringify({ api: "seek", set: nextTime }));

      // Common embed player protocols (absolute & relative)
      send({ type: "seek", value, time: nextTime, currentTime: nextTime });
      send({ action: "seek", value, time: nextTime, currentTime: nextTime });
      send({ command: "seek", value: nextTime });
      send({ method: "setCurrentTime", value: nextTime });
      send({ event: "command", func: "seekTo", args: [nextTime, true] });
    } else if (command === "play" || command === "pause") {
      send({ api: command });
      send(JSON.stringify({ api: command }));
      send({ type: command });
      send({ action: command });
      send({ command });
      send({ method: command });
      send({ event: "command", func: command === "play" ? "playVideo" : "pauseVideo", args: [] });
    } else if (command === "volume" && value !== undefined) {
      const normalized = Math.max(0, Math.min(1, value / 100));
      send({ api: "volume", set: normalized });
      send(JSON.stringify({ api: "volume", set: normalized }));
      send({ type: "volume", value });
      send({ action: "volume", value });
      send({ method: "setVolume", value: normalized });
      send({ event: "command", func: "setVolume", args: [value] });
    }

    // Also control <video> directly if same-origin
    try {
      const video = iframeRef.current?.contentDocument?.querySelector("video");
      if (video) {
        if (command === "play") void video.play();
        else if (command === "pause") video.pause();
        else if (command === "seek" && value !== undefined) {
          video.currentTime = Math.max(0, video.currentTime + value);
          currentTimeRef.current = video.currentTime;
        } else if (command === "volume" && value !== undefined) {
          video.volume = Math.max(0, Math.min(1, value / 100));
        }
      }
    } catch {
      // Cross-origin iframe document is not directly accessible
    }
  }, []);

  const seekBy = useCallback(
    (seconds: number) => {
      postPlayerCommand("seek", seconds);
      showFeedback(seconds >= 0 ? `Forward +${seconds}s` : `Rewind ${seconds}s`);
    },
    [postPlayerCommand, showFeedback],
  );

  const togglePlay = useCallback(() => {
    setIsPaused((prev) => {
      const nextPaused = !prev;
      postPlayerCommand(nextPaused ? "pause" : "play");
      showFeedback(nextPaused ? "Paused" : "Playing");
      return nextPaused;
    });
  }, [postPlayerCommand, showFeedback]);

  useEffect(() => {
    const handleCaptureKeyDown = (e: KeyboardEvent) => {
      const mediaAction = getMediaActionFromKey(e);
      if (mediaAction === "fast_forward") {
        e.preventDefault();
        e.stopPropagation();
        seekBy(10);
        return;
      }
      if (mediaAction === "rewind") {
        e.preventDefault();
        e.stopPropagation();
        seekBy(-10);
        return;
      }
      if (mediaAction === "play") {
        e.preventDefault();
        e.stopPropagation();
        setIsPaused(false);
        postPlayerCommand("play");
        showFeedback("Playing");
        return;
      }
      if (mediaAction === "pause") {
        e.preventDefault();
        e.stopPropagation();
        setIsPaused(true);
        postPlayerCommand("pause");
        showFeedback("Paused");
        return;
      }

      if (hudVisible) return;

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
        seekBy(10);
        return;
      }

      if (dir === "left") {
        e.preventDefault();
        e.stopPropagation();
        seekBy(-10);
        return;
      }

      if (isOkKey(e)) {
        e.preventDefault();
        e.stopPropagation();
        togglePlay();
      }
    };

    window.addEventListener("keydown", handleCaptureKeyDown, true);
    return () => window.removeEventListener("keydown", handleCaptureKeyDown, true);
  }, [hudVisible, postPlayerCommand, seekBy, showFeedback, togglePlay]);

  return {
    iframeRef,
    hudVisible,
    setHudVisible,
    isPaused,
    volume,
    feedback,
    seekBy,
    togglePlay,
  };
}
