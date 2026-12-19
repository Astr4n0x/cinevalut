/**
 * LG webOS 5.0 TV remote key codes and input normalization.
 * Supports standard keyboard arrows/Enter/Escape as well as webOS hardware keys.
 */

export const TV_KEYS = {
  LEFT: 37,
  UP: 38,
  RIGHT: 39,
  DOWN: 40,
  OK: 13,
  BACK_WEBOS: 461,
  ESCAPE: 27,
  BACKSPACE: 8,
  PLAY: 415,
  PAUSE: 19,
  STOP: 413,
  REWIND: 412,
  FAST_FORWARD: 417,
  RED: 403,
  GREEN: 404,
  YELLOW: 405,
  BLUE: 406,
  INFO: 457,
} as const;

export type TvDirection = "left" | "up" | "right" | "down";

export function getDirectionFromKey(e: KeyboardEvent): TvDirection | null {
  switch (e.keyCode) {
    case TV_KEYS.LEFT:
      return "left";
    case TV_KEYS.UP:
      return "up";
    case TV_KEYS.RIGHT:
      return "right";
    case TV_KEYS.DOWN:
      return "down";
    default:
      break;
  }
  switch (e.key) {
    case "ArrowLeft":
      return "left";
    case "ArrowUp":
      return "up";
    case "ArrowRight":
      return "right";
    case "ArrowDown":
      return "down";
    default:
      return null;
  }
}

export function isOkKey(e: KeyboardEvent): boolean {
  return e.keyCode === TV_KEYS.OK || e.key === "Enter";
}

export function isBackKey(e: KeyboardEvent): boolean {
  return (
    e.keyCode === TV_KEYS.BACK_WEBOS ||
    e.keyCode === TV_KEYS.ESCAPE ||
    e.key === "Escape" ||
    e.key === "GoBack" ||
    e.key === "BrowserBack"
  );
}

export type TvMediaAction = "play" | "pause" | "stop" | "rewind" | "fast_forward" | "info";

export function getMediaActionFromKey(e: KeyboardEvent): TvMediaAction | null {
  switch (e.keyCode) {
    case TV_KEYS.PLAY:
      return "play";
    case TV_KEYS.PAUSE:
      return "pause";
    case TV_KEYS.STOP:
      return "stop";
    case TV_KEYS.REWIND:
      return "rewind";
    case TV_KEYS.FAST_FORWARD:
      return "fast_forward";
    case TV_KEYS.INFO:
      return "info";
    default:
      return null;
  }
}
