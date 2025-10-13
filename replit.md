# Level Up IRL

## Overview

Level Up IRL is a gamified habit tracking and emotional wellness application designed specifically for gamers and productivity enthusiasts. The application transforms real-life goals (fitness, mental health, daily tasks) into an RPG-style progression system with XP, levels, streaks, and achievements. Users can track daily habits, log moods, write reflections, and visualize their personal growth through game-inspired UI elements.

The application supports both authenticated users (via Replit Auth) and guest mode (using localStorage), making it accessible without requiring immediate sign-up while offering cloud sync for registered users.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React 18 with TypeScript and Vite as the build tool

**Routing**: Wouter for lightweight client-side routing (main routes: `/` for Home dashboard, `/about` for Landing page)

**State Management**: 
- TanStack Query (React Query) for server state management and caching
- Local React state for UI interactions
- Custom hooks for feature-specific logic (`useAuth`, `useHabits`, `useCompletions`, `useMoods`, `useReflections`, `useUserData`)

**UI Component Library**: Radix UI primitives with shadcn/ui styling system built on Tailwind CSS

**Design System**:
- Dark-mode first with gaming-inspired aesthetics
- Custom color palette: Teal primary (#45B7B8), Purple secondary for XP, Green for achievements
- Typography: Inter (body), Chakra Petch (headers/display), JetBrains Mono (stats)
- Tailwind configuration with custom HSL color variables supporting light/dark modes
- Game-inspired visual language with progress bars, level displays, and achievement feedback

**Dual-Mode State Management**:
- Authenticated users: Data fetched from backend APIs via React Query
- Guest users: Data stored in localStorage via `guestStorage` module
- All feature hooks (`useHabits`, `useCompletions`, etc.) handle both modes transparently

### Backend Architecture

**Server Framework**: Express.js running on Node.js

**API Structure**: RESTful endpoints organized by resource type:
- `/api/auth/*` - User authentication and session management
- `/api/habits` - CRUD operations for habit definitions
- `/api/completions` - Habit completion tracking by date
- `/api/moods` - Mood logging and retrieval
- `/api/reflections` - Daily reflection journal entries
- `/api/streak/check` - Streak validation and updates

**Authentication**: Passport.js with OpenID Connect strategy for Replit Auth
- Session-based authentication using express-session
- PostgreSQL session store (connect-pg-simple)
- `isAuthenticated` middleware for protected routes
- Automatic user upsert on successful authentication

**Data Access Layer**: 
- Storage interface pattern (`IStorage`) abstracting database operations
- Drizzle ORM for type-safe database queries
- Neon serverless PostgreSQL driver with WebSocket support

**Business Logic**:
- XP and level calculation (1000 XP per level)
- Streak tracking with daily reset logic
- Emotional XP from mood tracking (0-30 XP based on mood type)
- User progress aggregation combining habit XP and emotional XP

### Data Storage

**Database**: PostgreSQL (Neon serverless)

**ORM**: Drizzle ORM with schema-first approach

**Schema Design**:

**Core Tables**:
- `users` - User profiles with totalXP, currentLevel, currentStreak, lastActiveDate
- `habits` - User-created habit definitions with title, xpValue, icon
- `dailyCompletions` - Junction table tracking which habits were completed on which dates
- `moods` - Daily mood logs with mood type, emotionalXP, and date
- `reflections` - Daily written reflections with content and date
- `sessions` - Express session storage for authentication

**Key Relationships**:
- Users → Habits (one-to-many with cascade delete)
- Users → DailyCompletions (one-to-many)
- Users → Moods (one-to-many)
- Users → Reflections (one-to-many)
- Habits → DailyCompletions (one-to-many)

**Guest Mode Storage**:
- Complete data structure mirrored in localStorage
- JSON serialization of user data, habits, completions, moods, and reflections
- Automatic XP/level/streak calculations in guest mode

### Authentication & Authorization

**Authentication Provider**: Replit Auth using OpenID Connect

**Session Management**:
- PostgreSQL-backed sessions for persistence across restarts
- 7-day session TTL
- HTTP-only, secure cookies
- Passport.js middleware integration

**Authorization Pattern**:
- `isAuthenticated` middleware on all protected API routes
- User ID extracted from JWT claims (`req.user.claims.sub`)
- Row-level security through userId foreign keys

**Fallback Strategy**: Guest mode using localStorage when not authenticated, allowing full feature access without login

## External Dependencies

### Third-Party Services

**Replit Auth (OpenID Connect)**
- Purpose: User authentication and identity management
- Integration: Passport.js with OpenID Client strategy
- Configuration: Environment variables `REPLIT_DOMAINS`, `ISSUER_URL`, `REPL_ID`, `SESSION_SECRET`

**Neon Database**
- Purpose: Serverless PostgreSQL hosting
- Integration: `@neondatabase/serverless` driver with WebSocket support
- Configuration: `DATABASE_URL` environment variable

### Key NPM Packages

**Frontend**:
- `@tanstack/react-query` - Server state management and caching
- `@radix-ui/*` - Unstyled accessible UI primitives (20+ components)
- `wouter` - Lightweight routing
- `react-hook-form` + `@hookform/resolvers` - Form validation
- `zod` - Runtime type validation
- `date-fns` - Date manipulation
- `tailwindcss` - Utility-first CSS framework
- `class-variance-authority` + `clsx` + `tailwind-merge` - Component variant management

**Backend**:
- `express` - Web server framework
- `passport` - Authentication middleware
- `openid-client` - OIDC integration
- `express-session` - Session management
- `connect-pg-simple` - PostgreSQL session store
- `drizzle-orm` - Type-safe ORM
- `drizzle-zod` - Zod schema generation from database schema

**Build Tools**:
- `vite` - Frontend build tool and dev server
- `esbuild` - Backend bundling
- `tsx` - TypeScript execution for development
- `drizzle-kit` - Database migrations and schema management

### Assets & External Resources

**Google Fonts**: 
- Inter (body text)
- Chakra Petch (display/headers)
- JetBrains Mono (monospace stats)

**Static Assets**: Hero images stored in `attached_assets/stock_images/`

### Development Tools

**Replit-Specific Plugins**:
- `@replit/vite-plugin-runtime-error-modal` - Error overlay
- `@replit/vite-plugin-cartographer` - Development tooling
- `@replit/vite-plugin-dev-banner` - Dev environment indicator