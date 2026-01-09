# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

NewLife Simulator (人生模拟器) is an event-driven universal life simulator engine built with TypeScript. It uses a modular pack system to support different life simulation themes (modern life, fantasy worlds, etc.) through configurable event packs.

## Commands

```bash
# Build
npm run build          # Full production build (TypeScript + asset bundling)
npm run build:tsc      # TypeScript compilation only
npm run typecheck      # Type checking without emitting files

# Development
npm run dev            # Watch mode for TypeScript
npm run serve          # Build and serve locally on http://localhost:8080

# Validation
npm run validate:config   # Validate game.json structure
npm run validate:events   # Validate event pack integrity

# Code Quality
npm run lint           # ESLint check
npm run format         # Prettier formatting
```

## Architecture

### Three-Layer Structure

```
src/ui/          → Presentation layer (GameUI, panels, dialogs)
src/application/ → Application layer (GameFacade, GameInitializer, StateManager)
src/core/        → Core engine (EventEngine, ConditionEvaluator, EffectApplicator, PackManager, TimeSystem)
```

### Core Engine Components

- **EventEngine** (`src/core/EventEngine.ts`): Event selection (weighted random or priority), triggering, and execution. Handles forced events, trigger conditions, cooldowns, and mutex groups.

- **ConditionEvaluator** (`src/core/ConditionEvaluator.ts`): Evaluates boolean conditions using 5 rule types (attribute, tag, event history, resource, expression). Uses `expr-eval` for expression parsing.

- **EffectApplicator** (`src/core/EffectApplicator.ts`): Applies 10 effect types: modifyAttribute, modifyTag, modifyResource, timeJump, unlock, conditional, random, delayed, activatePack, deactivatePack.

- **PackManager** (`src/core/PackManager.ts`): Event pack lifecycle - loading, validation, dependency checking, activation/deactivation with condition support.

- **TimeSystem** (`src/core/TimeSystem.ts`): Time progression, attribute decay, auto-increment, delayed effects, death condition checking.

### Data Flow

```
User Action → GameUI → GameFacade → Core Engine → State Update → UI Render
```

Event execution: `GameFacade.executeEvent()` → `EventEngine.executeEvent()` → `EffectApplicator.applyEffects()` → state changes → check endings/achievements

### Key Files

- `src/configs/game.json` - Global game configuration with backgrounds, entity schemas, rules
- `src/event-packs/*/pack.json` - Event pack definitions with events merged from `events-*.json`
- `src/types/` - 82 TypeScript type definitions across 7 files

### Event Pack Structure

```
src/event-packs/{pack-id}/
├── pack.json       # Pack metadata, dependencies, activation rules
├── events-*.json   # Event definitions (merged into pack.json during build)
```

Packs can have dependencies, conflicts, auto-activation conditions, and required attributes/tags.

## Type System

Types are organized by domain in `src/types/`:
- `common.types.ts` - Base enums, TimeUnit, DisplayMode, EventCategory
- `condition.types.ts` - ConditionRule union (5 rule types), Condition with AND/OR/NOT
- `effect.types.ts` - Effect union (10 effect types)
- `event.types.ts` - EventDefinition, EventTrigger, EventChoice, EventOutcome
- `game.types.ts` - GameConfig, BackgroundConfig, EntitySchema, AttributeDefinition
- `pack.types.ts` - EventPack, PackDependencies, PackActivation
- `state.types.ts` - RuntimeState, EntityState, GameSnapshot

Import from `src/types/index.ts` for centralized access.

## Configuration

See `docs/CONFIG_GUIDE.md` for detailed game.json documentation including:
- Time system configuration (year/month/day/hour/minute units)
- Entity schema (attributes with decay/auto-increment, exclusive/stackable tags, resources)
- Game rules (event selection mode, death conditions, critical thresholds)
- Endings and achievements with condition-based triggering

## Editor (Electron App)

The `editor/` directory contains a separate Electron + React + Vite application for editing game configurations and event packs. It has its own package.json with separate build commands.

## Game UI (React App)

The `game/` directory contains the main game UI built with React + Vite + Ant Design, using a dark functional (机能风) design theme.

### Design System

#### Color Palette (CSS Variables in `game/src/index.css`)
```css
/* Backgrounds - Dark series */
--bg-primary: #1a1d23;
--bg-secondary: #242830;
--bg-tertiary: #2d323c;
--bg-hover: #363c4a;

/* Text */
--text-primary: #e8eaed;
--text-secondary: #9aa0a6;
--text-muted: #6b7280;

/* Accent - Low saturation functional colors */
--accent-primary: #5c8a9e;    /* Blue */
--accent-secondary: #4a7285;
--accent-success: #4a9e7c;    /* Green */
--accent-warning: #c9a227;    /* Yellow */
--accent-danger: #b85450;     /* Red */

/* Borders */
--border-color: #3a4150;
--border-light: #4a5568;
```

#### Typography
- Base font size: 16px
- Titles: 22-28px
- Body text: 15-16px
- Labels/tags: 14px
- Section headers: 13px (uppercase, letter-spacing: 0.5px)
- Line height: 1.6-1.8

#### Layout
- Three-column grid layout: Status (300px) | Events (flex) | Control (280px)
- Panel padding: 20px
- Gap between panels: 16px
- Border radius: 4px

### Style Files
- `game/src/index.css` - Global styles, CSS variables, Ant Design component overrides
- `game/src/App.css` - Component-specific styles (panels, buttons, cards)

### Design Principles
1. **Functional minimalism** - Clean, low-saturation, no decorative icons
2. **Readability first** - High contrast text, generous spacing
3. **Consistent theming** - All Ant Design components overridden to match dark theme
4. **Event-driven UX** - Time advances automatically after event resolution (no manual "advance time" button)

### Key UI Behaviors
- **Auto time advance**: After handling an event, `advanceTime()` is called automatically
- **Effect display**: Shows localized attribute names (e.g., "快乐 +5") instead of IDs
- **Hidden technical info**: Conditional/random effect details are hidden from users
- **No pause function**: Game is event-driven, pause is unnecessary
