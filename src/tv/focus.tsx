import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  getDirectionFromKey,
  getMediaActionFromKey,
  isBackKey,
  isOkKey,
  type TvDirection,
  type TvMediaAction,
} from "./remote";

export interface FocusableNode {
  id: string;
  element: HTMLElement;
  group?: string | undefined;
  rowGroup?: string | undefined;
  autoFocus?: boolean | undefined;
  disabled?: boolean | undefined;
  onSelect?: (() => void) | undefined;
  onFocus?: (() => void) | undefined;
}

interface TvFocusContextValue {
  focusedId: string | null;
  setFocus: (id: string) => void;
  register: (node: FocusableNode) => void;
  unregister: (id: string) => void;
  moveFocus: (direction: TvDirection) => boolean;
  resetFocusToDefault: () => void;
}

const TvFocusContext = createContext<TvFocusContextValue | null>(null);

function isElementVisible(el: HTMLElement): boolean {
  if (!el.isConnected) return false;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  const style = window.getComputedStyle(el);
  return style.visibility !== "hidden" && style.display !== "none";
}

function findScrollableHorizontalParent(el: HTMLElement): HTMLElement | null {
  let parent = el.parentElement;
  while (parent) {
    if (parent.getAttribute("data-tv-row-scroll") === "true") {
      return parent;
    }
    parent = parent.parentElement;
  }
  return null;
}

function scrollNodeIntoView(el: HTMLElement, group?: string) {
  // Horizontal carousel centering
  const rowScroller = findScrollableHorizontalParent(el);
  if (rowScroller) {
    const rowRect = rowScroller.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    const padding = 64;
    if (elRect.left < rowRect.left + padding) {
      rowScroller.scrollLeft -= rowRect.left + padding - elRect.left;
    } else if (elRect.right > rowRect.right - padding) {
      rowScroller.scrollLeft += elRect.right - (rowRect.right - padding);
    }
  }

  // Vertical page scrolling
  if (group === "nav" || group === "hero") {
    window.scrollTo(0, 0);
    return;
  }

  const rect = el.getBoundingClientRect();
  const vh = window.innerHeight || 1080;
  const topMargin = 120;
  const bottomMargin = 100;

  if (rect.top < topMargin) {
    window.scrollBy(0, rect.top - topMargin);
  } else if (rect.bottom > vh - bottomMargin) {
    window.scrollBy(0, rect.bottom - (vh - bottomMargin));
  }
}

function pickBestCandidate(
  current: FocusableNode,
  candidates: FocusableNode[],
  direction: TvDirection,
): FocusableNode | null {
  const curRect = current.element.getBoundingClientRect();
  const curCx = curRect.left + curRect.width / 2;
  const curCy = curRect.top + curRect.height / 2;

  let best: FocusableNode | null = null;
  let bestScore = Infinity;

  // If moving horizontally inside a carousel row, strongly prefer items in the same rowGroup
  const sameRowOnly = (direction === "left" || direction === "right") && Boolean(current.rowGroup);

  const pool = sameRowOnly ? candidates.filter((c) => c.rowGroup === current.rowGroup) : candidates;

  const searchList = pool.length > 0 ? pool : candidates;

  for (let i = 0; i < searchList.length; i++) {
    const node = searchList[i];
    if (!node || node.id === current.id || node.disabled) continue;
    if (!isElementVisible(node.element)) continue;

    const r = node.element.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;

    const dx = cx - curCx;
    const dy = cy - curCy;

    let isInDirection = false;
    let primaryDist = 0;
    let secondaryDist = 0;

    if (direction === "left") {
      isInDirection = dx < -4;
      primaryDist = -dx;
      secondaryDist = Math.abs(dy);
    } else if (direction === "right") {
      isInDirection = dx > 4;
      primaryDist = dx;
      secondaryDist = Math.abs(dy);
    } else if (direction === "up") {
      isInDirection = dy < -4;
      primaryDist = -dy;
      secondaryDist = Math.abs(dx);
    } else if (direction === "down") {
      isInDirection = dy > 4;
      primaryDist = dy;
      secondaryDist = Math.abs(dx);
    }

    if (!isInDirection) continue;

    // For vertical navigation, prefer elements with horizontal overlap or close horizontal center.
    // For horizontal navigation, heavily penalize vertical drift so we stay on the same row.
    const secondaryWeight = direction === "left" || direction === "right" ? 4.5 : 1.4;
    const score = primaryDist + secondaryDist * secondaryWeight;

    if (score < bestScore) {
      bestScore = score;
      best = node;
    }
  }

  return best;
}

export function TvFocusProvider({
  children,
  onBack,
  onMediaAction,
}: {
  children: ReactNode;
  onBack?: (() => void) | undefined;
  onMediaAction?: ((action: TvMediaAction) => void) | undefined;
}) {
  const nodesRef = useRef<Map<string, FocusableNode>>(new Map());
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const focusedIdRef = useRef<string | null>(null);
  focusedIdRef.current = focusedId;

  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;
  const onMediaActionRef = useRef(onMediaAction);
  onMediaActionRef.current = onMediaAction;

  const setFocus = useCallback((id: string) => {
    const node = nodesRef.current.get(id);
    if (!node || node.disabled || !isElementVisible(node.element)) return;
    focusedIdRef.current = id;
    setFocusedId(id);
    try {
      node.element.focus({ preventScroll: true });
    } catch {
      node.element.focus();
    }
    scrollNodeIntoView(node.element, node.group);
    node.onFocus?.();
  }, []);

  const resetFocusToDefault = useCallback(() => {
    const all = Array.from(nodesRef.current.values()).filter(
      (n) => !n.disabled && isElementVisible(n.element),
    );
    if (all.length === 0) return;
    const preferred = all.find((n) => n.autoFocus) ?? all[0];
    if (preferred) {
      setFocus(preferred.id);
    }
  }, [setFocus]);

  const register = useCallback(
    (node: FocusableNode) => {
      nodesRef.current.set(node.id, node);
      if (node.autoFocus && !focusedIdRef.current && !node.disabled) {
        window.requestAnimationFrame(() => {
          if (!focusedIdRef.current && nodesRef.current.has(node.id)) {
            setFocus(node.id);
          }
        });
      }
    },
    [setFocus],
  );

  const unregister = useCallback(
    (id: string) => {
      nodesRef.current.delete(id);
      if (focusedIdRef.current === id) {
        focusedIdRef.current = null;
        setFocusedId(null);
        window.requestAnimationFrame(() => {
          if (!focusedIdRef.current) {
            resetFocusToDefault();
          }
        });
      }
    },
    [resetFocusToDefault],
  );

  const moveFocus = useCallback(
    (direction: TvDirection): boolean => {
      const currentId = focusedIdRef.current;
      const all = Array.from(nodesRef.current.values());
      const current = currentId ? nodesRef.current.get(currentId) : undefined;

      if (!current || !isElementVisible(current.element)) {
        resetFocusToDefault();
        return true;
      }

      const next = pickBestCandidate(current, all, direction);
      if (next) {
        setFocus(next.id);
        return true;
      }
      return false;
    },
    [resetFocusToDefault, setFocus],
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Allow Back/Escape even if inside something, except Backspace inside text input
      if (isBackKey(e)) {
        e.preventDefault();
        onBackRef.current?.();
        return;
      }

      const mediaAction = getMediaActionFromKey(e);
      if (mediaAction) {
        e.preventDefault();
        onMediaActionRef.current?.(mediaAction);
        return;
      }

      const dir = getDirectionFromKey(e);
      if (dir) {
        e.preventDefault();
        moveFocus(dir);
        return;
      }

      if (isOkKey(e)) {
        const currentId = focusedIdRef.current;
        const current = currentId ? nodesRef.current.get(currentId) : undefined;
        if (current && !current.disabled) {
          e.preventDefault();
          if (current.onSelect) {
            current.onSelect();
          } else {
            current.element.click();
          }
        } else {
          resetFocusToDefault();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [moveFocus, resetFocusToDefault]);

  // Recover focus if focusedId points to a detached node after navigation
  useEffect(() => {
    const timer = window.setInterval(() => {
      const currentId = focusedIdRef.current;
      if (!currentId) {
        resetFocusToDefault();
        return;
      }
      const node = nodesRef.current.get(currentId);
      if (!node || !isElementVisible(node.element)) {
        resetFocusToDefault();
      }
    }, 350);
    return () => window.clearInterval(timer);
  }, [resetFocusToDefault]);

  const value = useMemo(
    () => ({
      focusedId,
      setFocus,
      register,
      unregister,
      moveFocus,
      resetFocusToDefault,
    }),
    [focusedId, setFocus, register, unregister, moveFocus, resetFocusToDefault],
  );

  return <TvFocusContext.Provider value={value}>{children}</TvFocusContext.Provider>;
}

export function useTvFocusContext() {
  const ctx = useContext(TvFocusContext);
  if (!ctx) {
    throw new Error("useTvFocusContext must be used inside TvFocusProvider");
  }
  return ctx;
}

export function useTvFocusable<T extends HTMLElement = HTMLButtonElement>(options: {
  id: string;
  group?: string | undefined;
  rowGroup?: string | undefined;
  autoFocus?: boolean | undefined;
  disabled?: boolean | undefined;
  onSelect?: (() => void) | undefined;
  onFocus?: (() => void) | undefined;
}) {
  const { id, group, rowGroup, autoFocus, disabled, onSelect, onFocus } = options;
  const { focusedId, setFocus, register, unregister } = useTvFocusContext();
  const ref = useRef<T | null>(null);

  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const onFocusRef = useRef(onFocus);
  onFocusRef.current = onFocus;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    register({
      id,
      element: el,
      group,
      rowGroup,
      autoFocus,
      disabled,
      onSelect: () => onSelectRef.current?.(),
      onFocus: () => onFocusRef.current?.(),
    });
    return () => unregister(id);
  }, [id, group, rowGroup, autoFocus, disabled, register, unregister]);

  const isFocused = focusedId === id;

  const focusProps = {
    tabIndex: disabled ? -1 : 0,
    "data-tv-id": id,
    "data-tv-focused": isFocused ? "true" : "false",
    onMouseEnter: () => {
      if (!disabled) setFocus(id);
    },
    onClick: () => {
      if (!disabled) {
        setFocus(id);
        onSelectRef.current?.();
      }
    },
  };

  return { ref, isFocused, focusProps, setFocus };
}
