import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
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
  setFocus: (id: string) => void;
  register: (node: FocusableNode) => void;
  unregister: (id: string) => void;
  moveFocus: (direction: TvDirection) => boolean;
  resetFocusToDefault: () => void;
}

const TvFocusContext = createContext<TvFocusContextValue | null>(null);

function isElementVisible(el: HTMLElement): boolean {
  return el.isConnected && el.offsetWidth > 0 && el.offsetHeight > 0;
}

function findScrollableHorizontalParent(el: HTMLElement): HTMLElement | null {
  const p = el.parentElement;
  if (p && p.getAttribute("data-tv-row-scroll") === "true") {
    return p;
  }
  let parent = p;
  while (parent) {
    if (parent.getAttribute("data-tv-row-scroll") === "true") {
      return parent;
    }
    parent = parent.parentElement;
  }
  return null;
}

function scrollNodeIntoView(el: HTMLElement, group?: string) {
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

  if (group === "nav" || group === "hero") {
    if (window.scrollY !== 0) {
      window.scrollTo(0, 0);
    }
    return;
  }

  const rect = el.getBoundingClientRect();
  const vh = window.innerHeight || 1080;
  const topMargin = 110;
  const bottomMargin = 90;

  if (rect.top < topMargin) {
    window.scrollBy(0, rect.top - topMargin);
  } else if (rect.bottom > vh - bottomMargin) {
    window.scrollBy(0, rect.bottom - (vh - bottomMargin));
  }
}

function pickBestCandidate(
  current: FocusableNode,
  nodesMap: Map<string, FocusableNode>,
  direction: TvDirection,
): FocusableNode | null {
  const curRect = current.element.getBoundingClientRect();
  const curCx = curRect.left + curRect.width / 2;
  const curCy = curRect.top + curRect.height / 2;

  let best: FocusableNode | null = null;
  let bestScore = Infinity;

  const sameRowOnly = (direction === "left" || direction === "right") && Boolean(current.rowGroup);
  const secondaryWeight = direction === "left" || direction === "right" ? 4.5 : 1.4;

  const scan = (filterByRow: boolean) => {
    nodesMap.forEach((node) => {
      if (node.id === current.id || node.disabled) return;
      if (filterByRow && node.rowGroup !== current.rowGroup) return;
      if (!isElementVisible(node.element)) return;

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

      if (!isInDirection) return;

      const score = primaryDist + secondaryDist * secondaryWeight;
      if (score < bestScore) {
        bestScore = score;
        best = node;
      }
    });
  };

  scan(sameRowOnly);
  if (!best && sameRowOnly) {
    scan(false);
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
  const focusedIdRef = useRef<string | null>(null);

  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;
  const onMediaActionRef = useRef(onMediaAction);
  onMediaActionRef.current = onMediaAction;

  const setFocus = useCallback((id: string) => {
    const node = nodesRef.current.get(id);
    if (!node || node.disabled || !isElementVisible(node.element)) return;

    const prevId = focusedIdRef.current;
    if (prevId && prevId !== id) {
      const prevNode = nodesRef.current.get(prevId);
      if (prevNode) {
        prevNode.element.setAttribute("data-tv-focused", "false");
      }
    }

    focusedIdRef.current = id;
    node.element.setAttribute("data-tv-focused", "true");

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
      if (focusedIdRef.current === node.id) {
        node.element.setAttribute("data-tv-focused", "true");
      } else {
        node.element.setAttribute("data-tv-focused", "false");
      }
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
      const current = currentId ? nodesRef.current.get(currentId) : undefined;

      if (!current || !isElementVisible(current.element)) {
        resetFocusToDefault();
        return true;
      }

      const next = pickBestCandidate(current, nodesRef.current, direction);
      if (next) {
        setFocus(next.id);
        return true;
      }
      return false;
    },
    [resetFocusToDefault, setFocus],
  );

  useEffect(() => {
    let lastRepeatTime = 0;
    const handleKeyDown = (e: KeyboardEvent) => {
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
        if (e.repeat) {
          const now = Date.now();
          if (now - lastRepeatTime < 55) return;
          lastRepeatTime = now;
        }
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

  const value = useMemo(
    () => ({
      setFocus,
      register,
      unregister,
      moveFocus,
      resetFocusToDefault,
    }),
    [setFocus, register, unregister, moveFocus, resetFocusToDefault],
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
  const { setFocus, register, unregister } = useTvFocusContext();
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

  const focusProps = {
    tabIndex: disabled ? -1 : 0,
    "data-tv-id": id,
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

  return { ref, focusProps, setFocus };
}
