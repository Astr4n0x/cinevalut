import { useCallback, useEffect, useRef, useState } from "react";

type FullscreenDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

type FullscreenElement = HTMLDivElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

type LockableOrientation = ScreenOrientation & {
  lock?: (orientation: "landscape" | "portrait" | "any" | "natural") => Promise<void>;
  unlock?: () => void;
};

function getFullscreenElement(): Element | null {
  const doc = document as FullscreenDocument;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

function isMobileOrTouchDevice(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 1024;
}

async function lockLandscapeOrientation(): Promise<boolean> {
  try {
    const orientation = window.screen?.orientation as LockableOrientation | undefined;
    if (orientation?.lock) {
      await orientation.lock("landscape");
      return true;
    }
  } catch {
    // Orientation lock is unsupported or blocked on desktop, iOS Safari, or some WebViews.
  }
  return false;
}

function unlockOrientation(): void {
  try {
    const orientation = window.screen?.orientation as LockableOrientation | undefined;
    orientation?.unlock?.();
  } catch {
    // Ignore orientation unlock errors.
  }
}

export function usePlayerFullscreen() {
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [isPseudoFullscreen, setIsPseudoFullscreen] = useState(false);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);

  const playerWrapperRef = useRef<HTMLDivElement>(null);
  const isFullscreen = isNativeFullscreen || isPseudoFullscreen;
  const isRotatedPseudoFullscreen = isPseudoFullscreen && isPortraitMobile;

  // Track whether mobile viewport is portrait so pseudo-fullscreen can rotate to landscape.
  useEffect(() => {
    const updateOrientationState = () => {
      setIsPortraitMobile(isMobileOrTouchDevice() && window.innerHeight > window.innerWidth);
    };
    updateOrientationState();
    window.addEventListener("resize", updateOrientationState);
    window.addEventListener("orientationchange", updateOrientationState);
    return () => {
      window.removeEventListener("resize", updateOrientationState);
      window.removeEventListener("orientationchange", updateOrientationState);
    };
  }, []);

  // Prevent background page scroll while pseudo-fullscreen overlay is active.
  useEffect(() => {
    if (!isPseudoFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isPseudoFullscreen]);

  // Release any orientation lock if the user navigates away while fullscreen is active.
  useEffect(() => {
    return () => {
      unlockOrientation();
    };
  }, []);

  // Sync native browser fullscreen state (including Escape exits and iframe fullscreen triggers).
  useEffect(() => {
    const onFullscreenChange = () => {
      const fsElement = getFullscreenElement();
      const active = Boolean(fsElement);
      setIsNativeFullscreen(active);
      if (active) {
        setIsPseudoFullscreen(false);
        if (fsElement !== playerWrapperRef.current && isMobileOrTouchDevice()) {
          void lockLandscapeOrientation();
        }
      } else {
        unlockOrientation();
      }
    };

    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("webkitfullscreenchange", onFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", onFullscreenChange);
    };
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const doc = document as FullscreenDocument;
    if (getFullscreenElement()) {
      try {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
      } catch {
        setIsNativeFullscreen(false);
      }
      unlockOrientation();
      return;
    }

    if (isPseudoFullscreen) {
      setIsPseudoFullscreen(false);
      unlockOrientation();
      return;
    }

    const wrapper = playerWrapperRef.current as FullscreenElement | null;
    if (!wrapper) return;

    const mobile = isMobileOrTouchDevice();

    try {
      if (wrapper.requestFullscreen) {
        await wrapper.requestFullscreen();
      } else if (wrapper.webkitRequestFullscreen) {
        await wrapper.webkitRequestFullscreen();
      } else {
        setIsPseudoFullscreen(true);
        if (mobile) void lockLandscapeOrientation();
        return;
      }

      if (mobile) {
        const locked = await lockLandscapeOrientation();
        // If native orientation lock is unsupported while still portrait on mobile,
        // switch to CSS-rotated landscape pseudo-fullscreen so the video fills landscape.
        if (!locked && window.innerHeight > window.innerWidth) {
          try {
            if (doc.exitFullscreen) await doc.exitFullscreen();
            else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
          } catch {
            // Ignore exit failure.
          }
          setIsNativeFullscreen(false);
          setIsPseudoFullscreen(true);
        }
      }
      return;
    } catch {
      // Fall back to CSS viewport fullscreen when native Fullscreen API is blocked.
    }

    setIsPseudoFullscreen(true);
    if (mobile) void lockLandscapeOrientation();
  }, [isPseudoFullscreen]);

  // Keyboard shortcuts: Escape exits fallback fullscreen; F toggles fullscreen.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isFormField =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;
      if (isFormField) return;

      if (e.key === "Escape" && isPseudoFullscreen) {
        setIsPseudoFullscreen(false);
        unlockOrientation();
      } else if ((e.key === "f" || e.key === "F") && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        void toggleFullscreen();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isPseudoFullscreen, toggleFullscreen]);

  return {
    playerWrapperRef,
    isFullscreen,
    isRotatedPseudoFullscreen,
    isPseudoFullscreen,
    toggleFullscreen,
  };
}
