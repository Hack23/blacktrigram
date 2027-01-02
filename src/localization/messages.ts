/**
 * Bilingual message catalog
 *
 * The single source of truth for every user-facing string rendered by the
 * Training and Combat HUDs (desktop and mobile), their overlays, control
 * hints and feedback signs. Each entry pairs Hangul with its English
 * translation; the `t()` accessor in `t.ts` formats them for display.
 *
 * Keys are grouped by feature area using dot notation. Strings that contain
 * dynamic values use `{token}` placeholders which `t()` substitutes via the
 * optional `vars` argument.
 *
 * @module localization/messages
 * @category Localization
 * @korean 메시지 каталог
 */

import type { BilingualMap } from "./types";

/**
 * Canonical HUD / UI messages.
 *
 * @remarks
 * Every `korean` value must contain Hangul and every `english` value must
 * contain Latin letters — this invariant is enforced by the catalog integrity
 * test in `src/localization/__tests__/localization.test.ts`.
 */
export const HUD_MESSAGES: BilingualMap = {
  // ─── Shared / common ───────────────────────────────────────────────
  "common.close": { korean: "닫기", english: "Close" },
  "common.cancel": { korean: "취소", english: "Cancel" },
  "common.confirm": { korean: "확인", english: "Confirm" },
  "common.menu": { korean: "메뉴", english: "Menu" },
  "common.settings": { korean: "설정", english: "Settings" },
  "common.controls": { korean: "조작법", english: "Controls" },
  "common.pause": { korean: "일시정지", english: "Pause" },
  "common.resume": { korean: "계속", english: "Resume" },
  "common.restart": { korean: "재시작", english: "Restart" },
  "common.returnToMenu": { korean: "메인 메뉴", english: "Main Menu" },
  "common.player": { korean: "선수", english: "Player" },
  "common.valueOutOf": {
    korean: "{current} / {max}",
    english: "{current} out of {max}",
  },

  // ─── Combat screen ─────────────────────────────────────────────────
  "combat.title": { korean: "전투", english: "Combat" },
  "combat.round": { korean: "라운드", english: "Round" },
  "combat.player1": { korean: "선수 1", english: "Player 1" },
  "combat.player2": { korean: "선수 2", english: "Player 2" },
  "combat.combo": { korean: "연속 타격!", english: "HIT COMBO!" },
  "combat.comboGreat": { korean: "훌륭합니다!", english: "Great!" },
  "combat.comboAmazing": { korean: "놀라운 연속 공격!", english: "Amazing!" },
  "combat.comboLegendary": { korean: "전설적인 공격!", english: "Legendary!" },
  "combat.comboGodlike": { korean: "신의 일격!", english: "GODLIKE!" },
  "combat.counterOpportunity": { korean: "반격 기회", english: "Counter Opportunity" },
  "combat.roundStarting": {
    korean: "라운드 {round} 시작 중",
    english: "Round {round} starting",
  },
  "combat.playerHealthAria": {
    korean: "선수 {player} 체력",
    english: "Player {player} health",
  },
  "combat.playerStaminaAria": {
    korean: "선수 {player} 기력",
    english: "Player {player} stamina",
  },
  "combat.health": { korean: "체력", english: "Health" },
  "combat.stamina": { korean: "기력", english: "Stamina" },
  "combat.combatReadiness": {
    korean: "전투 준비도",
    english: "Combat Readiness",
  },
  "combat.roundScore": { korean: "라운드 스코어", english: "Round score" },
  "combat.vitalOverlayAria": {
    korean: "급소 오버레이",
    english: "Vital point overlay",
  },
  "combat.vitalTargets": { korean: "급소", english: "Targets" },

  // Round status flash messages
  "roundStatus.start": { korean: "라운드 시작!", english: "Round Start!" },
  "roundStatus.fight": { korean: "전투!", english: "Fight!" },
  "roundStatus.end": { korean: "라운드 종료", english: "Round End" },
  "roundStatus.ko": { korean: "K.O. 제압!", english: "Knockout (K.O.!)" },

  // Keyboard hints overlay
  "keyboardHints.ariaLabel": {
    korean: "키보드 조작 힌트",
    english: "Keyboard control hints",
  },
  "keyboardHints.description": {
    korean: "전투 키보드 조작법. F1을 눌러 표시와 해제를 번갈아 합니다.",
    english: "Keyboard controls for combat. Press F1 to toggle this overlay.",
  },
  "keyboardHints.stancesSection": {
    korean: "팔괘 자세 (1-8)",
    english: "Trigram Stances (1-8)",
  },
  "keyboardHints.attack": { korean: "공격", english: "Attack" },
  "keyboardHints.block": { korean: "방어", english: "Block" },
  "keyboardHints.vitalPoints": {
    korean: "급소 표시 열기/닫기",
    english: "Toggle vital points overlay",
  },
  "keyboardHints.move": { korean: "이동", english: "Move" },
  "keyboardHints.techniquesSection": {
    korean: "기술",
    english: "Techniques",
  },
  "keyboardHints.executeTechniques": {
    korean: "기술 실행",
    english: "Execute techniques",
  },
  "keyboardHints.footworkSection": {
    korean: "보법",
    english: "Advanced Footwork",
  },
  "keyboardHints.tacticalStep": {
    korean: "전술보법 (30cm)",
    english: "Tactical steps (30cm)",
  },
  "keyboardHints.footworkPatterns": {
    korean: "보법 패턴",
    english: "Footwork patterns",
  },
  "keyboardHints.pivotRotation": {
    korean: "축족회전",
    english: "Pivot rotation",
  },
  "keyboardHints.shuffleStep": {
    korean: "섞음보",
    english: "Shuffle step",
  },
  "keyboardHints.switchLeadFoot": {
    korean: "선발 바꾸기",
    english: "Switch front foot",
  },
  "keyboardHints.toggleHint": {
    korean: "F1 눌러 표시/해제 • ESC/M로 일시정지",
    english: "Press F1 to toggle • ESC/M for pause",
  },

  // Difficulty
  "difficulty.aiLabel": { korean: "AI 난이도", english: "AI Difficulty" },
  "difficulty.label": { korean: "난이도", english: "Difficulty" },
  "difficulty.adjust": { korean: "난이도 조절", english: "Adjust difficulty" },
  "difficulty.selectAria": { korean: "난이도 선택", english: "Select Difficulty" },

  // Input buffer
  "inputBuffer.title": { korean: "입력 대기열", english: "Input Queue" },

  // Audio / settings
  "audio.sfxVolume": { korean: "효과음", english: "SFX Volume" },
  "audio.musicVolume": { korean: "음악", english: "Music Volume" },
  "audio.muteAll": { korean: "음소거", english: "Mute All" },
  "audio.sfxVolumeAria": {
    korean: "효과음 음량",
    english: "Sound effects volume",
  },
  "audio.musicVolumeAria": {
    korean: "음악 음량",
    english: "Music volume",
  },
  "audio.muteAria": { korean: "음소거", english: "Mute audio" },
  "audio.unmuteAria": { korean: "음소거 해제", english: "Unmute audio" },
  "settings.closeAria": {
    korean: "설정 닫기",
    english: "Close settings dialog",
  },

  // Match feedback
  "match.countdownAria": {
    korean: "경기 카운트다운 진행 중",
    english: "Match countdown in progress",
  },
  "match.skipCountdownAria": {
    korean: "카운트다운 건너뛰기",
    english: "Skip countdown",
  },

  // ─── Training screen ──────────────────────────────────────────────
  "training.start": { korean: "시작", english: "Start" },
  "training.stop": { korean: "중지", english: "Stop" },
  "training.active": { korean: "훈련 진행중", english: "Training Active" },
  "training.idle": { korean: "훈련 대기", english: "Training Stopped" },
  "training.autoRestart": {
    korean: "모드 변경시 자동 재시작",
    english: "Auto-restarts on mode change",
  },
  "common.selected": { korean: "선택됨", english: "Selected" },
  "training.anatomy": { korean: "해부", english: "Anatomy" },
  "training.vitalPoints": { korean: "급소", english: "Vital" },
  "training.setup": { korean: "설정", english: "Setup" },
  "training.menu": { korean: "메뉴", english: "Menu" },
  "training.setupTitle": { korean: "훈련 설정", english: "Training Setup" },
  "training.setupCloseAria": { korean: "설정 닫기", english: "Close setup" },
  "training.setupTabsAria": { korean: "훈련 설정 탭", english: "Setup tabs" },
  "training.archetypeSelectAria": {
    korean: "훈련 원형 선택",
    english: "Training archetype",
  },
  "training.archetypeHint": {
    korean: "원형을 바꾸면 도장 테마와 기술 세트가 함께 바뀝니다.",
    english: "Changing the archetype swaps the dojang theme and the technique set.",
  },
  "training.audioLabel": { korean: "음량", english: "Audio" },
  "vitalPoint.regionAll": { korean: "전체", english: "All Regions" },
  "vitalPoint.regionHead": { korean: "머리", english: "Head" },
  "vitalPoint.regionTorso": { korean: "몸통", english: "Torso" },
  "vitalPoint.regionArms": { korean: "팔", english: "Arms" },
  "vitalPoint.regionLegs": { korean: "다리", english: "Legs" },
  "vitalPoint.displayOptions": { korean: "표시 옵션", english: "Display Options" },
  "vitalPoint.showLabels": { korean: "라벨 표시", english: "Show Labels" },
  "vitalPoint.animations": { korean: "애니메이션", english: "Animations" },
  "vitalPoint.search": { korean: "검색", english: "Search" },
  "vitalPoint.resetFilters": { korean: "필터 초기화", english: "Reset Filters" },
  "vitalPoint.scale": { korean: "크기", english: "Scale" },
  "training.dummy": { korean: "더미", english: "Dummy" },
  "training.mode": { korean: "모드", english: "Mode" },
  "training.archetype": { korean: "원형", english: "Archetype" },
  "training.hits": { korean: "명중", english: "Hits" },
  "training.combo": { korean: "콤보", english: "Combo" },
  "training.accuracy": { korean: "정확", english: "Accuracy" },
  "training.sessionTime": { korean: "시간", english: "Time" },
  "training.distance": { korean: "거리", english: "Distance" },
  "training.distanceTooltip": {
    korean: "거리 {distance}m · 리치 {reach}m",
    english: "Distance / reach",
  },
  "training.selectArchetypeAria": {
    korean: "원형 선택",
    english: "Select archetype",
  },

  // ─── Player HUD ────────────────────────────────────────────────────
  "stance.changedAria": {
    korean: "자세 변경: {name}",
    english: "Stance changed to {name}",
  },
  "player.lateralityLeft": {
    korean: "왼발서기",
    english: "Left stance",
  },
  "player.lateralityRight": {
    korean: "오른발서기",
    english: "Right stance",
  },

  // ─── Technique cards / bar ────────────────────────────────────────
  "technique.damage": { korean: "피해", english: "Damage" },
  "technique.cooldown": { korean: "대기시간", english: "Cooldown" },
  "technique.stance": { korean: "자세", english: "Stance" },
  "technique.reach": { korean: "사정거리", english: "Reach" },
  "technique.stamina": { korean: "기력", english: "Stamina" },
  "technique.ki": { korean: "기", english: "Ki" },

  // ─── Combat readiness tooltips ─────────────────────────────────────
  "readiness.body": { korean: "몸", english: "Body" },
  "readiness.tracked": { korean: "부분 추적", english: "tracked" },
  "readiness.aggregate": { korean: "통합", english: "aggregate" },
  "readiness.pain": { korean: "통증", english: "Pain" },
  "readiness.consciousness": { korean: "의식", english: "Consciousness" },
  "readiness.balance": { korean: "균형", english: "Balance" },

  // ─── Vital point overlay controls ─────────────────────────────────
  "search.clear": { korean: "검색 삭제", english: "Clear search" },
  "severity.minor": { korean: "경미", english: "Minor" },
  "severity.moderate": { korean: "중등", english: "Moderate" },
  "severity.major": { korean: "심중", english: "Major" },
  "severity.critical": { korean: "위급", english: "Critical" },
  "severity.lethal": { korean: "치명", english: "Lethal" },

  // ─── Splash / loading ──────────────────────────────────────────────
  "splash.dojang": {
    korean: "한국 무예 도장",
    english: "Korean Martial Arts Dojang",
  },
  "splash.audioNeeded": {
    korean: "소리 초기화에 사용자 상호작용이 필요합니다",
    english: "Audio initialization requires user interaction",
  },
  "splash.audioStartHint": {
    korean: "위 버튼을 눌러 소리를 켜고 게임을 시작하세요",
    english: "Click the button above to enable sound and start the game",
  },
  "splash.initializing": {
    korean: "오디오 초기화 및 게임 로딩 중",
    english: "Initializing audio and loading game",
  },
  "splash.ready": { korean: "시작 준비 완료", english: "Ready to start" },

  // ─── Debug overlay ─────────────────────────────────────────────────
  "debug.animationPerformance": {
    korean: "연산 성능",
    english: "Animation Performance",
  },
  "debug.target": { korean: "목표 (5ms 미만)", english: "(target: <5ms)" },
  "debug.objectPools": { korean: "오브젝트 풀 (가용)", english: "Object Pools (available)" },
  "debug.optimal": { korean: "최적", english: "OPTIMAL" },
  "debug.good": { korean: "양호", english: "GOOD" },
  "debug.needsOptimization": {
    korean: "최적화 필요",
    english: "NEEDS OPTIMIZATION",
  },

  // ─── Intro / menu screen ───────────────────────────────────────────
  "intro.archetypeGridAria": {
    korean: "원형 선택 그리드",
    english: "Archetype selection grid",
  },
  "intro.prevArchetypeAria": {
    korean: "이전 원형",
    english: "Previous archetype",
  },
  "intro.nextArchetypeAria": {
    korean: "다음 원형",
    english: "Next archetype",
  },

  // ─── Controls screen ───────────────────────────────────────────────
  "controls.categoryTabAria": {
    korean: "제어 범주 {name}",
    english: "Control category {name}",
  },
  "controls.tip": {
    korean: "💡 팁: 키는 WASD 주변에 배치되어 이동을 방해하지 않고 쉽게 접근할 수 있습니다. 원형마다 고유한 기술이 있습니다.",
    english: "💡 Tip: Keys positioned around WASD for easy access without interfering with movement. Each archetype has unique techniques.",
  },
} as const;

/**
 * Maps a {@link VitalPointSeverity}-style enum value to its bilingual label.
 * Exported separately from the string catalog because it is keyed by a runtime
 * enum rather than a static message key.
 */
export const SEVERITY_LABELS: Readonly<
  Record<string, { readonly korean: string; readonly english: string }>
> = {
  minor: HUD_MESSAGES["severity.minor"],
  moderate: HUD_MESSAGES["severity.moderate"],
  major: HUD_MESSAGES["severity.major"],
  critical: HUD_MESSAGES["severity.critical"],
  lethal: HUD_MESSAGES["severity.lethal"],
};
