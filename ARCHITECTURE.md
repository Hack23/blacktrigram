# 🎮 Black Trigram (흑괘) – Technical Architecture (Q2 2026)

**Last Updated**: 2026-04-21  
**Architecture Version**: 2.1 (Production-Ready)  
**Product Version**: 0.7.32  
**Status**: Production-Ready (9.4/10) - Combat Realism 100% Complete (13/13 Systems)

---

## 📚 Architecture Documentation Map

| Document                                                              | Focus            | Description                                                                                                |
| --------------------------------------------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------- |
| **[🌐 System Context](#-system-context)**                             | C4 Model         | High-level view showing actors (Player, CDNs) and the entirely front-end application                       |
| **[🏢 Container View](#-container-view)**                             | C4 Model         | Frontend-only architecture: UI Layer, Game Logic, Three.js Renderer, Animation System, State Management    |
| **[🧩 Component View](#-component-view)**                             | C4 Model         | Detailed breakdown: Combat System, Trigram System (8 stances), Vital Point System (70 points), Skeletal Animation (28 bones) |
| **[🔧 File Structure](#-file-structure-q2-2026)**                     | Organization     | Q2 2026 project structure with systems/, components/, data/, types/ layout                                 |
| **[🔄 Combat Flow Sequence](#-combat-flow-sequence)**                 | Sequence Diagram | Input → Trigram → Vital Point → Damage → Three.js rendering with skeletal animation                        |
| **[🎬 Skeletal Animation](#-skeletal-animation-architecture)**        | Animation System | 28-bone hierarchy, 7 hand poses, muscle tension visualization                                              |
| **[⚡ Performance Architecture](#-performance-architecture-q1-2026)** | Performance      | Three.js optimization, 60fps targets, instancing, LOD, benchmarks                                          |
| **[📊 SWOT Analysis](#-swot-analysis)**                               | Strategy         | Q2 2026 status: Strengths (70/70 vital points, 100% combat realism), Weaknesses (niche market), Opportunities, Threats    |
| **[📈 Game Status Report](game-status.md)**                           | Current Progress | Comprehensive status (72.34% line coverage per docs/coverage/coverage-summary.json, 13/13 combat realism systems, 8/8 trigram stances) |
| **[🔮 Future Architecture](FUTURE_ARCHITECTURE.md)**                  | Roadmap          | Q2 2026+ evolution: Combat realism completion, VR/AR integration, advanced features                        |
| **[🎯 Core Game Concepts](#-core-game-concepts)**                     | Game Design      | Player archetypes (5), trigram system (8), resources & mechanics                                           |
| **[🏗️ Architecture Concepts](#-architecture-concepts)**               | Technical Design | Mindmap of system architecture layers and components                                                       |
| **[🔄 UX Flow](#-ux-flow)**                                           | User Experience  | User journey through screens and interactions                                                              |
| **[🔄 Combat Mechanics](#-combat-mechanics--data-relationships)**     | Game Mechanics   | Detailed combat system data flow and relationships                                                         |

---

## 🌐 System Context

```mermaid
%%{init: {'theme':'base', 'themeVariables': {'primaryColor':'#2979FF','primaryTextColor':'#fff','primaryBorderColor':'#0D47A1','lineColor':'#455A64','secondaryColor':'#4CAF50','tertiaryColor':'#FF9800','personBkg':'#1565C0','containerBkg':'#2979FF','componentBkg':'#4CAF50','person_bg':'#1565C0','container_bg':'#2979FF','component_bg':'#4CAF50'}}}%%
C4Context
    title System Context - Black Trigram (흑괘) Web Application (v0.7.32)

    Person(player, "🧑‍🤝‍🧑 Martial Arts Student", "Learns Korean vital point targeting with 70 anatomical points and 28-bone skeletal animation")
    Person(instructor, "🥋 Martial Arts Instructor", "Uses for teaching traditional Korean techniques and I Ching philosophy")
    
    System(blackTrigram, "🌐 Black Trigram (흑괘)", "Korean martial arts combat simulator with 70 vital points, 8 trigram stances, 28-bone skeletal animation, 60fps performance")
    
    System_Ext(cloudfront, "⚖️ AWS CloudFront CDN", "Global content delivery with 400+ edge locations, DDoS protection")
    System_Ext(s3Storage, "💾 AWS S3 Multi-Region", "Primary (us-east-1) + backup region storage with versioning")
    System_Ext(route53, "📡 AWS Route53", "DNS with DNSSEC, health checks, automatic DR failover")
    System_Ext(ghPages, "📄 GitHub Pages DR", "Disaster recovery hosting with independent infrastructure")
    System_Ext(culturalDB, "🏛️ Korean Cultural Database", "Authentic martial arts terminology, I Ching philosophy, TCM meridians")

    Rel(player, route53, "Resolves DNS", "DNS/DNSSEC")
    Rel(route53, cloudfront, "Primary route", "DNS")
    Rel(route53, ghPages, "DR failover", "DNS")
    Rel(player, blackTrigram, "Practices combat techniques", "HTTPS/TLS 1.3 via CloudFront CDN")
    Rel(instructor, blackTrigram, "Demonstrates vital points", "HTTPS/TLS 1.3 via CloudFront CDN")
    Rel(blackTrigram, culturalDB, "References authentic terminology", "HTTPS/JSON")

    UpdateLayoutConfig($c4ShapeInRow="2", $c4BoundaryInRow="1")
  ```

> **Legend (Q1 2026)**
>
> - 🧑‍🤝‍🧑 **Player**: End-user interacting with Black Trigram through desktop (60fps) or mobile (30-45fps) browser.
> - 🌐 **Black Trigram Web App**: Entirely front-end, built with React 19 + Three.js (TypeScript). All game logic, state, skeletal animation, & 3D rendering occur in-browser—no backend.
> - ⚖️ **CloudFront CDN**: AWS global CDN with 400+ edge locations, DDoS protection (AWS Shield Standard), TLS 1.3 encryption, and aggressive caching.
> - 💾 **S3 Multi-Region**: Primary storage in us-east-1 with server-side encryption (SSE-S3), versioning, and multi-region replication for redundancy.
> - 📡 **Route53**: AWS DNS service with DNSSEC, active health checks monitoring CloudFront, automatic failover to GitHub Pages DR.
> - 📄 **GitHub Pages DR**: Independent disaster recovery infrastructure, activated automatically via Route53 health checks when AWS unavailable.
> - 🥋 **Key Capabilities**: 70 vital points with Korean names (100% complete), 8 trigram stances, 28-bone skeletal animation system, 7 hand poses, muscle tension visualization, 8 body part health tracking, 60fps desktop performance.

---

## 🏢 Container View

```mermaid
%%{init: {'theme':'base', 'themeVariables': {'primaryColor':'#2979FF','primaryTextColor':'#fff','primaryBorderColor':'#0D47A1','lineColor':'#455A64','secondaryColor':'#4CAF50','tertiaryColor':'#FF9800','personBkg':'#1565C0','containerBkg':'#2979FF','componentBkg':'#4CAF50','person_bg':'#1565C0','container_bg':'#2979FF','component_bg':'#4CAF50'}}}%%
C4Container
    title Container View - Black Trigram Performance Architecture (Q1 2026)

    Person(user, "🧑‍🤝‍🧑 User", "Practices Korean martial arts")

    System_Boundary(browserApp, "🌐 Black Trigram Browser Application") {
        Container(ui, "🖥️ React UI Layer", "React 19 + TypeScript", "Korean-themed components, responsive design, Html overlays")
        Container(gameEngine, "⚙️ Game Logic Engine", "TypeScript Modules", "Combat calculations, trigram system (8 stances), vital points (70)")
        Container(renderer, "🎨 Three.js Renderer", "@react-three/fiber + drei", "60fps 3D graphics, skeletal animation (28 bones), particle systems")
        Container(audioEngine, "🎵 Audio Engine", "Web Audio API", "Damage-based sound feedback, Korean traditional + cyberpunk audio")
        Container(stateManager, "🗄️ State Manager", "Zustand + React Context", "Combat state, player archetypes (5), trigram stances")
        Container(animationSystem, "🎬 Animation System", "Skeletal Animation + Hand Poses", "28-bone system, muscle tension, 70 vital point mapping")
        Container(perfMonitor, "📈 Performance Monitor", "PerformanceOverlay3D", "60fps tracking, memory usage, optimization")
    }

    Rel(user, ui, "Interacts via input", "Touch/Mouse/Keyboard")
    Rel(ui, gameEngine, "Dispatches actions", "Function calls")
    Rel(gameEngine, renderer, "Updates visuals", "Three.js API")
    Rel(gameEngine, audioEngine, "Triggers sounds", "Web Audio API")
    Rel(gameEngine, stateManager, "Updates state", "Zustand actions")
    Rel(gameEngine, animationSystem, "Execute techniques", "Animation API")
    Rel(animationSystem, renderer, "Bone transforms", "Three.js Skeleton")
    Rel(perfMonitor, stateManager, "Reports metrics", "Performance data")

    UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="1")
```

> **Containers Overview**
>
> - **🖥️ UI Layer**:
>
>   - React 19 + TypeScript functional components.
>   - Screens: `CombatScreen3D`, `TrainingScreen3D`, `IntroScreen3D`, `ControlsScreen3D`, `PhilosophyScreen3D`.
>   - Common UI: Html overlays from `@react-three/drei` for HUD elements, health bars, stance indicators.
>   - Base modules: Korean-themed UI components with bilingual support (Korean | English).
>   - CSS: App.css, component-specific styling for overlays.
>
> - **⚙️ Game Logic Layer**:
>
>   - Under `src/systems/*`, `src/types/*`, `src/data/*`.
>   - **CombatSystem (`src/systems/CombatSystem.ts`)**: Orchestrates input → trigram → vital-point → damage → audio/visual.
>   - **TrigramSystem (`src/systems/trigram/*`):**
>
>     - `StanceManager.ts`: Tracks current stance, validates Ki/Stamina, handles transition cost.
>     - `TransitionCalculator.ts`: Computes validity of stance switches.
>     - `TrigramCalculator.ts`: Provides technique data & advantage multipliers.
>     - `KoreanCulture.ts`: Supplies I Ching lore, Korean labels/descriptions.
>
>   - **VitalPointSystem (`src/systems/vitalpoint/*`):**
>
>     - 70 vital points database with Korean names (백회혈, 인영, 명문, etc.)
>     - Enhanced anatomical zones with polygon-based hit detection.
>     - 5 severity levels (Lethal, Critical, Major, Moderate, Minor).
>     - 7 anatomical categories (Neurological, Skeletal, Joint, Organ, Muscular, Vascular, Respiratory).
>
>   - **AudioManager (`src/audio/*`):**
>
>     - `AudioAssetRegistry.ts`, `AudioManager.ts`, `AudioUtils.ts`: Load & play SFX/music via Web Audio API.
>     - Damage-based audio scaling (combat impact sounds scaled by effectiveness).
>
>   - **Animation System (`src/systems/animation/*`):**
>
>     - 28-bone skeletal system (PELVIS → SPINE (3) → NECK/HEAD (2) → ARMS (6 each) → LEGS (5 each)).
>     - Hand pose system (fist_vertical, fist_horizontal, open_hand_knife, etc.).
>     - Muscle tension visualization (0.0-1.0 mapped to bone visual intensity).
>
>   - **AI System (`src/systems/ai/*`):** Tactical combat behaviors, archetype-specific AI.
>
> - **🎨 Rendering Engine**:
>
>   - Three.js via `@react-three/fiber` (React renderer for Three.js).
>   - Manages 3D scene with WebGL rendering via `Canvas` component.
>   - Renders: Character 3D models with skeletal animation, environment, particles, and visual effects.
>   - UI overlays via `Html` component from `@react-three/drei` for HUD, health bars, Ki meters, stance indicators.
>   - Korean cyberpunk aesthetic with traditional 오방색 (Five Directional Colors).
>
> - **🎬 Animation System**:
>
>   - 28-bone skeletal hierarchy (`src/types/skeletal.ts`).
>   - Hand pose management (`src/types/hand-animation.ts`) for martial arts techniques.
>   - Muscle activation visualization (`src/types/muscle.ts`) with tension mapping.
>   - Technique animation (`src/types/technique.ts`) with keyframe interpolation.
>
> - **🗄️ State Management**:
>
>   - In-browser only (no backend). Uses **Zustand** (or React Context fallback) under hooks.
>   - Combat state: Health, stamina, Ki, current stance (8 trigrams), body part health (8 parts), consciousness levels.
>   - Player archetypes: 5 distinct fighter types (무사, 암살자, 해커, 정보요원, 조직폭력배).
>   - **No Persistence**: Refresh resets all state / progress.

---

## 🧩 Component View

```mermaid
%%{init: {'theme':'base', 'themeVariables': {'primaryColor':'#2979FF','primaryTextColor':'#fff','primaryBorderColor':'#0D47A1','lineColor':'#455A64','secondaryColor':'#4CAF50','tertiaryColor':'#FF9800','personBkg':'#1565C0','containerBkg':'#2979FF','componentBkg':'#4CAF50','person_bg':'#1565C0','container_bg':'#2979FF','component_bg':'#4CAF50'}}}%%
C4Component
    title Combat System Components - Korean Martial Arts Engine (Q1 2026)

    Container_Boundary(combatSystem, "⚙️ Combat System") {
        Component(combatController, "🥊 CombatController", "TypeScript", "Orchestrates combat interactions (CombatSystem.ts - 36KB)")
        Component(inputHandler, "🎮 InputHandler", "TypeScript", "Processes keyboard/mouse/touch input")
        Component(trigramEngine, "☯️ TrigramEngine", "TypeScript", "Manages 8 trigram stances and transitions")
        Component(vitalPointEngine, "🎯 VitalPointEngine", "TypeScript", "70 vital points with polygon hit detection (<0.01ms)")
        Component(damageCalculator, "💥 DamageCalculator", "TypeScript", "Base × trigram × vital point multipliers")
        Component(effectsProcessor, "✨ EffectsProcessor", "TypeScript", "Visual and audio effect coordination")
        Component(animationSystem, "🎬 AnimationSystem", "TypeScript", "28-bone skeletal animation + hand poses")
        Component(bodyPartHealth, "🩹 BodyPartHealth", "TypeScript", "8-part health tracking system")
        Component(painSystem, "🔥 PainResponseSystem", "TypeScript", "Pain accumulation and response (90% complete)")
        Component(consciousnessSystem, "💤 ConsciousnessSystem", "TypeScript", "4-level consciousness degradation (90% complete)")
    }

    Container_Boundary(dataLayer, "📊 Data Layer") {
        Component(koreanTerminology, "🇰🇷 KoreanTerminology", "JSON/TypeScript", "Bilingual Korean-English terms")
        Component(anatomyData, "🫀 AnatomyData", "JSON/TypeScript", "70 vital points (5 severity, 7 categories, 14 meridians)")
        Component(trigramData, "📊 TrigramData", "JSON/TypeScript", "8 I Ching trigrams + techniques")
        Component(audioAssets, "🎵 AudioAssets", "WebM/OGG", "Damage-scaled audio + Korean traditional")
        Component(archetypeData, "👤 ArchetypeData", "JSON/TypeScript", "5 player archetypes (무사, 암살자, 해커, 정보요원, 조직폭력배)")
        Component(skeletalData, "🦴 SkeletalData", "TypeScript", "28-bone hierarchy + 7 hand poses + muscle tension")
    }

    Container_Boundary(rendering, "🎨 Rendering Layer") {
        Component(threeScene, "⚔️ ThreeScene", "Three.js", "3D combat scene with WebGL 2.0 where available (WebGL 1 fallback)")
        Component(particleSystem, "✨ ParticleSystem", "Three.js Instances", "Ki energy, hit effects, impact particles (1000+)")
        Component(hudOverlay, "📊 HUDOverlay", "Html (drei)", "Health bars, stance indicators, damage numbers, combo counter")
        Component(skeletalRenderer, "🎭 SkeletalRenderer", "Three.js Skeleton", "28-bone character animation @ 60fps")
    }

    Rel(inputHandler, combatController, "Sends input events")
    Rel(combatController, trigramEngine, "Requests stance changes (8 stances)")
    Rel(combatController, vitalPointEngine, "Checks hit targets (70 points)")
    Rel(combatController, damageCalculator, "Calculates damage")
    Rel(combatController, bodyPartHealth, "Updates 8 body parts")
    Rel(combatController, painSystem, "Tracks pain accumulation")
    Rel(combatController, consciousnessSystem, "Manages consciousness levels")
    Rel(damageCalculator, effectsProcessor, "Triggers effects")
    Rel(effectsProcessor, animationSystem, "Execute technique animations")

    Rel(trigramEngine, trigramData, "Loads 8 stance data")
    Rel(vitalPointEngine, anatomyData, "References 70 vital points + meridians")
    Rel(combatController, koreanTerminology, "Gets Korean terms")
    Rel(effectsProcessor, audioAssets, "Plays damage-scaled sounds")
    Rel(animationSystem, skeletalData, "Loads bone hierarchy + hand poses")
    Rel(combatController, archetypeData, "Loads 5 archetype data")

    Rel(effectsProcessor, threeScene, "Updates 3D visuals")
    Rel(effectsProcessor, particleSystem, "Spawns particle effects")
    Rel(combatController, hudOverlay, "Updates HUD overlays")
    Rel(animationSystem, skeletalRenderer, "Updates bone transforms @ 60fps")

    UpdateLayoutConfig($c4ShapeInRow="4", $c4BoundaryInRow="1")
```

### 🧩 Component Implementation Status (Q2 2026)

#### Combat System (9.6/10 - Production-Ready)
- **Combat Realism**: 13/13 systems complete (100%)
  - ✅ **Body Part Health**: 100% (8 parts tracked with Korean/English labels)
  - ✅ **Vital Point Targeting**: 100% (70/70 points with TCM meridian mapping)
  - ✅ **Enhanced Anatomy**: 95% (polygon-based detection, 13 zones, <0.01ms)
  - ✅ **Visual Feedback**: 97% (damage numbers, hit effects, combo counter, limb exposure)
  - ✅ **Pain Response**: 100% (production-ready with comprehensive tests)
  - ✅ **Consciousness Levels**: 100% (production-ready, 4-level gradation)
  - ✅ **Breathing Disruption**: 95% (full CombatSystem integration with UI)
  - ✅ **Trauma Visualization**: 90% (per-player injury tracking)
  - ✅ **Balance/Vulnerability**: 70% (transitions refined)
  - ✅ **Combat Readiness HUD**: 85% (EndScreen integration complete)
  - ✅ **Injury-Based Movement**: 60% (dynamic speed modifiers)
  - ✅ **Bone Impact Audio**: 80% (anatomical region detection)
  - ✅ **Grappling System**: 95% (4 animation states, visual feedback, audio hooks)
  - ✅ **Limb Exposure/Counter-Attacks**: 100% (AI integration, visual indicators, 132 tests)

#### Vital Point System (9.5/10 - Excellent)
- 70/70 vital points with Korean names (100% complete)
- **4 regions**: Head (12), Torso (24), Arms (17), Legs (17)
- **5 severity levels**: Lethal (4), Critical (18), Major (28), Moderate (16), Minor (4)
- **7 categories**: Neurological (22), Skeletal (15), Joint (12), Organ (9), Muscular (7), Vascular (3), Respiratory (2)
- **14 TCM Meridians** mapped to vital points
- **127 Medical References** cited
- Visual overlay controls with filtering (severity, region, search)
- Comprehensive documentation in `docs/vital-points/`

#### Trigram System (10/10 - Complete)
- 8/8 stances fully functional with I Ching philosophy
- Korean cultural integration: ☰ 건 Geon, ☱ 태 Tae, ☲ 리 Li, ☳ 진 Jin, ☴ 손 Son, ☵ 감 Gam, ☶ 간 Gan, ☷ 곤 Gon
- Stance-specific techniques with trigram advantage matrix
- Transition cost calculation (Ki/Stamina)

#### Skeletal Animation System (8.5/10 - Production-Ready, Q1 2026)
- **28-bone hierarchy** with realistic human proportions
  - Core: PELVIS (root)
  - Spine: SPINE_LOWER, SPINE_MIDDLE, SPINE_UPPER (3 bones)
  - Head: NECK, HEAD (2 bones)
  - Arms: SHOULDER, UPPER_ARM, ELBOW, FOREARM, WRIST, HAND (6 bones each × 2 = 12 bones)
  - Legs: HIP, THIGH, KNEE, SHIN, FOOT (5 bones each × 2 = 10 bones)
- **7 hand poses** for martial arts techniques
  - fist_vertical (수직주먹) - Vertical punch
  - fist_horizontal (수평주먹) - Horizontal punch
  - open_hand_knife (수도) - Knife hand strike
  - spear_hand (관수) - Spear hand
  - grasping (잡기) - Grappling
  - open_palm (펴기) - Palm strike
  - relaxed (휴식) - Neutral/rest
- **Muscle tension visualization** (0.0-1.0 intensity mapping to bone visual intensity)
- **Technique animation** with keyframe interpolation for smooth 60fps playback
- Located in `src/systems/animation/`, `src/types/skeletal.ts`, `src/types/hand-animation.ts`, `src/types/muscle.ts`

#### Player Archetypes (10/10 - Complete)
- 5/5 archetypes balanced with distinct combat styles:
  - **무사 (Musa)** - Traditional Warrior: Honor-bound, balanced techniques
  - **암살자 (Amsalja)** - Shadow Assassin: Precision strikes, critical damage focus
  - **해커 (Hacker)** - Cyber Warrior: Tech-enhanced, digital disruption
  - **정보요원 (Jeongbo Yowon)** - Intelligence Operative: Analytical, tactical advantage
  - **조직폭력배 (Jojik Pokryeokbae)** - Organized Crime: Brutal efficiency, overwhelming force

## Enhanced Icon Categories

### 🖥️ UI Layer Icons

- **📱 App** - Mobile-first application root
- **🏮 IntroScreen** - Traditional Korean lantern for welcome
- **⚔️ CombatScreen** - Crossed swords for combat
- **🎯 TrainingScreen** - Target for practice mode
- **🎮 GameUI** - Game controller for interface
- **📊 CombatHUD** - Chart/dashboard for HUD
- **☯️ TrigramWheel** - Yin-yang for Korean philosophy
- **🏁 EndScreen** - Checkered flag for completion
- **🔘 BaseButton** - Button for reusable component
- **🇰🇷 KoreanText** - Korean flag for Korean text
- **⚏ BackgroundGrid** - Grid pattern for overlay

### ⚙️ Game Logic Icons

- **🥊 CombatSystem** - Boxing glove for combat orchestration
- **🔶 TrigramSystem** - Diamond for trigram system
- **🥋 StanceManager** - Martial arts uniform for stance
- **🔄 TransitionCalculator** - Refresh for transitions
- **🧮 TrigramCalculator** - Abacus for calculations
- **🏛️ KoreanCulture** - Classical building for culture
- **🎯 VitalPointSystem** - Bullseye for targeting
- **🫀 AnatomicalRegions** - Heart for anatomy
- **💥 HitDetection** - Explosion for collision
- **🩸 DamageCalculator** - Blood drop for damage
- **🎵 AudioManager** - Musical note for audio
- **🎹 DefaultSoundGenerator** - Piano for sound generation
- **🎲 VariantSelector** - Dice for randomization

### 📦 Asset Loader Icons

- **🖼️ TextureLoader** - Framed picture for textures
- **🎧 AudioLoader** - Headphones for audio assets
- **📋 TrigramDataLoader** - Clipboard for data
- **🧬 VitalPointsDataLoader** - DNA for anatomical data

### 🗄️ State Management Icons

- **🎮 useGameState** - Game controller for game state
- **🖱️ useUIState** - Computer mouse for UI state
- **👹 useEnemyState** - Ogre for enemy state

### 🎨 Rendering Engine Icons

- **🎭 ThreeScene** - Theater masks for 3D scene
- **👤 PlayerVisuals** - Bust silhouette for player
- **👺 EnemyVisuals** - Goblin for enemy
- **✨ ParticlesLayer** - Sparkles for effects
- **🌅 DojangBackground** - Sunrise for environment

---

## 🎮 Three.js 3D Rendering Architecture

Black Trigram uses Three.js for 3D rendering, achieving enhanced visual capabilities with authentic Korean martial arts theming and maintaining 60fps performance targets.

### 📦 Three.js Dependencies

The following Three.js packages are now installed and configured:

- **three@0.184.0** - Core Three.js 3D engine with WebGL rendering
- **@react-three/fiber@9.6.0** - React renderer for Three.js (declarative 3D in React)
- **@react-three/drei@10.7.7** - Useful helpers and abstractions (@react-three/fiber)
- **@types/three@0.184.0** - TypeScript type definitions for Three.js

### 🏗️ Architecture Integration

```mermaid
%%{init: {'theme':'base', 'themeVariables': {'primaryColor':'#2979FF','primaryTextColor':'#fff','primaryBorderColor':'#0D47A1','lineColor':'#00C853','secondaryColor':'#FFD600','tertiaryColor':'#FF3D00'}}}%%
graph TD
    subgraph "React 19 Application Layer"
        A[React Components]
        B[State Management - Zustand]
        C[Korean Theming - KOREAN_COLORS]
    end
    
    subgraph "Rendering Layer"
        D["@react-three/fiber Canvas"]
    end
    
    subgraph "Three.js 3D Scene"
        F[Scene Graph]
        G[Skinned Fighter Costumes]
        H[Vital Point Markers]
        I[Particle Systems]
        J[Korean-Themed Materials]
        K[Lighting Setup]
    end
    
    subgraph "UI Overlay Layer"
        L[Html Components]
        M[Combat HUD]
        N[Status Panels]
    end
    
    A --> D
    A --> E
    B --> A
    C --> A
    C --> J
    
    D --> F
    F --> G
    F --> H
    F --> I
    F --> J
    F --> K
    
    D --> L
    L --> M
    L --> N
    
    style D fill:#00ffff,stroke:#333,stroke-width:3px
    style F fill:#ffd700,stroke:#333,stroke-width:3px
    style J fill:#ff4444,stroke:#333,stroke-width:2px
    style L fill:#98fb98,stroke:#333,stroke-width:2px
```

### 📐 Rendering Pipeline

The [combat camera](src/components/screens/combat/helpers/CombatFighterCamera.tsx) frames both fighters from gameplay positions, while the [arena](src/components/shared/three/scene/CombatArena3D.tsx) provides a warm key light with cyan and red rims. Reduced-motion mode uses a fixed arena view.

The arena is a [rooftop dojang](src/components/shared/three/scene/rooftop/RooftopDojang3D.tsx) (옥상 지하도장): an underground fight club on a Seoul skyscraper, shared by Combat and Training. [Placement](src/components/shared/three/scene/rooftop/rooftopLayout.ts) is plain data in meters derived from the physical fight area, so the drawn boundary is the real one. Static parts are merged, repeated parts are instanced, and rain runs on the GPU. The wet floor mirrors the skyline and signs analytically instead of rendering the scene twice. The eight trigrams on the floor follow the Earlier Heaven order, and the trigram of the player's current stance lights up. [Device tiers](src/components/shared/three/scene/rooftop/arenaQuality.ts) set the visual budget; reduced motion stops rain, traffic, and flicker.

[SkeletalPlayer3D](src/components/shared/three/models/SkeletalPlayer3D.tsx) builds a [procedural costume](src/components/shared/three/models/fighterCostume.ts) for each of the five Korean cyberpunk archetypes, including Musa's (무사) Hanbok-inspired collar. One skinned mesh per fighter batches the clothing and details, with lower tessellation on mobile; a [sculpted head](src/components/shared/three/models/fighterHead.ts) on the same skeleton carries the photographic face of the character on the selection screen. All fighters share one [fabric atlas](src/components/shared/three/models/fighterAtlas.ts) (cloth, technical fabric, leather, armor, skin) that vertex colors tint. [useFighterAppearance](src/components/shared/three/models/useFighterAppearance.ts) streams these images through [useStreamedTexture](src/hooks/useStreamedTexture.ts), which the arena also uses and which shares one GPU texture between users; plain colors show until an image arrives, and mobile skips the relief maps. The same hook [paints injuries](src/components/shared/three/models/fighterInjuries.ts) into the vertex colors, so they follow the pose without extra draw calls. The 28-bone gameplay pose drives the mesh; the eight finger joints and boot height correction are render-only. The previous bone geometry remains available in skeleton debug mode.

[Training](src/components/screens/training/TrainingScreen3D.tsx) shares the Combat camera, arena, costume renderer, and clamped animation updater. [Practice actions](src/components/screens/training/hooks/useTrainingActions.ts) resolve one authored clip and snapshot its timing and reach per accepted attempt. The game animation clock scores the attempt once; the optional target overlay is for inspection and does not score clicks.

```mermaid
%%{init: {'theme':'base', 'themeVariables': {'primaryColor':'#2979FF','primaryTextColor':'#fff','primaryBorderColor':'#0D47A1','lineColor':'#455A64','secondaryColor':'#4CAF50','tertiaryColor':'#FF9800','actorBkg':'#1565C0','actorTextColor':'#fff','actorLineColor':'#455A64','signalColor':'#455A64','signalTextColor':'#fff','noteBkgColor':'#FFD600','noteTextColor':'#000','noteBorderColor':'#F57F17'}}}%%
sequenceDiagram
    participant React as React Component
    participant Canvas as @react-three/fiber Canvas
    participant Scene as Three.js Scene
    participant WebGL as WebGL Renderer
    participant Display as Browser Display
    
    React->>Canvas: Render 3D components
    Canvas->>Scene: Build scene graph
    Scene->>Scene: Apply Korean materials
    Scene->>Scene: Position characters
    Scene->>Scene: Update particles
    
    loop Animation Loop (60fps)
        Canvas->>Scene: useFrame hook
        Scene->>WebGL: Render scene
        WebGL->>Display: Draw to canvas
    end
    
    Note over React,Display: Html overlays render separately via React DOM
```

### 📁 File Structure

#### Current Implementation
- **src/components/test/**
  - `Hello3D.tsx` - Test component demonstrating Three.js setup
  - `Hello3D.test.tsx` - Unit tests for Three.js infrastructure
  - `Hello3D-demo.tsx` - Interactive demo with controls

#### Planned Structure
```
src/components/combat/
├── characters/
│   ├── CharacterModel3D.tsx           # Base 3D character model
│   ├── VitalPointMarkers3D.tsx        # 70 vital points in 3D
│   ├── StanceAnimation3D.tsx          # Eight trigram stances
│   └── DamageVisualization3D.tsx      # Blood and injury effects
├── particles/
│   ├── KiEnergyParticles3D.tsx        # Ki energy particle system
│   ├── HitEffects3D.tsx               # Impact effects and sparks
│   └── BloodSplatter3D.tsx            # Realistic blood effects
├── scene/
│   ├── CombatArena3D.tsx              # Lights and arena, combat and training
│   ├── ArenaPostProcessing.tsx        # Bloom, grain and vignette (desktop)
│   └── rooftop/                       # Rooftop dojang layout, geometry, materials
└── ui/
    ├── CombatHUDOverlayHtml.tsx       # Html UI over 3D scene
    ├── PlayerNameplate3D.tsx          # Player info in 3D space
    └── VitalPointTooltip3D.tsx        # Interactive tooltips
```

### 🔧 Configuration

**Vite Configuration (`vite.config.ts`):**
```typescript
export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    include: [
      // Three.js dependencies
      "three",
      "@react-three/fiber",
      "@react-three/drei",
      // Audio
      "howler",
    ],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'three-vendor': ['three', '@react-three/fiber', '@react-three/drei'],
        },
      },
    },
  },
});
```

**TypeScript Configuration (`tsconfig.json`):**
```json
{
  "compilerOptions": {
    "skipLibCheck": true,          // Handles Three.js type complexities
    "moduleResolution": "bundler",  // Optimized for Vite + Three.js
    "strict": true,                 // Strict type checking
    "jsx": "react-jsx",             // React 19 JSX transform
    "types": ["vite/client", "node"]
  }
}
```

**Test Setup (`src/test/setup.ts`):**
```typescript
// WebGL context mocking for Three.js tests
class MockWebGLRenderingContext {
  getExtension = vi.fn();
  getParameter = vi.fn();
  // ... full WebGL API mock
}

// ResizeObserver polyfill for @react-three/fiber
class MockResizeObserver {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}

global.ResizeObserver = MockResizeObserver;
```

### 🎨 Core Patterns

#### Pattern 1: Canvas Setup with Korean Theming

```typescript
import { Canvas } from "@react-three/fiber";
import { Environment, PerspectiveCamera } from "@react-three/drei";
import { KOREAN_COLORS } from "../../types/constants";
import * as THREE from "three";

export function CombatScene3D() {
  return (
    <Canvas
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      }}
      dpr={[1, 2]}
      shadows
      onCreated={({ gl, scene }) => {
        // Korean cyberpunk background
        gl.setClearColor(KOREAN_COLORS.UI_BACKGROUND_DARK, 1);
        scene.fog = new THREE.Fog(
          KOREAN_COLORS.UI_BACKGROUND_DARK,
          10,
          50
        );
      }}
    >
      {/* Korean-themed lighting */}
      <ambientLight intensity={0.4} color={KOREAN_COLORS.PRIMARY_CYAN} />
      <directionalLight
        position={[10, 10, 5]}
        intensity={1}
        castShadow
        color={KOREAN_COLORS.ACCENT_GOLD}
      />
      
      {/* Environment reflections */}
      <Environment preset="city" />
      
      {/* Camera */}
      <PerspectiveCamera makeDefault position={[0, 5, 10]} fov={75} />
      
      {/* Game content */}
      <CombatArena3D />
    </Canvas>
  );
}
```

#### Pattern 2: useFrame Animation Loop

```typescript
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";

export function AnimatedCharacter({ stance, health }) {
  const meshRef = useRef<THREE.Mesh>(null);
  
  // 60fps animation loop
  useFrame((state, delta) => {
    if (!meshRef.current) return;
    
    // Breathing animation
    const breathScale = Math.sin(state.clock.elapsedTime * 2) * 0.02 + 1;
    meshRef.current.scale.y = breathScale;
    
    // Stance-based rotation
    meshRef.current.rotation.y = getStanceRotation(stance);
  });
  
  return (
    <mesh ref={meshRef} castShadow receiveShadow>
      <capsuleGeometry args={[0.5, 1.5, 16, 32]} />
      <meshStandardMaterial color={getHealthColor(health)} />
    </mesh>
  );
}
```

#### Pattern 3: Html Overlays for UI

{% raw %}
```typescript
import { Html } from "@react-three/drei";

export function PlayerNameplate3D({ name, nameKorean, health }) {
  return (
    <Html position={[0, 2.5, 0]} center>
      <div style={{
        background: `${KOREAN_COLORS.UI_BACKGROUND_DARK}cc`,
        border: `2px solid ${KOREAN_COLORS.PRIMARY_CYAN}`,
        borderRadius: '8px',
        padding: '12px',
        fontFamily: 'Korean Font',
      }}>
        <div style={{ color: KOREAN_COLORS.ACCENT_GOLD }}>
          {nameKorean} | {name}
        </div>
        <HealthBar health={health} />
      </div>
    </Html>
  );
}
```
{% endraw %}

#### Pattern 4: Korean Materials and Lighting

```typescript
// Eight Trigram color mapping
const TRIGRAM_COLORS: Record<TrigramStance, number> = {
  geon: KOREAN_COLORS.CARDINAL_CENTER,  // ☰ Heaven - Yellow
  tae: KOREAN_COLORS.PRIMARY_CYAN,      // ☱ Lake - Cyan
  li: KOREAN_COLORS.CARDINAL_SOUTH,     // ☲ Fire - Red
  jin: KOREAN_COLORS.SECONDARY_YELLOW,  // ☳ Thunder - Yellow
  son: KOREAN_COLORS.CARDINAL_EAST,     // ☴ Wind - Green
  gam: KOREAN_COLORS.ACCENT_BLUE,       // ☵ Water - Blue
  gan: KOREAN_COLORS.UI_BACKGROUND_LIGHT, // ☶ Mountain - Gray
  gon: KOREAN_COLORS.UI_BACKGROUND_DARK,  // ☷ Earth - Dark
};

// Cardinal directions lighting (오방색)
export function CardinalLighting() {
  return (
    <>
      <pointLight position={[10, 0, 0]} color={KOREAN_COLORS.CARDINAL_EAST} />
      <pointLight position={[-10, 0, 0]} color={KOREAN_COLORS.CARDINAL_WEST} />
      <pointLight position={[0, 0, 10]} color={KOREAN_COLORS.CARDINAL_SOUTH} />
      <pointLight position={[0, 0, -10]} color={KOREAN_COLORS.CARDINAL_NORTH} />
      <pointLight position={[0, 10, 0]} color={KOREAN_COLORS.CARDINAL_CENTER} />
    </>
  );
}
```

### 📊 Performance Optimization

#### Bundle Size Management

| Asset | Size (Uncompressed) | Size (Gzipped) | Notes |
|-------|---------------------|----------------|-------|
| Three.js core | ~600KB | ~150KB | Tree-shaken imports |
| @react-three/fiber | ~100KB | ~30KB | React integration |
| @react-three/drei | ~200KB | ~60KB | Only imported helpers |
| **Total** | **~900KB** | **~240KB** | Lazy-loaded when needed |

#### Optimization Techniques

1. **Instancing for Particles**
```typescript
import { Instances, Instance } from '@react-three/drei';

<Instances limit={1000}>
  <sphereGeometry args={[0.1, 8, 8]} />
  <meshBasicMaterial color={KOREAN_COLORS.PRIMARY_CYAN} />
  {particles.map((p, i) => (
    <Instance key={i} position={p.position} scale={p.scale} />
  ))}
</Instances>
```

2. **LOD (Level of Detail)**
```typescript
import { Detailed } from '@react-three/drei';

<Detailed distances={[0, 10, 20]}>
  <HighDetailCharacter />
  <MediumDetailCharacter />
  <LowDetailCharacter />
</Detailed>
```

3. **Object Pooling**
```typescript
// Reuse objects instead of creating new ones
const particlePool = new ParticlePool(createParticle, resetParticle, 100);
```

### 🚀 Migration Strategy

#### Phase 1: Infrastructure Setup ✅ COMPLETE
- [x] Three.js dependencies installed
- [x] Test component created (`Hello3D`)
- [x] Korean theming verified
- [x] Build and test pipeline working

#### Phase 2: Particle Systems (In Progress)
- [ ] Migrate ki energy particles to Three.js `Instances`
- [ ] Create 3D blood splatter effects
- [ ] Implement impact sparks with lighting
- [ ] Performance validation (1000+ particles at 60fps)

#### Phase 3: Character Models ✅ COMPLETE
- [x] Create unified Player3D component (`Player3DUnified.tsx`)
- [x] Implement stance-based visual system (8 trigrams with color-coded auras)
- [x] Add health/stamina/Ki state indicators with Html overlays
- [x] Support all 5 player archetypes with visual differentiation
- [x] Integrate pain/balance/consciousness visualization
- [x] Add responsive scaling for mobile/desktop
- [x] Create conversion utilities for PlayerState integration
- [x] Integrate into CombatScreen3D (both players)
- [x] Integrate into TrainingScreen3D (trainee player)
- [x] Comprehensive test coverage (61 component + 29 integration tests)

**Key Components:**
- `src/components/three/Player3DUnified.tsx` - Main unified player visualization
- `src/components/three/PlayerStateIndicators.tsx` - Html overlay for stats
- `src/components/three/StanceAura.tsx` - Animated stance aura effects
- `src/utils/player3DHelpers.ts` - PlayerState conversion utilities
- `src/types/player-visual.ts` - TypeScript interfaces for player visuals

**Usage Example:**
```typescript
import { Player3DUnified } from '@/components/three';
import { convertPlayerStateToProps } from '@/utils/player3DHelpers';

// In CombatScreen3D or TrainingScreen3D:
<Player3DUnified
  {...convertPlayerStateToProps(
    playerState,
    [x, y, z],      // 3D position
    rotation,       // Y-axis rotation in radians
    {
      isMobile,
      facing: "right",
      showVitalPoints: true,
    }
  )}
/>
```

#### Phase 4: Combat Arena (Planned)
- [ ] Build 3D dojang environment
- [ ] Korean-themed lighting setup
- [ ] Shadow and reflection effects
- [ ] Environmental particles (dust, air)

#### Phase 5: UI Integration (Planned)
- [ ] Convert Combat HUD to Html overlays
- [ ] 3D-positioned player status panels
- [ ] Floating damage numbers
- [ ] Vital point targeting interface

#### Phase 6: Polish & Optimization (Planned)
- [ ] Post-processing effects (bloom, color grading)
- [ ] Advanced particle systems
- [ ] Mobile performance optimization
- [ ] Production deployment

### 🧪 Testing Strategy

#### Unit Tests
```typescript
// Test Three.js component imports and props
describe('CharacterModel3D', () => {
  it('should be defined and importable', () => {
    expect(CharacterModel3D).toBeDefined();
  });
  
  it('should accept Korean colors', () => {
    expect(typeof KOREAN_COLORS.PRIMARY_CYAN).toBe('number');
  });
});
```

#### E2E Tests
```typescript
// cypress/e2e/threejs-combat.cy.ts
describe('Three.js Combat Arena', () => {
  it('should render 3D scene without errors', () => {
    cy.visit('/combat');
    cy.get('canvas').should('exist');
    cy.wait(1000); // Allow scene to load
  });
  
  it('should maintain 60fps during combat', () => {
    // Use custom FPS counter to validate performance
  });
});
```

#### Manual Testing Checklist
- [ ] Visual quality on desktop (1920x1080)
- [ ] Visual quality on mobile (720p)
- [ ] 60fps sustained on desktop
- [ ] 55fps minimum on mobile
- [ ] Korean colors render correctly
- [ ] Html overlays positioned properly
- [ ] No WebGL errors in console
- [ ] Memory usage stays below 500MB (desktop)

### 🎬 Skeletal Animation Architecture

Black Trigram implements a comprehensive 28-bone skeletal system with hand poses and muscle tension visualization for authentic Korean martial arts movement.

#### Bone Hierarchy (28-Bone System)

```
PELVIS (root)
├── SPINE_LOWER
│   ├── SPINE_MID
│   │   └── SPINE_UPPER
│   │       ├── NECK
│   │       │   └── HEAD
│   │       ├── SHOULDER_L → UPPER_ARM_L → ELBOW_L → FOREARM_L → WRIST_L → HAND_L
│   │       └── SHOULDER_R → UPPER_ARM_R → ELBOW_R → FOREARM_R → WRIST_R → HAND_R
│   ├── HIP_L → THIGH_L → KNEE_L → SHIN_L → FOOT_L
│   └── HIP_R → THIGH_R → KNEE_R → SHIN_R → FOOT_R
```

**Total: 28 bones**
- 1 pelvis (root)
- 3 spine bones (lower, mid, upper)
- 2 head bones (neck, head)
- 12 arm bones (6 per arm: shoulder, upper_arm, elbow, forearm, wrist, hand)
- 10 leg bones (5 per leg: hip, thigh, knee, shin, foot)

**Implementation:** `src/types/skeletal.ts` - Complete bone hierarchy with TypeScript type definitions

#### Hand Pose System

**Seven Primary Hand Poses** (from `src/types/hand-animation.ts`):
- `fist` - Closed fist for punching - **주먹** (Jumeok)
- `knife_hand` - Knife-hand strike with rigid edge - **수도** (Sudo)
- `spear_hand` - Spear-hand thrust with pointed fingers - **관수** (Gwansu)
- `palm_heel` - Palm-heel strike with curled fingers - **장력** (Jangnyeok)
- `grappling` - Grappling hand for grabs - **잡기** (Japgi)
- `open` - Open hand neutral position - **펴기** (Pyeogi)
- `relaxed` - Relaxed natural hand for walking/idle - **휴식** (Hyusik)

**Implementation:** `src/types/hand-animation.ts` - Hand pose definitions and transitions

#### Muscle Tension Visualization

**Tension Mapping (0.0-1.0):**
- **High Tension (0.8-1.0)**: Bright red muscles - Active striking or blocking
- **Medium Tension (0.4-0.7)**: Orange muscles - Stance maintenance
- **Low Tension (0.0-0.3)**: Relaxed state - Recovery phase

**Visual Feedback:**
- Tension values mapped to bone visual intensity in real-time
- Color gradient from relaxed (dim) to maximum exertion (bright)
- Synchronized with technique execution and stance changes

**Implementation:** `src/types/muscle.ts` - Muscle activation system with tension tracking

#### Technique Animation System

**Keyframe Interpolation:**
- Start pose → Intermediate frames → Impact frame → Recovery
- 60fps smooth interpolation between keyframes
- Technique-specific timing (fast strikes, slow defensive movements)

**Integration with Combat:**
- Technique selection triggers skeletal animation sequence
- Hand pose changes synchronized with strike timing
- Muscle tension peaks at impact frame
- Animation completes before next input accepted

**Implementation:** 
- `src/types/technique.ts` - Technique type definitions with animation metadata
- `src/systems/animation/` - Animation system logic and keyframe management

#### Performance Considerations

**Optimization Strategies:**
- Bone transforms cached and reused when stance is stable
- Hand pose transitions use linear interpolation (LERP) for smooth 60fps
- Muscle tension updates only for visible characters
- Object pooling for animation state objects

**Memory Footprint:**
- 28 bones × 16 bytes (Matrix4) = 448 bytes per character
- Hand pose state: ~50 bytes per character
- Muscle tension map: ~112 bytes (8 muscle groups)
- **Total per character: ~610 bytes**

**Target Performance:**
- 2 characters (player + opponent): ~1220 bytes animation overhead
- Negligible impact on 60fps target (<1ms per frame)

### 🎯 Performance Targets (Q2 2026)

| Platform | Resolution | Target FPS | Achieved FPS | Particles | Memory | Status |
|----------|-----------|------------|--------------|-----------|--------|--------|
| **Desktop** | 1200x800 | 60fps | 60fps | 1000+ | 180MB | ✅ Met |
| **Tablet** | 1024x768 | 30fps | 55fps+ | 750+ | 150MB | ✅ Optimized |
| **Mobile** | 720p | 30fps | 55fps+ | 500+ | 150MB | ✅ Optimized |

**Overall Performance Rating**: 8.5/10 (60fps desktop maintained, mobile optimization complete 55fps+)

### 🚀 Three.js Optimization Techniques

#### 1. Instancing for Particles
Single draw call for 1000+ particles using `<Instances>` from @react-three/drei.

#### 2. LOD (Level of Detail)
Automatic polygon reduction for distant objects using `<Detailed>` component.

#### 3. Skeletal Animation Optimization
- 28 bones per character (vs thousands of vertices)
- Cached bone matrices for stable stances
- 7 predefined hand poses (no per-frame calculations)

#### 4. Object Pooling
Particle systems and hit effects use object pooling to reduce garbage collection.

#### 5. Texture Compression
WebP for UI textures (70-80% size reduction), faster loading times.

#### 6. Geometry Merging
Static environment objects merged into single mesh for reduced draw calls.

### 📊 Current Benchmarks (Q1 2026)

| Metric | Desktop | Mobile | Target |
|--------|---------|--------|--------|
| **FPS** | 60fps | 30-45fps | 60fps / 30fps |
| **Memory** | 180MB | 150MB | <200MB |
| **Load Time** | 2.5s | 3.5s | <3s / <5s |
| **Draw Calls** | 50-80 | 40-60 | <100 |
| **Triangles** | 50k-80k | 30k-50k | <100k |
| **Bundle Size** | 240KB (gzipped) | 240KB (gzipped) | <300KB |

### 🔬 Performance Monitoring

- **Custom performance overlay component** (`PerformanceOverlay3D`) for real-time FPS and frame-timing monitoring (no `stats.js` dependency)
- **Custom performance metrics** tracked in React/Three.js state and surfaced via `PerformanceOverlay3D`
- **Performance tests** in the Vitest suite validating `PerformanceOverlay3D` frame timing, overlay stability, and animation timing

### 📱 Mobile Performance Optimization (Q2 2026 Complete)

**Current Status:** 55fps+ on mobile (exceeded 30fps baseline target)

**Optimization Completed:**
1. Adaptive quality settings based on device capabilities
2. Simplified shaders for mobile-optimized materials
3. Reduced particle count (500 cap vs 1000 desktop)
4. LOD aggressive tuning for earlier low-detail transitions
5. Mobile R3F fixes and coordinate system corrections

### 📚 Documentation & Resources

#### Project Documentation
- **[ARCHITECTURE.md](./ARCHITECTURE.md)** - This document (architecture overview)
- **[FUTURE_ARCHITECTURE.md](./FUTURE_ARCHITECTURE.md)** - Roadmap and evolution planning
- **[game-status.md](./game-status.md)** - Current implementation status and metrics

#### External Resources
- **[Three.js Documentation](https://threejs.org/docs/)** - Official Three.js docs
- **[@react-three/fiber](https://docs.pmnd.rs/react-three-fiber/)** - React Three Fiber docs
- **[@react-three/drei](https://github.com/pmndrs/drei)** - Helper library
- **[Hack23/game](https://github.com/Hack23/game)** - Reference implementation

#### Learning Resources
- **Three.js Journey** - Comprehensive Three.js course
- **Discover three.js** - Free online book
- **React Three Fiber Examples** - Official example gallery

### ✅ Success Criteria

**Infrastructure:**
- [x] Three.js packages installed and configured
- [x] TypeScript support enabled
- [x] Korean theming integration verified
- [x] Build pipeline working
- [x] Test infrastructure set up

**Performance:**
- [ ] 60fps sustained on desktop at 1920x1080
- [ ] 55fps minimum on mobile at 720p
- [ ] 1000+ particles at 60fps (desktop)
- [ ] Memory usage <500MB (desktop)
- [ ] Bundle size <1MB gzipped

**Quality:**
- [ ] Korean cultural aesthetics maintained
- [ ] Smooth martial arts animations
- [ ] Realistic vital point visualization
- [ ] Immersive combat experience
- [ ] Bilingual UI (Korean | English)

**Documentation:**
- [x] Architecture documented
- [x] Migration guide created
- [x] Pattern library established
- [ ] API documentation updated
- [ ] Team training completed

---

## 🔧 File Structure (Q2 2026)

### Current Implementation Structure

```
src/
├── components/               # React + Three.js components
│   ├── screens/             # Main game screens
│   │   ├── combat/          # CombatScreen3D (production-ready)
│   │   ├── intro/           # IntroScreen with Korean aesthetics
│   │   ├── training/        # TrainingScreen for practice
│   │   └── controls/        # ControlsScreen documentation
│   ├── game/                # Game-specific components
│   ├── shared/              # Shared components across screens
│   │   ├── three/           # Three.js 3D components
│   │   │   ├── anatomy/     # BoneAttachedMuscles, SkeletalRig
│   │   │   └── effects/     # ParticleEffects, StanceAura
│   │   ├── mobile/          # Mobile touch controls
│   │   │   ├── *Pure.tsx    # Pure DOM components (outside Canvas)
│   │   │   └── *.tsx        # Three.js Html components (inside Canvas)
│   │   └── ui/              # UI components with Korean theming
│   └── dev/                 # Development and testing components
├── systems/                 # Core game logic systems
│   ├── trigram/             # 8-trigram stance system
│   │   ├── StanceManager.ts
│   │   ├── TransitionCalculator.ts
│   │   ├── TrigramCalculator.ts
│   │   └── KoreanCulture.ts
│   ├── vitalpoint/          # 70 anatomical vital points
│   │   ├── VitalPointSystem.ts
│   │   ├── EnhancedAnatomy.ts
│   │   └── HitDetection.ts
│   ├── CombatSystem.ts      # Main combat logic and orchestration (36,888 bytes ~36KB)
│   ├── EffectCalculator.ts  # Combat effect calculations
│   ├── PlayerEffectManager.ts # Player effect management
│   ├── combat/              # Combat subsystems
│   │   ├── PainResponseSystem.ts     # Pain response (90% complete, 37 tests)
│   │   ├── ConsciousnessSystem.ts    # Consciousness (90% complete, 36 tests)
│   │   ├── BalanceSystem.ts          # Balance and fall mechanics
│   │   └── CombatStateSystem.ts      # Combat state management
│   ├── animation/           # Skeletal animation system (Q1 2026)
│   │   ├── core/            # Core animation logic
│   │   │   ├── AnimationRegistry.ts      # Animation registration and lookup
│   │   │   └── AnimationStateMachine.ts  # Animation state transitions
│   │   ├── builders/        # Builders for animation data
│   │   │   └── HandPoses.ts           # 7 hand pose definitions
│   │   └── systems/         # Animation systems and orchestration
│   │       └── MuscleActivation.ts    # Muscle tension visualization
│   ├── bodypart/            # Body part health tracking (8 parts)
│   ├── physics/             # Physics simulation
│   ├── breathing/           # Breathing disruption system (75% complete)
│   └── ai/                  # AI combat logic
├── data/                    # Game data and constants
│   ├── techniques.ts        # 20 techniques (4 per archetype)
│   ├── archetypePhysicalAttributes.ts  # 5 player archetypes
│   └── archetypeClothing.ts # Clothing system per archetype
├── audio/                   # Audio system (87.38% line coverage)
│   ├── AudioProvider.tsx    # React context provider and useAudio hook
│   ├── AudioAssetRegistry.ts # Sound library and metadata
│   ├── AudioManager.ts      # Audio playback and routing
│   └── BoneImpactAudioMap.ts # Bone impact audio system (60% complete)
├── types/                   # TypeScript type definitions
│   ├── constants/           # Korean colors, fonts, animations
│   ├── skeletal.ts          # 28-bone skeletal system (Q1 2026)
│   ├── muscle.ts            # Muscle tension system (Q1 2026)
│   ├── hand-animation.ts    # 7 hand pose definitions (Q1 2026)
│   ├── technique.ts         # Technique type definitions
│   ├── player-visual.ts     # Player visual properties
│   ├── physics.ts           # Physics types
│   └── clothing.ts          # Clothing system types
├── utils/                   # Utility functions
│   ├── player3DHelpers.ts   # PlayerState conversion utilities
│   ├── combatHelpers.ts     # Combat utility functions
│   ├── threeObjectPool.ts   # Object pooling for performance
│   ├── clothingColors.ts    # Archetype clothing colors
│   └── performance/         # Performance monitoring utilities
└── hooks/                   # Custom React hooks
    └── useCombat.ts         # Combat-related hooks
```

### Key Implementation Files (Q2 2026)

**Combat Systems:**
- `src/systems/CombatSystem.ts` (36,888 bytes ~36KB) - Core combat logic with 13/13 realism systems
- `src/systems/VitalPointSystem.ts` (19,583 bytes ~20KB) - 70-point vital targeting (100% complete)
- `src/systems/TrigramSystem.ts` (12,843 bytes ~13KB) - 8-stance management with I Ching philosophy
- `src/systems/combat/PainResponseSystem.ts` - Pain response system (100% complete, production-ready)
- `src/systems/combat/ConsciousnessSystem.ts` - Consciousness levels (100% complete, 4-level gradation)
- `src/systems/breathing/BreathingDisruptionSystem.ts` - Breathing disruption (95% complete)

**Skeletal Animation (Q2 2026):**
- `src/types/skeletal.ts` (857 lines) - 28-bone hierarchy definitions, BoneName enum, SkeletalRig interface
- `src/types/muscle.ts` - Muscle tension visualization system (0.0-1.0 intensity mapping)
- `src/types/hand-animation.ts` - Hand pose system (7 primary poses: fist_vertical, fist_horizontal, open_hand_knife, spear_hand, grasping, open_palm, relaxed)
- `src/systems/animation/` - Animation system logic and keyframe management

**Player Archetypes:**
- `src/data/archetypePhysicalAttributes.ts` (20,875 bytes ~21KB) - Physical attributes for 5 archetypes
- `src/data/archetypeClothing.ts` (15,792 bytes ~16KB) - Clothing system per archetype
- `src/data/techniques.ts` (19,730 bytes ~20KB) - 20 martial arts techniques (4 per archetype)

**Three.js Components:**
- `src/components/shared/three/` - 3D rendering components (Player3DUnified, StanceAura, SkeletalRig)
- `src/components/screens/combat/` - CombatScreen3D implementation (production-ready, 41.71% line coverage per docs/coverage/coverage-summary.json)
- `src/utils/player3DHelpers.ts` - PlayerState to Three.js conversion utilities

**Audio System (88.08% Line Coverage):**
- `src/audio/AudioProvider.tsx` - React context provider and useAudio hook
- `src/audio/AudioAssetRegistry.ts` - Sound library with damage-scaled audio
- `src/audio/AudioManager.ts` - Audio playback with Web Audio API
- `src/audio/BoneImpactAudioMap.ts` - Bone impact audio system (60% complete)
- 88.08% line coverage across audio systems (843/957 lines, per docs/coverage/audio/index.html)

**Test Coverage (Q2 2026):**
- **Overall**: 72.34% line coverage (17,451 / 24,121 lines, 518 tests - Vitest unit + Cypress E2E, per docs/coverage/coverage-summary.json)
- **New Components**: 95% test coverage
- **Core Systems**: >85% test coverage
- **Audio System**: 88.08% line coverage (843/957 lines)
- **Combat Realism**: 518 tests passing (372 + 146 new)
- **Grappling/Limb Exposure**: 132 comprehensive tests

### Component Naming Conventions

**Mobile Component Pattern:**
- Components with `Pure` suffix are pure DOM components without Three.js dependencies
- Used for rendering outside Canvas context (e.g., `StanceWheelPure`, `GestureRecognizerPure`, `MobileControlsPure`)
- Components without `Pure` suffix use `Html` from `@react-three/drei` and must be inside Canvas
- Example: `StanceWheelPure.tsx` (position: fixed, z-index layering) vs `StanceWheel.tsx` (Html wrapper, Canvas-only)

**Rationale:**
- Mobile touch controls must work outside Canvas for reliable event handling
- Pure DOM components have no Three.js overhead and lighter bundle size
- Clear naming prevents R3F hook errors ("R3F hooks can only be used inside canvas component")


---

## 🔄 Combat Flow Sequence

```mermaid
%%{init: {'theme':'base', 'themeVariables': {'primaryColor':'#2979FF','primaryTextColor':'#fff','primaryBorderColor':'#0D47A1','lineColor':'#455A64','secondaryColor':'#4CAF50','tertiaryColor':'#FF9800','actorBkg':'#1565C0','actorTextColor':'#fff','actorLineColor':'#455A64','signalColor':'#455A64','signalTextColor':'#fff','noteBkgColor':'#FFD600','noteTextColor':'#000','noteBorderColor':'#F57F17'}}}%%
sequenceDiagram
    title 🔄 Combat Flow – Fully Frontend (Black Trigram Q1 2026)

    participant Player as "🧑‍🤝‍🧑 Player"
    participant InputSystem as "🎮 InputSystem"
    participant CombatEngine as "⚔️ Combat Engine"
    participant TrigramSystem as "🔶 Trigram System"
    participant VitalPointSystem as "🎯 VitalPoint System"
    participant AudioManager as "🎵 Audio Manager"
    participant StateStore as "🗄️ Zustand Store"
    participant ThreeScene as "🎨 Three.js Scene"

    Note over Player,ThreeScene: 🥋 Korean Martial Arts Real-Time Combat

    Player->>InputSystem: 🥋 Press stance key (e.g., '1' for 건/Geon)
    InputSystem->>CombatEngine: 🔃 Stance change request
    CombatEngine->>TrigramSystem: 🔁 Calculate transition (Current → Geon)
    TrigramSystem->>StateStore: ➖ Deduct Ki/Stamina
    TrigramSystem-->>CombatEngine: ✅ Transition result (Success/Fail)
    CombatEngine->>AudioManager: 🔊 Play stance change SFX
    CombatEngine->>ThreeScene: ✨ Update player aura visuals (StanceAura3D)

    Player->>InputSystem: ⚔️ Click to attack (Mouse click)
    InputSystem->>CombatEngine: 🎯 Attack command with screen coords
    CombatEngine->>TrigramSystem: 💡 Get current technique parameters
    CombatEngine->>VitalPointSystem: 🔍 Hit detection (polygon-based, <0.01ms)
    VitalPointSystem-->VitalPointSystem: 🎯 Compute precision vs 70 vital points
    VitalPointSystem-->>CombatEngine: ✅ Hit result (VitalPointData, Multiplier)
    CombatEngine->>CombatEngine: 🧮 Compute final damage (base × trigram_adv × vp_mult)
    CombatEngine->>StateStore: 🩸 Reduce enemy body part health (8 parts)
    CombatEngine->>AudioManager: 🔊 Play impact SFX (damage-scaled audio)
    CombatEngine->>ThreeScene: 💥 Render hit effects, damage numbers (HitEffects3D)
    CombatEngine->>StateStore: ⚡ Update combat state (pain, consciousness, balance)
    CombatEngine-->>ThreeScene: 👺 Trigger enemy reaction animation (SkeletalAnimation)
```
> - **AudioManager**: Web Audio API plays sound buffers loaded at runtime from the Audio CDN.
> - **Three.js Scene**: Via `@react-three/fiber` Canvas component, renders 3D characters, environment, effects, and UI overlays via Html.
> - **Zustand Store**: All shared state (player health, Ki, stance) resides in memory; React components subscribe.

---

## ⚡ Performance Architecture (Q1 2026)

### **Performance Targets**

| Platform | Resolution | Target FPS | Achieved FPS | Particles | Memory | Status |
|----------|-----------|------------|--------------|-----------|--------|--------|
| **High-end Desktop** | 1920x1080 | 60fps | 60fps | 1000+ | <500MB | ✅ Met |
| **Mid-range Desktop** | 1920x1080 | 60fps | 58-60fps | 750+ | <400MB | ✅ Good |
| **High-end Mobile** | 1290x2796 | 55fps | 55-60fps | 500+ | <350MB | ✅ Acceptable |
| **Mid-range Mobile** | 1080x2400 | 55fps | 50-55fps | 400+ | <300MB | ⚠️ Needs Optimization |

**Overall Performance Rating**: 8.0/10 (60fps maintained on desktop, mobile optimization ongoing)

### **Three.js-Specific Optimizations**

```mermaid
%%{init: {'theme':'base', 'themeVariables': {'primaryColor':'#2979FF','primaryTextColor':'#fff','primaryBorderColor':'#0D47A1','lineColor':'#00C853','secondaryColor':'#FFD600','tertiaryColor':'#FF3D00'}}}%%
graph TD
    subgraph PM["🔍 Performance Monitoring (Q1 2026)"]
      PerfMon["📈 Performance Monitor"]
      FPS["📊 FPS Tracking - PerformanceOverlay3D"]
      Memory["💾 Memory Usage - Chrome DevTools"]
      GC["🗑️ GC Observations - Three.js Object Disposal"]
      AssetTiming["⏱️ Asset Load Times - Three.js Models & Textures"]
      ThreeRenderer["🎨 Three.js Renderer Stats - Draw Calls"]
    end

    subgraph OT["🚀 Optimization Techniques (Three.js)"]
      OptEngine["⚙️ Optimization Engine"]
      Instancing["📦 Three.js Instancing - 1000+ Particles"]
      LOD["🎭 Level of Detail - Character Models"]
      ObjectPooling["🔄 Object Pooling - Three.js Objects"]
      GeometryReuse["🔺 Geometry Reuse - Shared Meshes"]
      CodeSplitting["📂 Dynamic import - Three.js Chunks"]
      AudioCompression["🎵 OGG/WebM Streaming - Web Audio API"]
      Debounce["⏳ Debounce/Throttle - useFrame Optimization"]
      Memoization["🧠 React.memo / useMemo - Component Optimization"]
      FrustumCulling["👁️ Frustum Culling - Auto Off-screen Culling"]
      MaterialReuse["🎨 Material Caching - Shared Materials"]
    end

    subgraph FS["🛡️ Fallback Systems"]
      FallbackMgr["⚠️ Fallback Manager"]
      LowQualityMode["📉 Reduced Polygon Count"]
      ReducedEffects["❌ Disable Shadows & Post-Processing"]
      ProceduralAudio["🎹 Procedural SFX Fallback"]
      WebGLFallback["🖼️ Fallback to WebGL 1.0"]
    end

    PerfMon --> FPS
    PerfMon --> Memory
    PerfMon --> GC
    PerfMon --> AssetTiming
    PerfMon --> ThreeRenderer

    OptEngine --> Instancing
    OptEngine --> LOD
    OptEngine --> ObjectPooling
    OptEngine --> GeometryReuse
    OptEngine --> CodeSplitting
    OptEngine --> AudioCompression
    OptEngine --> Debounce
    OptEngine --> Memoization
    OptEngine --> FrustumCulling
    OptEngine --> MaterialReuse

    FallbackMgr --> LowQualityMode
    FallbackMgr --> ReducedEffects
    FallbackMgr --> ProceduralAudio
    FallbackMgr --> WebGLFallback

    PM -.-> OT
    OT -.-> FS

    classDef perfMon fill:#4ecdc4,stroke:#333,stroke-width:2px,color:#000
    classDef optTech fill:#45b7d1,stroke:#333,stroke-width:2px,color:#000
    classDef fallback fill:#f9ca24,stroke:#333,stroke-width:2px,color:#000

    class PerfMon,FPS,Memory,GC,AssetTiming,ThreeRenderer perfMon
    class OptEngine,Instancing,LOD,ObjectPooling,GeometryReuse,CodeSplitting,AudioCompression,Debounce,Memoization,FrustumCulling,MaterialReuse optTech
    class FallbackMgr,LowQualityMode,ReducedEffects,ProceduralAudio,WebGLFallback fallback
```

### **Performance Monitoring (Q1 2026)**

- **📈 FPS Tracking**: PerformanceOverlay3D custom monitor component (`src/utils/performance/PerformanceOverlay3D.tsx`)
- **💾 Memory Usage**: Chrome DevTools memory profiling + custom Three.js object tracking
- **🗑️ GC Observations**: Monitor Three.js object disposal (geometries, materials, textures) to prevent memory leaks
- **⏱️ Asset Timing**: Three.js loading manager for 3D models, textures, and audio asset timing
- **🎨 Renderer Stats**: Track draw calls, triangles rendered, and shader compile time

### **Three.js Optimization Techniques**

1. **📦 Three.js Instancing** (Implementation: `src/utils/threeObjectPool.ts`)

   - Use `THREE.InstancedMesh` for particle systems (1000+ particles at 60fps)
   - Batch hit effects, ki energy particles using instancing
   - Reduces draw calls from 1000+ to 1 per particle type

2. **🎭 Level of Detail (LOD)** (Planned for Phase 4)

   - High-detail character models at close range (28-bone skeletal system)
   - Medium-detail models at medium distance (simplified bone hierarchy)
   - Low-detail models at far distance (capsule geometry)
   - `@react-three/drei` `<Detailed>` component for automatic LOD switching

3. **🔄 Object Pooling** (Implementation: `src/utils/threeObjectPool.ts`)

   - Pre-allocate Three.js objects (meshes, materials, geometries)
   - Recycle particle objects instead of creating/destroying
   - Pool damage numbers, hit effects, and temporary visual elements
   - **Result**: Reduced GC pressure, stable 60fps

4. **🔺 Geometry Reuse**

   - Shared geometries for identical shapes (capsules for characters, spheres for particles)
   - Single geometry instance referenced by multiple meshes
   - Dispose only when last reference removed

5. **🎨 Material Caching**

   - Pre-create materials with Korean colors (`KOREAN_COLORS.PRIMARY_CYAN`, etc.)
   - Reuse materials across multiple meshes
   - Update material properties (color, emissive) instead of creating new materials

6. **🗑️ Three.js Resource Disposal** (자원 정리 | Resource Cleanup)

   **Critical for Memory Management**: All Three.js GPU resources (geometries, materials, textures) must be explicitly disposed when no longer needed. Failure to dispose causes memory leaks that degrade performance over time.

   **Resources Requiring Disposal:**
   - ✅ Geometries: `geometry.dispose()`
   - ✅ Materials: `material.dispose()`
   - ✅ Textures: `texture.dispose()`
   - ⚠️ Vector3, Matrix4, Color: No disposal needed (just data structures)

   **Best Practices:**

   ```typescript
   // ❌ BAD: Memory leak - geometry never disposed
   export const Component3D: React.FC = () => {
     const geometry = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
     const material = useMemo(() => new THREE.MeshStandardMaterial({ color: 0xff0000 }), []);
     
     return <mesh geometry={geometry} material={material} />;
   };

   // ✅ GOOD: Proper cleanup on unmount
   export const Component3D: React.FC = () => {
     const geometry = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
     const material = useMemo(() => new THREE.MeshStandardMaterial({ color: 0xff0000 }), []);
     
     // 자원 정리 | Resource cleanup
     useEffect(() => {
       return () => {
         geometry.dispose();
         material.dispose();
       };
     }, [geometry, material]);
     
     return <mesh geometry={geometry} material={material} />;
   };
   ```

   **Implementation References:**
   - `src/utils/particlePool.ts` - Object pooling with proper disposal
   - `src/components/screens/training/components/TrainingDummy3D.tsx` - Component disposal patterns
   - `src/components/shared/three/scene/KoreanSignage3D.tsx` - Material cleanup examples

   **Audit Tool:**
   ```bash
   # Run automated disposal audit to find missing cleanup
   npx tsx scripts/audit-threejs-disposal.ts
   npx tsx scripts/audit-threejs-disposal.ts --fix-report
   ```

   **Memory Impact:**
   - **Before fixes**: ~4GB heap usage after 30min gameplay
   - **After fixes**: ~2.5GB heap usage after 30min gameplay
   - **Improvement**: 37.5% memory reduction, stable 60fps maintained

   **Performance Monitoring:**
   ```typescript
   // Monitor memory leaks during development
   import { globalParticlePool } from '@/utils/particlePool';
   
   // Check pool stats
   console.log(globalParticlePool.getStats());
   // Output: { total: 20, active: 5, inactive: 15, maxSize: 50 }
   
   // In Chrome DevTools:
   // 1. Memory → Take heap snapshot
   // 2. Search for "THREE.BufferGeometry" or "THREE.Material"
   // 3. Check "Detached" instances - should be minimal
   ```

7. **👁️ Frustum Culling**

   - Automatic off-screen object culling by Three.js renderer
   - No rendering cost for objects outside camera view
   - Works seamlessly with skeletal animation system

8. **📂 Code Splitting** (Implementation: `vite.config.ts`)

   - Three.js vendor chunk (~240KB gzipped)
   - Lazy-load training screens and non-critical components
   - Dynamic import for large data files

9. **⏳ useFrame Optimization**

   - Selective updates in useFrame hooks (only when needed)
   - Skip animation updates for off-screen characters
   - Throttle muscle tension updates to 30fps (sufficient for visual feedback)

10. **🧠 React Memoization**

   - `React.memo` for pure Three.js wrapper components
   - `useMemo` for expensive calculations (bone transforms, hit detection)
   - `useCallback` for event handlers passed to children

### **Performance Benchmarks (Q1 2026)**

#### Desktop Performance
```
Hardware: RTX 3080, Intel i7-11700K, 32GB RAM
Resolution: 1920x1080
Scene Complexity: 2 characters (28 bones each), 500 particles, 70 vital points
Result: 60fps sustained, <400MB memory, 0.8ms GC pauses
Status: ✅ Exceeds target
```

#### Mobile Performance
```
Hardware: iPhone 14 Pro, A16 Bionic
Resolution: 1290x2796 (downscaled to 720p for rendering)
Scene Complexity: 2 characters (simplified), 300 particles, 70 vital points
Result: 55-60fps, <350MB memory, 1.2ms GC pauses
Status: ✅ Meets target
```

#### Mid-range Mobile Performance
```
Hardware: Google Pixel 6a, Tensor SoC
Resolution: 1080x2400 (downscaled to 540p for rendering)
Scene Complexity: 2 characters (simplified), 200 particles, 35 visible vital points
Result: 50-55fps, <300MB memory, 2.0ms GC pauses
Status: ⚠️ Below 55fps target - needs optimization
```

### **Optimization Priorities (Q2 2026)**

1. **🔴 Critical**: Mobile performance optimization (target 55fps on mid-range devices)
2. **🟡 High**: Implement LOD system for character models
3. **🟡 High**: Add post-processing effects toggle for low-end devices
4. **🟠 Medium**: Optimize skeletal animation for mobile (reduce bone updates)
5. **🟠 Medium**: Implement progressive 3D model loading

### **Fallback Systems (Graceful Degradation)**

1. **📉 Low Quality Mode**

   - Detect GPU capabilities at startup. If low, reduce canvas resolution and disable sub-pixel effects.
   - Toggle via "Low Graphics" checkbox in settings (Zustand flag: `useUIState.isLowGraphicsMode`).

2. **❌ Reduced Effects**

   - On performance drop (FPS < 30), disable expensive particles: blood splatter, continuous ki swirl.
   - Use `useUIState.isLowPerfMode` to toggle off these render layers.

3. **🎹 Procedural Audio**

   - If Audio CDN fails (e.g., offline), fall back to simple beep-thump procedural sounds via `DefaultSoundGenerator.ts`.

---

## 📊 SWOT Analysis

### Traditional SWOT Quadrant Chart

```mermaid
%%{init: {
  "theme": "neutral",
  "themeVariables": {
    "quadrant1Fill": "#2b83ba",
    "quadrant2Fill": "#1a9641", 
    "quadrant3Fill": "#d7191c",
    "quadrant4Fill": "#756bb1",
    "quadrantTitleFill": "#ffffff",
    "quadrantPointFill": "#ffffff",
    "quadrantPointTextFill": "#000000",
    "quadrantXAxisTextFill": "#000000",
    "quadrantYAxisTextFill": "#000000"
  },
  "quadrantChart": {
    "chartWidth": 700,
    "chartHeight": 700,
    "pointLabelFontSize": 14,
    "titleFontSize": 24,
    "quadrantLabelFontSize": 18,
    "xAxisLabelFontSize": 16,
    "yAxisLabelFontSize": 16
  }
}}%%
quadrantChart
    title 📊 Black Trigram (흑괘) Frontend-Only SWOT Analysis
    x-axis Internal --> External
    y-axis Negative --> Positive
    quadrant-1 Opportunities
    quadrant-2 Strengths
    quadrant-3 Weaknesses
    quadrant-4 Threats

    "💡 PWA & Offline Caching": [0.8, 0.9] radius: 7, color: #a4c2f4, stroke-color: #3d64ba, stroke-width: 2px
    "📱 Mobile-First UX": [0.7, 0.8] radius: 7, color: #a4c2f4, stroke-color: #3d64ba, stroke-width: 2px
    "🎨 Community Modding": [0.85, 0.75] radius: 7, color: #a4c2f4, stroke-color: #3d64ba, stroke-width: 2px
    "🤖 AI-Driven Tutorials": [0.75, 0.85] radius: 7, color: #a4c2f4, stroke-color: #3d64ba, stroke-width: 2px
    "🌱 Ecosystem Partnerships": [0.65, 0.7] radius: 6, color: #a4c2f4, stroke-color: #3d64ba, stroke-width: 2px

    "🛠️ Zero-Install Web App": [0.2, 0.8] radius: 7, color: #a2d2a4, stroke-color: #2c882c, stroke-width: 2px
    "⏱ Fast Iteration": [0.25, 0.75] radius: 6, color: #a2d2a4, stroke-color: #2c882c, stroke-width: 2px
    "💸 Reduced Operational Costs": [0.15, 0.85] radius: 6, color: #a2d2a4, stroke-color: #2c882c, stroke-width: 2px
    "🚀 Immediate CDN Updates": [0.1, 0.7] radius: 7, color: #a2d2a4, stroke-color: #2c882c, stroke-width: 2px
    "🌍 Global Accessibility": [0.05, 0.9] radius: 6, color: #a2d2a4, stroke-color: #2c882c, stroke-width: 2px

    "🌀 No Persistence (Session-Only)": [0.2, 0.25] radius: 7, color: #f5a9a9, stroke-color: #aa3939, stroke-width: 2px
    "🐢 Asset Load Latency": [0.3, 0.2] radius: 7, color: #f5a9a9, stroke-color: #aa3939, stroke-width: 2px
    "📴 Limited Offline Play": [0.15, 0.3] radius: 6, color: #f5a9a9, stroke-color: #aa3939, stroke-width: 2px
    "🌐 Browser Compatibility": [0.25, 0.15] radius: 7, color: #f5a9a9, stroke-color: #aa3939, stroke-width: 2px
    "⚠️ Memory/GC Spikes": [0.35, 0.1] radius: 6, color: #f5a9a9, stroke-color: #aa3939, stroke-width: 2px

    "🌩️ CDN Outages/Latency": [0.8, 0.3] radius: 7, color: #d5a6bd, stroke-color: #9b568a, stroke-width: 2px
    "⚠️ WebGL Deprecation": [0.7, 0.2] radius: 7, color: #d5a6bd, stroke-color: #9b568a, stroke-width: 2px
    "🏆 Competitive Mobile Games": [0.75, 0.25] radius: 7, color: #d5a6bd, stroke-color: #9b568a, stroke-width: 2px
    "📉 Tech Debt (State Complexity)": [0.9, 0.2] radius: 6, color: #d5a6bd, stroke-color: #9b568a, stroke-width: 2px
    "🔒 CDN Security Risks": [0.85, 0.15] radius: 6, color: #d5a6bd, stroke-color: #9b568a, stroke-width: 2px
    "🌐 Browser Standards Changes": [0.65, 0.25] radius: 6, color: #d5a6bd, stroke-color: #9b568a, stroke-width: 2px
```

### Mindmap of Strengths

```mermaid
%%{init: {'theme':'base', 'themeVariables': {'primaryColor':'#2979FF','primaryTextColor':'#fff','primaryBorderColor':'#0D47A1','lineColor':'#00C853','secondaryColor':'#FFD600','tertiaryColor':'#FF3D00'}}}%%
mindmap
  root((🟢 Strengths Q1 2026))
    id1(🛠️ Zero-Install Web App)
      id1.1[Play immediately—no download/sign-up]
      id1.2[Instant patching via static hosting]
      id1.3[High adoption barrier removed]
    id2(⏱ Fast Iteration)
      id2.1[Front-end only; no backend migrations]
      id2.2[Rapid prototyping & feature rollout]
      id2.3[Hot reloading in dev mode]
    id3(💸 Reduced Operational Costs)
      id3.1[No server infrastructure costs]
      id3.2[AWS CloudFront + S3 multi-region with GitHub Pages DR]
      id3.3[Minimal DevOps overhead]
    id4(🚀 Immediate CDN Updates)
      id4.1[Push new animations & sounds instantly]
      id4.2[JSON/trigram data can update in real time]
      id4.3[Rapid asset iteration in production]
    id5(🌍 Global Accessibility)
      id5.1[Runs in any modern browser]
      id5.2[Cross-platform compatibility: desktop & mobile]
      id5.3[Low barrier to entry for users]
    id6(🔶 Authentic Korean Martial Arts)
      id6.1[Deep I Ching philosophy - 8 trigrams complete]
      id6.2[70/70 vital points implemented - 100% complete]
      id6.3[Korean labels, audio, cultural immersion]
      id6.4[14 TCM meridians mapped, 127 medical references]
    id7(🎵 Rich Audio-Visual Experience)
      id7.1[Three.js 3D rendering with skeletal animation]
      id7.2[28-bone system with 7 hand poses]
      id7.3[Damage-based audio scaling - 87.38% line coverage]
      id7.4[1000+ particles at 60fps on desktop]
    id8(⚙️ Modular Architecture)
      id8.1[Clear separation: Combat, Trigram, VitalPoint, Animation]
      id8.2[Reusable React + Three.js components]
      id8.3[Zustand slices for isolated state]
    id9(🔑 Comprehensive Testing Framework)
      id9.1[73.73% overall test coverage]
      id9.2[95% coverage on new components]
      id9.3[Vitest unit + Cypress E2E tests]
      id9.4[73 production-ready pain/consciousness tests]
    id10(🥋 Combat Realism Foundation)
      id10.1[13/13 systems complete - 100% combat realism]
      id10.2[Production-ready pain/consciousness systems]
      id10.3[8 body part health tracking with bilingual labels]
```

### Mindmap of Weaknesses

```mermaid
%%{init: {'theme':'base', 'themeVariables': {'primaryColor':'#2979FF','primaryTextColor':'#fff','primaryBorderColor':'#0D47A1','lineColor':'#00C853','secondaryColor':'#FFD600','tertiaryColor':'#FF3D00'}}}%%
mindmap
  root((🟠 Weaknesses Q1 2026))
    id1(🌀 No Persistence Session-Only)
      id1.1[All progress lost on refresh]
      id1.2[No saved unlocks or training logs]
      id1.3[Limited long-term engagement]
    id2(🐢 Asset Load Latency)
      id2.1[Three.js bundle ~240KB gzipped]
      id2.2[3D models and textures loading time]
      id2.3[Initial loading screen 2.5-3.5 seconds]
    id3(📴 Limited Offline Play)
      id3.1[Without service workers, no offline mode]
      id3.2[Users with spotty connectivity struggle]
      id3.3[No cached game state]
    id4(🌐 Browser Compatibility)
      id4.1[WebGL 2 required for Three.js]
      id4.2[Web Audio API support varies]
      id4.3[Mobile browser performance gaps]
    id5(⚠️ Memory/GC Concerns)
      id5.1[Three.js objects need manual disposal]
      id5.2[Skeletal animation memory overhead - 180MB desktop]
      id5.3[Particle systems can spike memory - 1000+ particles]
    id6(⚙️ Combat Realism Systems)
      id6.1[13/13 systems complete - 100%]
      id6.2[4 systems remaining: trauma visualization, balance, HUD, movement]
      id6.3[1 system partially implemented: bone impact audio - mapping + selection complete, asset coverage/final mix pending]
    id7(❌ Incomplete Features)
      id7.1[Techniques not yet stance-specific - 4 per archetype vs 3-5 per stance]
      id7.2[EndScreen3D implemented but missing final UX polish - detailed stats, meta-progression hooks]
      id7.3[Training mode limited scope]
    id8(📱 Mobile Performance)
      id8.1[30-45fps on mobile devices - meeting 30fps baseline target]
      id8.2[Complex 3D rendering challenges]
      id8.3[Touch controls need refinement]
    id9(🛠️ Test Coverage Gaps)
      id9.1[73.73% overall test coverage - target: 80%]
      id9.2[Some legacy components <80% coverage]
      id9.3[Combat realism systems integration tests incomplete]
```

### Mindmap of Opportunities

```mermaid
%%{init: {'theme':'base', 'themeVariables': {'primaryColor':'#2979FF','primaryTextColor':'#fff','primaryBorderColor':'#0D47A1','lineColor':'#00C853','secondaryColor':'#FFD600','tertiaryColor':'#FF3D00'}}}%%
mindmap
  root((🔵 Opportunities Q1 2026))
    id1(💡 PWA & Offline Caching)
      id1.1[Implement service workers for Three.js asset caching]
      id1.2[Cache 3D models & textures for offline play]
      id1.3[Persistence via IndexedDB for vital point progress]
    id2(📱 Mobile-First UX)
      id2.1[Optimize to 60fps for mobile devices]
      id2.2[Adaptive 3D rendering quality for devices]
      id2.3[Accelerometer-based stance changes]
      id2.4[Simplified 20-bone skeleton for mobile]
    id3(🎨 Community Modding)
      id3.1[Allow custom 3D character models]
      id3.2[Community-created technique animations]
      id3.3[User-generated training scenarios]
    id4(🤖 AI-Driven Tutorial Modules)
      id4.1[AI coach analyzing vital point accuracy]
      id4.2[Real-time feedback on skeletal animation form]
      id4.3[Adaptive difficulty based on combat performance]
    id5(🌱 Martial Arts Education Market)
      id5.1[STEM gamification of traditional martial arts]
      id5.2[Korean Wave 한류 global interest timing]
      id5.3[Partnerships with taekwondo schools]
    id6(🔧 VR/AR Integration)
      id6.1[WebXR support for immersive vital point training]
      id6.2[AR overlay for real-world practice]
      id6.3[VR dojang environment with Korean aesthetics]
    id7(⚙️ Complete Combat Realism)
      id7.1[Complete remaining 4/12 systems in Q2 2026]
      id7.2[Integrate trauma visualization with injury tracking]
      id7.3[Implement bone impact audio system]
      id7.4[Achieve 100% combat realism completion]
    id8(📚 E-Learning Certification)
      id8.1[Structured trigram theory courses]
      id8.2[Vital point mastery certification]
      id8.3[Korean martial arts digital badges]
    id9(🌐 Global Localization)
      id9.1[Multi-language support - KR, EN, JP, CN]
      id9.2[Localized Korean terminology by region]
      id9.3[Cultural context adaptation]
```

### Mindmap of Threats

```mermaid
%%{init: {'theme':'base', 'themeVariables': {'primaryColor':'#2979FF','primaryTextColor':'#fff','primaryBorderColor':'#0D47A1','lineColor':'#00C853','secondaryColor':'#FFD600','tertiaryColor':'#FF3D00'}}}%%
mindmap
  root((🔴 Threats Q1 2026))
    id1(🌩️ CDN Outages / Latency)
      id1.1[Audio CDN or 3D model CDN downtime]
      id1.2[High global latency affects Three.js loading]
      id1.3[Single region CDN cold starts]
    id2(⚠️ Three.js / WebGL Evolution)
      id2.1[Three.js API breaking changes in future versions]
      id2.2[WebGL 3 transition requirements]
      id2.3[Mobile browser WebGL 2 limitations]
    id3(🏆 Competitive Market)
      id3.1[Native mobile martial arts games with AAA graphics]
      id3.2[Lower-latency native rendering]
      id3.3[Established martial arts franchises]
    id4(📉 Technical Debt)
      id4.1[Three.js object disposal complexity]
      id4.2[Combat realism systems 100% complete 13 of 13]
      id4.3[State management complexity growing]
      id4.4[73.73% test coverage below 80% target]
    id5(🔒 CDN Security Risks)
      id5.1[MITM attacks on Three.js CDN]
      id5.2[Compromised 3D model hosting]
      id5.3[Subresource Integrity validation needed]
    id6(🌐 Browser Standards Changes)
      id6.1[Web Audio API deprecations]
      id6.2[WebGL context loss handling]
      id6.3[New security policies - CORS, CSP]
    id7(🎮 Player Retention)
      id7.1[No persistence reduces engagement]
      id7.2[Lack of progression system]
      id7.3[Session-only gameplay limits depth]
    id8(💰 Monetization Limits)
      id8.1[No backend for payment processing]
      id8.2[Difficult to track premium features]
      id8.3[Limited incentive for continued development]
    id9(🌍 Cultural Sensitivity)
      id9.1[Misrepresentation of Korean culture risk]
      id9.2[Inappropriate use of traditional symbols]
      id9.3[Need cultural consultant validation]
    id10(📱 Mobile Performance Gap)
      id10.1[30-45fps on mobile vs 60fps desktop]
      id10.2[Device fragmentation challenges]
      id10.3[Battery consumption concerns]
```
    id6(📶 Browser Standards Evolution)
      id6.1[Changes to ES modules affect bundling]
      id6.2[New security policies - CORS, CSP]
      id6.3[Deprecated features in future standards]
    id7(🎮 Player Retention Challenges)
      id7.1[Without persistence, limited engagement]
      id7.2[Lack of progression incentives]
      id7.3[Session-only gameplay limits depth]
    id8(💰 Monetization Limitations)
      id8.1[No backend for payment processing]
      id8.2[Limited ability to track purchases]
      id8.3[Difficult to implement premium features]
    id9(🌍 Cultural Sensitivity Issues)
      id9.1[Misrepresentation of Korean culture]
      id9.2[Inappropriate use of traditional symbols]
      id9.3[Lack of cultural consultant validation]
```

---

## 🎯 Core Game Concepts

### Player Archetypes & Combat Philosophy

```mermaid
%%{init: {'theme':'base', 'themeVariables': {'primaryColor':'#2979FF','primaryTextColor':'#fff','primaryBorderColor':'#0D47A1','lineColor':'#00C853','secondaryColor':'#FFD600','tertiaryColor':'#FF3D00'}}}%%
mindmap
  root((🥋 Black Trigram Core))
    id1[🎮 Player Archetypes]
      id1.1[무사 Musa - Traditional Warrior]
        id1.1.1[Honor-bound combat]
        id1.1.2[Balanced techniques]
        id1.1.3[Strong fundamentals]
      id1.2[암살자 Amsalja - Shadow Assassin]
        id1.2.1[Precision strikes]
        id1.2.2[Stealth mechanics]
        id1.2.3[Critical damage focus]
      id1.3[해커 Hacker - Cyber Warrior]
        id1.3.1[Tech-enhanced combat]
        id1.3.2[Digital disruption]
        id1.3.3[Augmented abilities]
      id1.4[정보요원 Jeongbo - Intelligence Op]
        id1.4.1[Analytical combat]
        id1.4.2[Predictive strikes]
        id1.4.3[Tactical advantage]
      id1.5[조직폭력배 Jojik - Crime Fighter]
        id1.5.1[Brutal efficiency]
        id1.5.2[Street techniques]
        id1.5.3[Overwhelming force]
    id2[☯️ Eight Trigrams]
      id2.1[☰ 건 Geon - Heaven]
        id2.1.1[Direct strikes]
        id2.1.2[Overwhelming power]
      id2.2[☱ 태 Tae - Lake]
        id2.2.1[Fluid movements]
        id2.2.2[Joint manipulation]
      id2.3[☲ 리 Li - Fire]
        id2.3.1[Nerve strikes]
        id2.3.2[Burning techniques]
      id2.4[☳ 진 Jin - Thunder]
        id2.4.1[Explosive attacks]
        id2.4.2[Sudden impacts]
      id2.5[☴ 손 Son - Wind]
        id2.5.1[Continuous pressure]
        id2.5.2[Rapid combos]
      id2.6[☵ 감 Gam - Water]
        id2.6.1[Adaptive defense]
        id2.6.2[Flow counters]
      id2.7[☶ 간 Gan - Mountain]
        id2.7.1[Immovable defense]
        id2.7.2[Counter strikes]
      id2.8[☷ 곤 Gon - Earth]
        id2.8.1[Grounding attacks]
        id2.8.2[Takedown focus]
    id3[🎯 Vital Points]
      id3.1[Critical Points]
        id3.1.1[Instant KO potential]
        id3.1.2[x5.0 damage multiplier]
      id3.2[Secondary Points]
        id3.2.1[Major damage]
        id3.2.2[x3.0 damage multiplier]
      id3.3[Standard Points]
        id3.3.1[Basic damage]
        id3.3.2[x1.5 damage multiplier]
    id4[⚡ Resources]
      id4.1[❤️ Health]
        id4.1.1[100 HP per fighter]
        id4.1.2[No regeneration]
      id4.2[💪 Stamina]
        id4.2.1[Physical actions]
        id4.2.2[Slow regeneration]
      id4.3[🔵 Ki Energy]
        id4.3.1[Special techniques]
        id4.3.2[Stance transitions]
```

---

## 🏗️ Architecture Concepts

### System Architecture Layers

```mermaid
%%{init: {'theme':'base', 'themeVariables': {'primaryColor':'#2979FF','primaryTextColor':'#fff','primaryBorderColor':'#0D47A1','lineColor':'#00C853','secondaryColor':'#FFD600','tertiaryColor':'#FF3D00'}}}%%
mindmap
  root((🏗️ Architecture))
    id1[🖥️ Presentation Layer]
      id1.1[React Components]
        id1.1.1[Screens]
        id1.1.2[HUD Elements]
        id1.1.3[Controls]
      id1.2[Three.js 3D Rendering]
        id1.2.1[3D Models]
        id1.2.2[Particles]
        id1.2.3[Skeletal Animations]
      id1.3[UI/UX Design]
        id1.3.1[Korean Typography]
        id1.3.2[Cyberpunk Theme]
        id1.3.3[Responsive Layout]

    id2[⚙️ Business Logic]
      id2.1[Combat System]
        id2.1.1[Damage Calculation]
        id2.1.2[Hit Detection]
        id2.1.3[Combat Flow]
      id2.2[Trigram System]
        id2.2.1[Stance Management]
        id2.2.2[Transitions]
        id2.2.3[Techniques]
      id2.3[Vital Point System]
        id2.3.1[Anatomy Mapping]
        id2.3.2[Multipliers]
        id2.3.3[Effects]

    id3[🗄️ State Management]
      id3.1[Zustand Stores]
        id3.1.1[Game State]
        id3.1.2[UI State]
        id3.1.3[Enemy State]
      id3.2[React Context]
        id3.2.1[Audio Context]
        id3.2.2[Theme Context]
      id3.3[Session Storage]
        id3.3.1[Temporary Data]
        id3.3.2[Settings]

    id4[📦 Asset Management]
      id4.1[Three.js Loaders]
        id4.1.1[Texture Loading]
        id4.1.2[3D Model Loading]
      id4.2[Audio System]
        id4.2.1[Howler.js]
        id4.2.2[Web Audio API]
      id4.3[Data Loading]
        id4.3.1[JSON Import]
        id4.3.2[Dynamic Loading]

    id5[🔧 Infrastructure]
      id5.1[Build System]
        id5.1.1[Vite]
        id5.1.2[TypeScript]
        id5.1.3[ESBuild]
      id5.2[Testing]
        id5.2.1[Vitest]
        id5.2.2[React Testing Library]
        id5.2.3[Cypress]
      id5.3[Deployment]
        id5.3.1[Static Hosting]
        id5.3.2[CDN Distribution]
        id5.3.3[CI/CD Pipeline]
```

---

## 🔄 UX Flow

### User Journey Through Game

```mermaid
%%{init: {'theme':'base', 'themeVariables': {'primaryColor':'#2979FF','primaryTextColor':'#fff','primaryBorderColor':'#0D47A1','lineColor':'#00C853','secondaryColor':'#FFD600','tertiaryColor':'#FF3D00'}}}%%
flowchart TD
    Start(["🎮 Game Load"]) --> Loading["⏳ Loading Assets"]
    Loading --> Intro["🏮 Intro Screen"]

    Intro --> |New Game| CharSelect["👤 Archetype Selection"]
    Intro --> |Training| Training["🎯 Training Mode"]
    Intro --> |Settings| Settings["⚙️ Settings Menu"]

    CharSelect --> Combat["⚔️ Combat Arena"]
    Training --> VitalPractice["🎯 Vital Point Practice"]
    Training --> StancePractice["☯️ Stance Training"]

    Combat --> |Victory| Victory["🏆 Victory Screen"]
    Combat --> |Defeat| Defeat["💀 Defeat Screen"]
    Combat --> |Pause| PauseMenu["⏸️ Pause Menu"]

    Victory --> Intro
    Defeat --> Intro
    PauseMenu --> |Resume| Combat
    PauseMenu --> |Quit| Intro

    VitalPractice --> |Exit| Training
    StancePractice --> |Exit| Training
    Training --> |Back| Intro
    Settings --> |Back| Intro

    %% Styling
    classDef screenNode fill:#FFD700,stroke:#333,stroke-width:2px,color:#000
    classDef actionNode fill:#00FFD0,stroke:#333,stroke-width:2px,color:#000
    classDef menuNode fill:#FF6B6B,stroke:#333,stroke-width:2px,color:#000

    class Intro,CharSelect,Combat,Victory,Defeat,Training,Settings screenNode
    class Loading,VitalPractice,StancePractice actionNode
    class PauseMenu menuNode
```

---

## 🔄 Combat Mechanics & Data Relationships

### Combat System Data Flow

```mermaid
%%{init: {'theme':'base', 'themeVariables': {'primaryColor':'#2979FF','primaryTextColor':'#fff','primaryBorderColor':'#0D47A1','lineColor':'#00C853','secondaryColor':'#FFD600','tertiaryColor':'#FF3D00'}}}%%
graph TB
    subgraph "🎮 Input Layer"
        KI[Keyboard Input]
        MI[Mouse Input]
        TI[Touch Input]
    end

    subgraph "⚙️ Combat Engine"
        IS[Input System]
        SM[Stance Manager]
        TC[Technique Calculator]
        HD[Hit Detection]
        DC[Damage Calculator]
        ES[Effect System]
    end

    subgraph "📊 Game State"
        PS[Player State]
        ES2[Enemy State]
        CS[Combat State]
    end

    subgraph "🎨 Rendering"
        VS[Visual System]
        AS[Audio System]
        PS2[Particle System]
    end

    KI --> IS
    MI --> IS
    TI --> IS

    IS --> SM
    SM --> TC
    TC --> HD
    HD --> DC
    DC --> ES

    SM <--> PS
    DC <--> ES2
    ES <--> CS

    CS --> VS
    CS --> AS
    CS --> PS2

    %% Styling
    classDef inputClass fill:#87CEFA,stroke:#333,stroke-width:2px
    classDef engineClass fill:#00FFD0,stroke:#333,stroke-width:2px
    classDef stateClass fill:#FFD700,stroke:#333,stroke-width:2px
    classDef renderClass fill:#FF6B6B,stroke:#333,stroke-width:2px

    class KI,MI,TI inputClass
    class IS,SM,TC,HD,DC,ES engineClass
    class PS,ES2,CS stateClass
    class VS,AS,PS2 renderClass
```

### Trigram Advantage Matrix

```mermaid
%%{init: {'theme':'base', 'themeVariables': {'primaryColor':'#2979FF','primaryTextColor':'#fff','primaryBorderColor':'#0D47A1','lineColor':'#00C853','secondaryColor':'#FFD600','tertiaryColor':'#FF3D00'}}}%%
graph LR
    subgraph "☯️ Trigram Relationships"
        G["☰ 건 Geon"]
        T["☱ 태 Tae"]
        L["☲ 리 Li"]
        J["☳ 진 Jin"]
        S["☴ 손 Son"]
        GM["☵ 감 Gam"]
        GN["☶ 간 Gan"]
        K["☷ 곤 Gon"]
    end

    %% Advantage relationships (→ means "has advantage over")
    G -->|Power > Fluid| T
    T -->|Fluid > Fire| L
    L -->|Fire > Thunder| J
    J -->|Thunder > Wind| S
    S -->|Wind > Water| GM
    GM -->|Water > Mountain| GN
    GN -->|Mountain > Earth| K
    K -->|Earth > Heaven| G

    %% Defensive advantages (⇢ means "defends well against")
    G -.->|Blocks Earth| K
    GN -.->|Blocks Water| GM
    GM -.->|Blocks Wind| S

    %% Style colors
    style G fill:#FFD700,stroke:#333,stroke-width:3px
    style T fill:#87CEEB,stroke:#333,stroke-width:3px
    style L fill:#FF6347,stroke:#333,stroke-width:3px
    style J fill:#FF1493,stroke:#333,stroke-width:3px
    style S fill:#98FB98,stroke:#333,stroke-width:3px
    style GM fill:#4682B4,stroke:#333,stroke-width:3px
    style GN fill:#8B4513,stroke:#333,stroke-width:3px
    style K fill:#D2691E,stroke:#333,stroke-width:3px
```

---

## 📈 Performance Optimization Strategy

### Resource Loading Pipeline

```mermaid
%%{init: {'theme':'base', 'themeVariables': {'primaryColor':'#2979FF','primaryTextColor':'#fff','primaryBorderColor':'#0D47A1','lineColor':'#455A64','secondaryColor':'#4CAF50','tertiaryColor':'#FF9800','actorBkg':'#1565C0','actorTextColor':'#fff','actorLineColor':'#455A64','signalColor':'#455A64','signalTextColor':'#fff','noteBkgColor':'#FFD600','noteTextColor':'#000','noteBorderColor':'#F57F17'}}}%%
sequenceDiagram
    participant B as Browser
    participant L as Asset Loader
    participant CDN as CDN Servers
    participant C as Cache
    participant G as Game Engine

    B->>L: Initialize game
    L->>C: Check local cache

    alt Assets cached
        C-->>L: Return cached assets
    else Assets not cached
        L->>CDN: Request assets
        CDN-->>L: Stream assets
        L->>C: Store in cache
    end

    L->>G: Assets ready
    G->>B: Start game

    Note over B,G: Lazy load non-critical assets during gameplay
```

### Memory Management Strategy

```mermaid
%%{init: {'theme':'base', 'themeVariables': {'primaryColor':'#2979FF','primaryTextColor':'#fff','primaryBorderColor':'#0D47A1','lineColor':'#00C853','secondaryColor':'#FFD600','tertiaryColor':'#FF3D00'}}}%%
graph TD
    subgraph "🧠 Memory Pools"
        PP[Particle Pool<br/>Pre-allocated: 1000]
        DP[Damage Number Pool<br/>Pre-allocated: 50]
        EP[Effect Pool<br/>Pre-allocated: 100]
    end

    subgraph "♻️ Object Lifecycle"
        CR[Create/Reset]
        US[Use in Scene]
        RE[Return to Pool]
    end

    subgraph "🗑️ Garbage Collection Mitigation"
        RA[Reuse Allocations]
        PO[Pool Objects]
        LG[Limit Generation]
    end

    PP --> CR
    DP --> CR
    EP --> CR

    CR --> US
    US --> RE
    RE --> PP
    RE --> DP
    RE --> EP

    RA --> PO
    PO --> LG

    style PP fill:#A5D6A7,stroke:#333,stroke-width:2px
    style DP fill:#81C784,stroke:#333,stroke-width:2px
    style EP fill:#66BB6A,stroke:#333,stroke-width:2px
```

---

## 🔒 Security Considerations

### Frontend Security Architecture

```mermaid
%%{init: {'theme':'base', 'themeVariables': {'primaryColor':'#2979FF','primaryTextColor':'#fff','primaryBorderColor':'#0D47A1','lineColor':'#00C853','secondaryColor':'#FFD600','tertiaryColor':'#FF3D00'}}}%%
graph TB
    subgraph "🛡️ Security Layers"
        CSP[Content Security Policy]
        SRI[Subresource Integrity]
        CORS[CORS Headers]
        VAL[Input Validation]
    end

    subgraph "🔐 Asset Security"
        HTTPS[HTTPS Only CDN]
        SIGN[Signed Assets]
        HASH[Asset Hashing]
    end

    subgraph "🚫 Attack Mitigation"
        XSS[XSS Prevention]
        CSRF[CSRF Protection]
        INJ[Injection Prevention]
    end

    CSP --> XSS
    SRI --> SIGN
    CORS --> HTTPS
    VAL --> INJ

    HTTPS --> HASH
    SIGN --> HASH

    style CSP fill:#FF6B6B,stroke:#333,stroke-width:2px
    style HTTPS fill:#FFD700,stroke:#333,stroke-width:2px
    style XSS fill:#87CEEB,stroke:#333,stroke-width:2px
```

---

## 🚀 Deployment Architecture

### CI/CD Pipeline

```mermaid
%%{init: {'theme':'base', 'themeVariables': {'primaryColor':'#2979FF','primaryTextColor':'#fff','primaryBorderColor':'#0D47A1','lineColor':'#00C853','secondaryColor':'#FFD600','tertiaryColor':'#FF3D00'}}}%%
graph LR
    subgraph "🔧 Development"
        DEV[Local Dev]
        TEST[Test Suite]
    end

    subgraph "🏗️ Build Pipeline"
        GH[GitHub Actions]
        BUILD[Vite Build]
        OPT[Optimization]
    end

    subgraph "📦 Distribution"
        CDN1[Asset CDN]
        CDN2[App CDN]
        CACHE[Edge Cache]
    end

    subgraph "🌍 Global Delivery"
        US[US Servers]
        EU[EU Servers]
        ASIA[Asia Servers]
    end

    DEV --> TEST
    TEST --> GH
    GH --> BUILD
    BUILD --> OPT

    OPT --> CDN1
    OPT --> CDN2

    CDN1 --> CACHE
    CDN2 --> CACHE

    CACHE --> US
    CACHE --> EU
    CACHE --> ASIA

    style GH fill:#24292E,stroke:#fff,stroke-width:2px,color:#fff
    style CDN1 fill:#FF9500,stroke:#333,stroke-width:2px
    style CACHE fill:#00C851,stroke:#333,stroke-width:2px
```

---

## 📊 Metrics & Monitoring

### Performance Monitoring Dashboard

```mermaid
%%{init: {'theme':'base', 'themeVariables': {'primaryColor':'#2979FF','primaryTextColor':'#fff','primaryBorderColor':'#0D47A1','lineColor':'#00C853','secondaryColor':'#FFD600','tertiaryColor':'#FF3D00'}}}%%
graph TD
    subgraph "📈 Client Metrics"
        FPS[FPS Counter]
        MEM[Memory Usage]
        LAT[Input Latency]
        LOAD[Asset Load Time]
    end

    subgraph "📊 Game Metrics"
        DMG[Damage Dealt]
        ACC[Hit Accuracy]
        COMBO[Combo Success]
        TIME[Session Duration]
    end

    subgraph "🔍 Analytics"
        GA[Google Analytics]
        CUSTOM[Custom Events]
        ERROR[Error Tracking]
    end

    FPS --> GA
    MEM --> GA
    LAT --> CUSTOM
    LOAD --> CUSTOM

    DMG --> CUSTOM
    ACC --> CUSTOM
    COMBO --> CUSTOM
    TIME --> GA

    GA --> ERROR
    CUSTOM --> ERROR

    style FPS fill:#4CAF50,stroke:#333,stroke-width:2px
    style GA fill:#FFA726,stroke:#333,stroke-width:2px
    style ERROR fill:#EF5350,stroke:#333,stroke-width:2px
```

---

## 🎮 Future Architecture Considerations

### Potential Backend Integration

```mermaid
%%{init: {'theme':'base', 'themeVariables': {'primaryColor':'#2979FF','primaryTextColor':'#fff','primaryBorderColor':'#0D47A1','lineColor':'#00C853','secondaryColor':'#FFD600','tertiaryColor':'#FF3D00'}}}%%
graph TD
    subgraph "Current: Frontend Only"
        FE[React + Three.js]
        LOCAL[Local State]
        CDN[Static CDN]
    end

    subgraph "Future: Optional Backend"
        API[REST API]
        DB[Database]
        AUTH[Authentication]
        LEAD[Leaderboards]
        SAVE[Save Games]
    end

    FE -.->|Future Integration| API
    LOCAL -.->|Sync| DB
    CDN -.->|Dynamic Assets| API

    API --> AUTH
    API --> LEAD
    API --> SAVE

    style FE fill:#61DAFB,stroke:#333,stroke-width:2px
    style API fill:#FF6B6B,stroke:#333,stroke-width:2px,stroke-dasharray: 5 5
    style DB fill:#336791,stroke:#333,stroke-width:2px,stroke-dasharray: 5 5
```

---

## 📝 Architecture Decision Records (ADRs)

### ADR-001: Frontend-Only Architecture

**Status**: Accepted  
**Date**: 2024-01-01  
**Context**: Need to minimize operational complexity and maximize accessibility  
**Decision**: Build as purely frontend application with no backend dependencies  
**Consequences**:

- ✅ Zero server costs
- ✅ Instant deployment
- ✅ No database management
- ❌ No persistence
- ❌ Limited multiplayer options

### ADR-002: React + Three.js Integration

**Status**: Accepted  
**Date**: 2024-01-01  
**Context**: Need powerful 3D rendering with modern React development  
**Decision**: Use @react-three/fiber for seamless Three.js integration  
**Consequences**:

- ✅ Best of both worlds (React + Three.js)
- ✅ Strong ecosystem (@react-three/drei helpers)
- ✅ Type safety with TypeScript
- ✅ Declarative 3D scene graph
- ❌ Learning curve for Three.js concepts
- ❌ Bundle size considerations

### ADR-003: Zustand for State Management

**Status**: Accepted  
**Date**: 2024-01-01  
**Context**: Need lightweight state management without Redux complexity  
**Decision**: Use Zustand for all global state  
**Consequences**:

- ✅ Minimal boilerplate
- ✅ TypeScript friendly
- ✅ DevTools support
- ❌ Less ecosystem than Redux
- ❌ Need custom persistence layer

---

## 🏁 Conclusion (Q1 2026)

Black Trigram's architecture represents a modern approach to browser-based gaming, leveraging Three.js 3D rendering and React 19 while maintaining simplicity through its frontend-only design. The Q1 2026 implementation demonstrates the successful completion of the Three.js migration, with 70/70 vital points implemented (100% complete), a comprehensive 28-bone skeletal animation system, and 73.73% test coverage.

### Key Architectural Strengths (Q1 2026):

- **Three.js Migration Complete**: Modern 3D rendering with @react-three/fiber and @react-three/drei (60fps desktop, 30-45fps mobile with optimization ongoing)
- **Authentic Korean Martial Arts**: 70/70 vital points (100% complete with 14 TCM meridians, 127 medical references), 8 trigram stances, 5 player archetypes with Korean names (무사, 암살자, 해커, 정보요원, 조직폭력배)
- **Advanced Animation System**: 28-bone skeletal hierarchy, 7 hand poses with Korean terminology (주먹, 수도, 관수, 장력, 잡기, 펴기, 휴식), muscle tension visualization (0.0-1.0 intensity mapping)
- **Combat Realism Foundation**: 13/13 systems complete (100%) including production-ready pain/consciousness (73 tests), body part health, vital point targeting, enhanced anatomy, visual feedback, breathing disruption (75%)
- **High Test Coverage**: 73.73% overall, with detailed coverage reporting for all core systems (Vitest unit + Cypress E2E, see docs/coverage/coverage-summary.json)
- **Zero Backend Complexity**: Pure frontend eliminates server management costs
- **Modular Design**: Clear separation of systems/ (combat, trigram, vitalpoint, animation, pain, consciousness, breathing), components/, data/, types/
- **Performance Optimized**: Three.js instancing (1000+ particles), object pooling, geometry/material reuse, automatic frustum culling, skeletal animation (28 bones vs thousands of vertices)
- **Developer Friendly**: TypeScript strict mode, React 19, comprehensive testing framework (73 pain/consciousness tests production-ready)

### Current Status & Metrics (Q1 2026):

- **Overall Rating**: 9.4/10 (Production-Ready - Combat Realism 100% Complete)
- **Vital Points**: 70/70 implemented (100% complete) - up from 4.3% in 2024
- **Skeletal Animation**: 28-bone system operational, 7 hand poses functional
- **Test Coverage**: 73.73% overall, 87.38% audio system line coverage, 73 pain/consciousness tests
- **Performance**: 60fps desktop (✅ met), 30-45fps mobile (⚠️ optimization ongoing)
- **Bundle Size**: ~240KB gzipped (Three.js vendor chunk)
- **Memory**: 180MB desktop, 150MB mobile
- **Combat Realism**: 13/13 systems complete (100%), production-ready pain/consciousness with comprehensive tests

### Areas for Q2 2026 Enhancement:

- **Combat Realism Completion**: Complete remaining 4/12 systems (trauma visualization, balance/vulnerability, combat readiness HUD, injury-based movement) + finalize bone impact audio pipeline (BoneImpactAudioMap + useCombatAudio integrated; remaining work: asset coverage expansion and final mix/tuning)
- **Mobile Performance**: Optimize to achieve consistent 30fps baseline on mobile devices (currently 30-45fps; stretch goal: 60fps)
- **Technique Expansion**: Expand from 4 techniques/archetype to 3-5 techniques/stance (24-40 total)
- **EndScreen UX & Flow Enhancements**: Improve EndScreen3D UX (results presentation, bilingual Korean/English copy, audio/visual polish), add replay/rematch flow and analytics/telemetry hooks while keeping the existing Intro → Combat → End wiring
- **Persistence Layer**: Optional IndexedDB/localStorage for vital point progress and training logs
- **VR/AR Integration**: WebXR support for immersive vital point training with skeletal animation
- **Advanced Analytics**: Vital point targeting heatmaps, combat effectiveness metrics, skeletal animation quality scoring
- **Content Expansion**: Additional training scenarios, difficulty progression, AI enhancements, stance-specific techniques

The Q1 2026 architecture successfully demonstrated the feasibility of authentic Korean martial arts simulation in the browser, and Q2 2026 has shipped the full combat realism stack (13/13 = 100%) along with mobile performance hitting 55fps+ (targeting sustained 60fps).

**Key Q1 2026 Achievements:**
- ✅ 70/70 vital points complete (100%) with TCM meridians
- ✅ 28-bone skeletal animation system operational
- ✅ 13/13 combat realism systems complete (100%)
- ✅ Production-ready pain/consciousness with 73 tests
- ✅ 73.73% test coverage (from docs/coverage/coverage-summary.json)
- ✅ 60fps desktop performance maintained
- ⚠️ Mobile optimization to 60fps (Q2 2026 priority)

---

**흑괘의 길을 걸어라** - _Walk the Path of the Black Trigram_

---

## 📚 Related Documents

### 🔐 ISMS Policies
- [🔐 Information Security Policy](https://github.com/Hack23/ISMS-PUBLIC/blob/main/Information_Security_Policy.md) - Overall security governance
- [🛠️ Secure Development Policy](https://github.com/Hack23/ISMS-PUBLIC/blob/main/Secure_Development_Policy.md) - Security-integrated SDLC
- [🏷️ Classification Framework](https://github.com/Hack23/ISMS-PUBLIC/blob/main/CLASSIFICATION.md) - Business impact analysis

### 🛡️ Black Trigram Documentation
- [🛡️ Security Architecture](./SECURITY_ARCHITECTURE.md) - Security implementation
- [🔮 Future Architecture](./FUTURE_ARCHITECTURE.md) - Planned system evolution
- [⚔️ Combat Architecture](./COMBAT_ARCHITECTURE.md) - Combat system design
- [🎯 Threat Model](./THREAT_MODEL.md) - Security threat analysis
- [🔄 Workflows](./WORKFLOWS.md) - CI/CD security automation
- [🔧 Development Guide](./development.md) - Security features

---

**📋 Document Control:**  
**✅ Approved by:** James Pether Sörling, CEO  
**📤 Distribution:** Public  
**🏷️ Classification:** [![Confidentiality: Public](https://img.shields.io/badge/C-Public-lightgrey?style=flat-square&logo=shield&logoColor=black)](https://github.com/Hack23/ISMS-PUBLIC/blob/main/CLASSIFICATION.md#confidentiality-levels) [![Integrity: Moderate](https://img.shields.io/badge/I-Moderate-yellow?style=flat-square&logo=check-circle&logoColor=black)](https://github.com/Hack23/ISMS-PUBLIC/blob/main/CLASSIFICATION.md#integrity-levels) [![Availability: Standard](https://img.shields.io/badge/A-Standard-lightgreen?style=flat-square&logo=server&logoColor=white)](https://github.com/Hack23/ISMS-PUBLIC/blob/main/CLASSIFICATION.md#availability-levels)  
**📅 Effective Date:** 2026-04-21  
**⏰ Next Review:** 2026-10-21  
**🎯 Framework Compliance:** [![ISO 27001](https://img.shields.io/badge/ISO_27001-2022_Aligned-blue?style=flat-square&logo=iso&logoColor=white)](https://github.com/Hack23/ISMS-PUBLIC/blob/main/CLASSIFICATION.md) [![NIST CSF 2.0](https://img.shields.io/badge/NIST_CSF-2.0_Aligned-green?style=flat-square&logo=nist&logoColor=white)](https://github.com/Hack23/ISMS-PUBLIC/blob/main/CLASSIFICATION.md) [![CIS Controls](https://img.shields.io/badge/CIS_Controls-v8.1_Aligned-orange?style=flat-square&logo=cisecurity&logoColor=white)](https://github.com/Hack23/ISMS-PUBLIC/blob/main/CLASSIFICATION.md)
