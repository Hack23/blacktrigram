/**
 * Shared constants for event listener management
 * 이벤트 리스너 관리를 위한 공유 상수
 */

/**
 * Events that should automatically use passive listeners for performance
 * 성능을 위해 자동으로 패시브 리스너를 사용해야 하는 이벤트
 *
 * Passive listeners indicate to the browser that the event handler will not
 * call preventDefault(), allowing the browser to optimize scrolling performance.
 * 패시브 리스너는 이벤트 핸들러가 preventDefault()를 호출하지 않음을 브라우저에
 * 알려 브라우저가 스크롤 성능을 최적화할 수 있도록 합니다.
 *
 * This list is consumed by the event-listener audit script
 * (`scripts/audit-event-listeners.ts`) for static analysis.
 * 이 목록은 정적 분석을 위한 이벤트 리스너 감사 스크립트에서 사용됩니다.
 */
const PASSIVE_EVENT_TYPES = [
  "scroll",
  "wheel",
  "touchstart",
  "touchmove",
  "touchend",
  "touchcancel",
  "mousewheel",
] as const;

/**
 * Set of passive event types for efficient lookup
 * 효율적인 조회를 위한 패시브 이벤트 유형 세트
 */
export const PASSIVE_EVENTS = new Set<string>(PASSIVE_EVENT_TYPES);
