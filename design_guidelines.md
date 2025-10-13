# Level Up IRL - Design Guidelines

## Design Approach: Game-Inspired Reference System

**Selected Approach:** Reference-Based, drawing from gaming and gamification leaders (Discord, Habitica, Duolingo, Steam)

**Justification:** The project explicitly requires a "game-inspired design" for a gamer audience. Gaming UIs excel at creating engaging, achievement-focused experiences with clear visual feedback—perfect for habit tracking motivation.

**Core Principles:**
- Achievement-oriented visual language
- Clear progress feedback through visual indicators
- Comfortable dark environment for extended use
- Subdued excitement (chill, not aggressive)

## Color Palette

**Primary Colors (Dark Mode Foundation):**
- Background Base: 222 47% 11% (deep slate, almost black)
- Surface: 222 47% 15% (elevated panels)
- Surface Elevated: 222 47% 18% (cards, modals)

**Brand & Accent:**
- Primary (Level Up Teal): 180 75% 45% (energizing but not harsh)
- Secondary (XP Purple): 270 60% 55% (progression indicator)
- Success (Streak Green): 142 76% 36% (achievement celebrations)

**Text & Borders:**
- Text Primary: 210 40% 98%
- Text Secondary: 215 20% 65%
- Text Muted: 215 16% 47%
- Border Subtle: 215 28% 17%

## Typography

**Font Stack:**
- Primary: 'Inter' (Google Fonts) - clean, modern, excellent for data display
- Display/Headers: 'Chakra Petch' (Google Fonts) - subtle game-tech aesthetic without being aggressive
- Monospace: 'JetBrains Mono' - for XP values and stats

**Type Scale:**
- Hero/Level Display: text-5xl md:text-6xl font-bold
- Section Headers: text-2xl md:text-3xl font-semibold
- Habit Cards: text-lg font-medium
- Body/Stats: text-base
- Labels/Meta: text-sm text-muted

## Layout System

**Spacing Primitives:** Use Tailwind units: 2, 4, 6, 8, 12, 16
- Micro spacing (gaps, padding): 2, 4
- Component spacing: 6, 8
- Section spacing: 12, 16
- Never mix arbitrary values; stick to system

**Grid Structure:**
- Dashboard: 12-column grid (lg:grid-cols-12)
- Cards: 1 column mobile, 2-3 columns tablet+
- Max container width: max-w-7xl
- Breathing room: px-4 md:px-6 lg:px-8

## Component Library

### Navigation
- Fixed top navbar with glass-morphism effect (backdrop-blur-lg bg-surface/80)
- Logo with subtle glow effect on primary color
- User avatar/level indicator in top right
- Mobile: Hamburger menu with slide-in drawer

### Dashboard Cards
- Rounded corners: rounded-xl
- Subtle border: border border-border-subtle
- Hover state: hover:border-primary/40 transition-colors
- Background: bg-surface with subtle gradient overlay
- Drop shadow: shadow-lg shadow-black/20

### XP Progress Bars
- Height: h-3 (generous for visual impact)
- Background: bg-surface-elevated
- Fill gradient: from-primary to-secondary
- Rounded: rounded-full
- Smooth animation on value change
- Display current/max XP above bar

### Habit/Goal Cards
- Icon on left (Heroicons) with primary color
- Title: font-medium text-lg
- XP value in monospace: +50 XP (text-success)
- Checkbox/complete button with satisfying click state
- Recent streak indicator (🔥 3 days)

### Level System Display
- Circular progress ring (SVG) showing level progress
- Center: Large level number
- Outer ring: gradient stroke from primary to secondary
- Level name below (Beginner → Advanced → Master)

### Daily Boost/Quotes
- Card with subtle left border-accent (border-l-4 border-primary)
- Quote in italics, larger text
- Attribution in muted text
- Refresh icon to load new quote

### Forms/Input
- Input fields: dark background (bg-surface-elevated) with focus:ring-2 focus:ring-primary
- Buttons Primary: bg-primary text-white hover:bg-primary/90
- Buttons Secondary: border-2 border-primary text-primary hover:bg-primary/10

### Stats/Metrics
- Grid of stat cards
- Large number: text-3xl font-bold text-primary
- Label below: text-sm text-muted uppercase tracking-wide
- Icon: Heroicons with subtle color

### Shop/Premium Tab
- Card-based layout showing features
- "Coming Soon" badge with subtle animation
- Outline style buttons for non-active features

## Animations

Use sparingly for meaningful feedback only:
- Level up: scale + glow pulse effect (duration-500)
- XP gain: count-up number animation
- Streak milestone: subtle confetti or particle burst
- Card interactions: hover lift (translate-y-1)
- No distracting background animations

## Images

**Hero Section Image:**
- Include a large, impactful hero image depicting gaming/life balance
- Suggestions: Split-screen showing gamer at desk + person outdoors exercising, or stylized illustration of character "leveling up" in both digital and real worlds
- Treatment: Subtle gradient overlay (from-background/80 to-background) for text readability
- Position: Full-width, h-[60vh] md:h-[70vh]

**Motivational Section:**
- Smaller supporting images showing achievement/success moments
- Use subtle parallax effect on scroll

**Icons Throughout:**
- Heroicons for all UI elements (gaming controller, trophy, target, flame for streaks)
- Consistent sizing: w-6 h-6 for inline, w-8 h-8 for cards