# Party Game Design Guidelines

## Architecture Decisions

### Authentication
**Required** - This app has explicit multiplayer features, TikTok integration, and backend sync.

**Implementation:**
- Primary: TikTok OAuth (Login Kit) - featured prominently as the main login method
- Secondary: Apple Sign-In (required for iOS App Store compliance)
- Include guest mode for quick play without TikTok integration (limited to user-uploaded videos only)
- Login screen:
  - Large TikTok login button with official branding
  - Smaller Apple Sign-In button below
  - "Continue as Guest" text link at bottom
  - Privacy policy & terms of service links in footer
- Custom consent screens BEFORE OAuth flow explaining each TikTok scope:
  - Basic profile info (required)
  - Video access (optional - affects game modes available)
  - Liked videos (optional - enables personalized rounds)
- Profile screen must include:
  - TikTok connection status with disconnect option
  - Avatar (TikTok profile picture or generated party-themed avatars for guests)
  - Display name
  - Data management: Export data, Delete account (nested under Settings > Privacy > Delete Account with double confirmation)
  - Consent management dashboard showing granted TikTok scopes with revoke options

### Navigation
**Tab Bar Navigation** (4 tabs + Floating Action Button)

The app has 4 distinct feature areas with a core "Create Room" action:

1. **Home Tab** (house icon) - Dashboard showing active games, quick join
2. **Discover Tab** (compass icon) - Browse public rooms, trending game modes
3. **Profile Tab** (user icon) - User profile, TikTok connection, stats
4. **Settings Tab** (gear icon) - Privacy, notifications, account management

**Floating Action Button (FAB)** - Large circular "+" button fixed at center-bottom (overlapping tab bar) for "Create Room" action

**Modal Screens:**
- Join Room (PIN/QR entry) - presented as modal from Home
- Game Session (Lobby → Rounds → Results) - full-screen modal flow
- TikTok consent screens - modal sheets
- Permission explanation screens - modal sheets

### Screen Specifications

#### 1. Home Screen
**Purpose:** Quick access to active games and join functionality

**Layout:**
- Transparent navigation header with app logo (left) and notifications bell (right)
- ScrollView content with sections:
  - "Active Games" card list (if any ongoing sessions)
  - "Quick Join" prominent card with PIN input
  - "Recent Rooms" horizontal scroll
  - QR code scanner button
- Safe area: top = headerHeight + 24, bottom = tabBarHeight + FABHeight + 24

**Components:** 
- SearchBar (for room codes)
- Cards (game room previews with player count, host info)
- Button (scan QR)

#### 2. Create Room Screen (Modal)
**Purpose:** Configure new game session

**Layout:**
- Full-screen modal with custom header
- Header: Cancel (left), "Create Room" title (center), Create button (right, primary color, disabled until valid)
- ScrollableForm with sections:
  - Room name input
  - Game mode selector (cards: User Videos, Public Videos, TikTok Mode with lock icon if not connected)
  - Max players slider (2-10)
  - Round settings (count, time limit)
  - Privacy toggle (Private PIN / Public)
- Safe area: top = headerHeight + 16, bottom = insets.bottom + 16

#### 3. Lobby Screen (Modal, within game session flow)
**Purpose:** Pre-game waiting room showing connected players

**Layout:**
- Custom header: Leave button (left), Room PIN displayed prominently (center), Settings (right)
- Main content: Vertically scrolling player list
  - Host has crown icon
  - Each player shows avatar, name, ready status (checkmark)
  - Empty slots shown as placeholder cards
- Floating: "Start Game" button at bottom (host only, requires 2+ players ready)
- Share button to send invite link
- Safe area: top = 60, bottom = insets.bottom + 90 (for floating button)

**Components:**
- Player cards with avatars
- Floating primary button
- Share sheet integration

#### 4. Round Screen (Modal, within game session flow)
**Purpose:** Video playback and player selection for voting

**Layout:**
- No header (immersive video experience)
- Full-screen video player (16:9 aspect ratio, centered)
- Creator attribution overlay (bottom of video): TikTok username with verified badge
- Question overlay (top): "Who liked this video?" with round counter (1/10)
- After video plays: Player selection grid appears (bottom sheet slides up)
  - Grid of player avatars (2-3 columns depending on player count)
  - Selected player highlighted with color accent
- Confirm vote button (appears after selection)
- Safe area: Question overlay top = insets.top + 16

**Components:**
- Video player (custom controls: play/pause, mute only)
- Avatar grid
- Bottom sheet
- Timer progress bar (top edge)

#### 5. Reveal Screen (Modal, within game session flow)
**Purpose:** Show answer and scores with celebration animation

**Layout:**
- Non-scrollable, vertically centered content
- Animated reveal: Correct player's avatar scales in with confetti particle effect
- Scores updated with animation (numbers count up)
- "Who voted for them" mini list
- Points earned indicator (floating badge)
- "Next Round" button (auto-advances after 5s)
- Safe area: centered with 20px padding all sides

#### 6. Scoreboard Screen (Modal, end of game session)
**Purpose:** Final results and sharing

**Layout:**
- Custom header: "Game Over" title (center), Close (right)
- Scrollable leaderboard:
  - 1st place: Large card with gold accent, trophy icon
  - 2nd/3rd: Medium cards with silver/bronze
  - Remaining: Compact list items
- Floating: "Share Results" and "Play Again" buttons (stacked, bottom)
- Safe area: top = headerHeight + 16, bottom = insets.bottom + 120

#### 7. Profile Screen
**Purpose:** User identity and TikTok integration management

**Layout:**
- Transparent header with "Profile" title (center), Edit (right)
- ScrollView:
  - Avatar (large, centered, 120x120)
  - Display name (editable)
  - Stats cards (games played, win rate, total points)
  - TikTok connection card (Connect button or Connected status with manage option)
  - Manual video upload button (if TikTok not connected)
- Safe area: top = headerHeight + 24, bottom = tabBarHeight + 24

#### 8. Settings Screen
**Purpose:** App preferences, privacy, account management

**Layout:**
- Default navigation header with "Settings" title
- Scrollable list (grouped style):
  - Notifications section
  - Privacy section (with TikTok consents submenu)
  - Account section (Export Data, Delete Account nested)
  - About section (Privacy Policy, Terms, Version)
- Safe area: top = 16 (has opaque header), bottom = tabBarHeight + 16

## Design System

### Color Palette
**Primary Palette (Party/Energetic theme):**
- Primary: Vibrant purple (#8B5CF6) - CTAs, active states, accents
- Secondary: Electric blue (#3B82F6) - Links, info
- Success: Bright green (#10B981) - Correct answers, positive feedback
- Error: Warm red (#EF4444) - Wrong answers, destructive actions
- Warning: Amber (#F59E0B) - Alerts

**Neutral Palette:**
- Background: Pure black (#000000) for dark mode primary
- Surface: Dark gray (#1F2937) for cards
- Surface elevated: Lighter gray (#374151) for elevated cards
- Text primary: White (#FFFFFF)
- Text secondary: Light gray (#D1D5DB)
- Text tertiary: Medium gray (#9CA3AF)

**Game-Specific:**
- Correct vote: Success green with sparkle effect
- Wrong vote: Error red with shake animation
- Gold (1st): #FFD700
- Silver (2nd): #C0C0C0
- Bronze (3rd): #CD7F32

### Typography
- Primary font: System (SF Pro on iOS)
- Heading 1: 32px, Bold (Room creation, Game over)
- Heading 2: 24px, Semibold (Section headers)
- Heading 3: 20px, Semibold (Card titles)
- Body: 16px, Regular (Default text)
- Caption: 14px, Regular (Helper text, timestamps)
- Button: 16px, Semibold (All CTAs)

### Visual Design

**Icons:** Feather icons from @expo/vector-icons for UI elements. Official TikTok logo for OAuth buttons.

**Cards:**
- Rounded corners: 16px
- Background: Surface color (#1F2937)
- Border: 1px solid rgba(255,255,255,0.1) for subtle definition
- NO drop shadows on standard cards
- Hover/press state: Slight scale (0.98) + opacity (0.9)

**Buttons:**
- Primary: Solid purple, white text, 12px rounded corners, height 48px
- Secondary: Transparent with 1px white border, white text
- Text: No background, purple text
- Disabled: 40% opacity
- Press feedback: Scale to 0.96

**Floating Action Button:**
- Size: 64x64 circle
- Background: Primary purple
- Icon: White "+" 
- Position: Center-bottom, 16px above tab bar
- DROP SHADOW (exact specs):
  - shadowOffset: {width: 0, height: 4}
  - shadowOpacity: 0.20
  - shadowRadius: 8
  - shadowColor: #000000

**Animations:**
- Page transitions: Native modal slide (300ms ease-out)
- Score reveals: Count-up animation (500ms) with haptic feedback
- Confetti: Particle system on correct guess (1s duration)
- Loading states: Skeleton screens (shimmer effect)

**Video Player:**
- 16:9 aspect ratio, centered
- Custom controls overlay (semi-transparent black gradient at bottom)
- Creator attribution: Small card, bottom-left, with TikTok icon + username
- Mute button: top-right corner
- Progress bar: Thin line at very top edge

### Critical Assets
**Generate these unique assets:**
1. **App Icon:** Colorful party popper emoji-style icon on purple gradient background
2. **Party-Themed Guest Avatars (6 presets):**
   - Geometric party hat avatar (various colors: purple, blue, pink, green, yellow, orange)
   - Simple, fun, vector-style illustrations
   - Each should feel celebratory and playful
3. **Empty State Illustrations:**
   - No active games: Confetti and balloons illustration
   - No TikTok connection: TikTok logo with link icon
   - Waiting for players: Three avatar circles with loading animation
4. **Onboarding illustrations (3 screens):**
   - Screen 1: Group of friends with phones (party game concept)
   - Screen 2: Video with question marks (guessing game mechanic)
   - Screen 3: Trophy and scoreboard (competitive fun)

### Accessibility
- Dynamic Type: Support all text size categories
- VoiceOver: Complete labels for all interactive elements, game state announcements
- Color contrast: WCAG AA minimum (4.5:1 for normal text)
- Haptic feedback: Subtle vibrations for correct/wrong answers, round transitions
- Reduce motion: Disable confetti and scaling animations when enabled
- Video captions: Show TikTok's built-in captions when available