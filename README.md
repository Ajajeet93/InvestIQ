# InvestIQ — AI-Powered Investment Research Terminal

> An intelligent, full-stack investment research platform that uses a multi-step AI agent to analyze any publicly traded company and deliver a structured INVEST / AVOID verdict — powered by real-time market data, LangChain, Groq (Llama 3), and Google Gemini.

---

## Table of Contents

1. Project Overview
2. Architecture Diagram
3. Technology Stack
4. Project Structure
5. Frontend Detailed Breakdown
6. Backend Detailed Breakdown
7. AI Agent Pipeline
8. Database Schema
9. API Reference
10. Environment Variables
11. Setup and Installation
12. Testing
13. Security
14. Caching Strategy
15. Key Design Decisions

---

## 1. Project Overview

InvestIQ is a full-stack, AI-driven investment research terminal. A user types any company name (e.g. "Apple", "Tesla", "NVDA") and the system:

1. Resolves the company to its official stock ticker using Yahoo Finance.
2. Fetches real-time financial data from Finnhub (quotes, metrics, news, social sentiment) and Yahoo Finance (historical prices, analyst ratings, financials).
3. Enriches with a company background from Wikipedia.
4. Runs an LLM analysis using either Groq (Llama 3.1 8B) or Google Gemini (2.0 Flash), performing a structured 5-dimension deliberation (Valuation, Fundamentals, Risks, Contrarian Check, Time Horizon).
5. Generates a final structured verdict: INVEST or AVOID, with confidence score, 6-12 month target price range, summary, and specific risk list.
6. Streams all steps live to the browser via Server-Sent Events (SSE), so the user watches the agent "think" in real time.
7. Persists all session data, agent steps, and follow-up chat messages to a PostgreSQL database.
8. Enables follow-up chat — after the verdict, the user can ask contextual questions and the AI answers using the full research context.

The app supports both authenticated users (full history persistence, session replay) and guest mode (ephemeral local state).

---

## 2. Architecture Diagram

```
BROWSER (React 19 + Vite)
  AuthPage -> SearchPage -> LoadingPage -> ResultPage
  SideNav | TopBar | HistoryPage | SettingsPage
  ResultCard | Toast | Header | LoadingState
        |
        |  HTTP + SSE (text/event-stream)
        v
EXPRESS SERVER (Node.js ESM)
  POST /api/research       --> AI Agent Graph (graph.js)
  GET  /api/research/history
  GET  /api/research/:id
  POST /api/research/:id/chat --> Groq LLM (Llama 3.3 70B)
  POST /api/auth/register
  POST /api/auth/login
  GET  /api/health
        |
   +----+----------+-------------------+
   |               |                   |
PostgreSQL     Finnhub API         Yahoo Finance
(Neon/Local)   (quotes, metrics,   (search, chart,
               news, sentiment)    financials, analyst)
                                   Wikipedia API
                                   (company background)
                                   Groq / Gemini LLM
                                   (analysis + verdict)
```

---

## 3. Technology Stack

### 3.1 Frontend

| Technology | Version | Purpose |
|---|---|---|
| React | 19.0.0 | UI framework |
| Vite | 6.0.0 | Build tool and dev server |
| TailwindCSS | 3.4.0 | Utility-first CSS styling |
| Recharts | 3.9.2 | Price trajectory charts |
| react-markdown | 9.0.0 | Render LLM markdown output |
| Google Fonts | — | Hanken Grotesk, Inter, JetBrains Mono |
| Material Symbols | — | Icon set |

### 3.2 Backend

| Technology | Version | Purpose |
|---|---|---|
| Node.js (ESM) | — | Runtime (ES Modules) |
| Express | 5.2.1 | HTTP server and routing |
| LangChain Core | 1.2.2 | LLM orchestration primitives |
| @langchain/groq | 1.3.1 | Groq (Llama 3) LLM client |
| @langchain/google-genai | 2.2.0 | Google Gemini LLM client |
| @langchain/langgraph | 1.4.7 | Agent graph framework |
| @google/genai | 2.11.0 | Google AI SDK |
| yahoo-finance2 | 3.15.4 | Yahoo Finance data |
| axios | 1.18.1 | HTTP requests to Finnhub and Wikipedia |
| zod | 4.4.3 | Schema validation for LLM structured output |
| pg | 8.22.0 | PostgreSQL client (node-postgres) |
| bcryptjs | 3.0.3 | Password hashing |
| jsonwebtoken | 9.0.3 | JWT auth tokens |
| express-rate-limit | 8.5.2 | Rate limiting |
| dotenv | 17.4.2 | Environment variable loading |
| sharp | 0.35.3 | Image processing utility |
| vitest | 4.1.10 | Unit test runner |

### 3.3 External APIs

| API | Free Tier | Used For |
|---|---|---|
| Finnhub | Yes | Real-time quotes, financial metrics, news, social sentiment |
| Yahoo Finance | Yes | Company search/ticker resolution, historical prices, analyst ratings, full financials |
| Google Gemini | Yes | LLM analysis (gemini-2.0-flash) |
| Groq | Yes | LLM analysis (llama-3.1-8b-instant) and chat (llama-3.3-70b-versatile) |
| Wikipedia | Public | Company background / context |


---

## 4. Project Structure

```
InvestIQ/
+-- client/                          # React frontend (Vite)
¦   +-- index.html                   # HTML entry point, dark theme, Google Fonts
¦   +-- vite.config.js               # Vite config with /api proxy
¦   +-- tailwind.config.js           # TailwindCSS theme/token config
¦   +-- postcss.config.js            # PostCSS setup
¦   +-- .env.example                 # Client env template
¦   +-- public/                      # Static assets (favicon etc.)
¦   +-- src/
¦       +-- main.jsx                 # React DOM entry point
¦       +-- App.jsx                  # Root component (state machine)
¦       +-- api.js                   # All API calls (SSE stream, history, chat)
¦       +-- index.css                # Global styles + Tailwind directives
¦       +-- assets/                  # Images, SVGs
¦       +-- components/
¦       ¦   +-- AuthPage.jsx         # Login / Register / Guest mode
¦       ¦   +-- Header.jsx           # Minimal page header
¦       ¦   +-- HistoryPage.jsx      # Past research sessions list
¦       ¦   +-- LoadingPage.jsx      # Live agent step stream viewer
¦       ¦   +-- LoadingState.jsx     # Skeleton loading state
¦       ¦   +-- ResultCard.jsx       # Compact session summary card
¦       ¦   +-- ResultPage.jsx       # Full analysis result + chat
¦       ¦   +-- SearchPage.jsx       # Company search input + recent analyses
¦       ¦   +-- SettingsPage.jsx     # User profile, provider selection, logout
¦       ¦   +-- SideNav.jsx          # Collapsible left navigation sidebar
¦       ¦   +-- Toast.jsx            # Notification toast component
¦       ¦   +-- TopBar.jsx           # Top navigation bar with bell and user icon
¦       +-- hooks/                   # Custom React hooks (reserved)
¦       +-- utils/
¦           +-- historyMapper.js     # Maps raw DB history entry to UI model
¦
+-- server/                          # Express backend (Node ESM)
    +-- package.json                 # Server dependencies and scripts
    +-- .env.example                 # Server env template
    +-- crop.cjs                     # Utility script
    +-- src/
        +-- index.js                 # Server entry point, middleware, route mounting
        +-- agent/
        ¦   +-- graph.js             # Core AI agent pipeline (5-step graph)
        +-- api/
        ¦   +-- auth.js              # /api/auth routes (register, login)
        ¦   +-- middleware.js        # JWT auth middleware (strict + optional)
        +-- config/
        ¦   +-- db.js                # PostgreSQL connection pool (node-postgres)
        +-- db/
        ¦   +-- init.js              # DB initializer (runs schema.sql)
        ¦   +-- queries.js           # All SQL query functions
        ¦   +-- schema.sql           # Full database schema (DDL)
        +-- routes/
        ¦   +-- research.js          # /api/research routes (SSE + history)
        ¦   +-- chat.js              # /api/research/:id/chat routes
        +-- services/
        ¦   +-- yahooFinance.js      # Yahoo Finance wrapper (search + financials)
        +-- tests/
            +-- auth.test.js         # JWT middleware unit tests
            +-- api.test.js          # External API integration tests
            +-- cache.test.js        # In-memory cache unit tests
            +-- context.test.js      # Context assembly tests
            +-- llm.test.js          # LLM chain unit tests
```

---

## 5. Frontend Detailed Breakdown

### 5.1 Entry Point — index.html and main.jsx

1. **index.html** sets `class="dark"` on the `<html>` tag by default to force dark mode immediately. Before CSS loads, an inline `<style>` sets `background: #111318; color: #e2e2e8` to prevent a white flash on load.
2. **Fonts loaded**: Hanken Grotesk (headings), Inter (body), JetBrains Mono (code/terminal text), Material Symbols Outlined (icons). All loaded from Google Fonts CDN.
3. **main.jsx** bootstraps React 19 with `ReactDOM.createRoot` and renders `<App />`.

---

### 5.2 Root Component — App.jsx — Application State Machine

`App.jsx` is the central state machine for the entire application. It owns all top-level state:

#### State Variables

| State | Type | Description |
|---|---|---|
| token | string or null | JWT auth token (persisted to localStorage as 'investiq_token') |
| isGuest | boolean | Whether user chose guest mode (bypasses auth) |
| user | object or null | User profile from JWT payload: id, name, email |
| navPage | string | Active navigation page: 'research', 'history', 'settings' |
| phase | string | UI phase: 'idle', 'loading', 'result', 'error' |
| sidebarOpen | boolean | Controls sidebar collapsed (72px) or expanded (240px) |
| query | string | The company name the user searched for |
| steps | array | Agent step events streamed from backend via SSE |
| streamText | string | Accumulated LLM token stream text for live console |
| verdict | object or null | Final result payload from the research agent |
| sessionId | string or null | UUID of current research session (from DB) |
| errMsg | string | Error message if phase equals 'error' |
| history | array | Past research sessions list |
| notifications | array | In-app notification items for the bell icon |

#### Key Functions

**1. handleSearch(companyName, provider)**
Called when user submits a company name from SearchPage:
- Resets all transient state (steps, streamText, verdict, sessionId, errMsg).
- Sets phase to 'loading' and navPage to 'research'.
- Calls streamResearch() from api.js which opens an SSE connection.
- Processes SSE events:
  - session: stores sessionId in state
  - step: appends to steps array
  - stream: concatenates to streamText
  - verdict: sets verdict, sets phase to 'result', creates notification
  - error: sets errMsg, sets phase to 'error'
- On verdict received: fires native browser Notification (if permission granted).
- If authenticated: refreshes history from DB via fetchHistory().
- If guest: patches local history state with the new entry.

**2. handleLogout()**
- Removes 'investiq_token' and 'investiq_user' from localStorage.
- Resets token, user, isGuest, history, phase to defaults.

**3. renderContent()**
The internal routing function:
- navPage === 'settings' renders SettingsPage
- navPage === 'history' renders HistoryPage
- phase === 'idle' or 'error' renders SearchPage with optional error message
- phase === 'loading' renders LoadingPage with live steps and stream text
- default (phase === 'result') renders ResultPage

**4. Auth Gate**
If no token AND not guest, renders AuthPage instead of the main layout. The main layout consists of SideNav + TopBar + main content area.

#### Layout Structure
- SideNav: fixed left sidebar, width toggles between 240px and 72px.
- Main area: `margin-left` matches sidebar width with `transition-all` for smooth collapse animation.
- TopBar: fixed top bar with status indicator, notifications, user icon.
- `<main>`: scrollable content area rendering the active page.

---

### 5.3 API Client — api.js

All backend communication is centralized here. Three exported functions:

#### streamResearch(companyName, provider, onEvent)

- Uses the browser `fetch` API with a POST to `/api/research`.
- Attaches `Authorization: Bearer <token>` header if a token exists in localStorage.
- Body: `{ companyName, provider }` where provider is 'groq' or 'gemini'.
- Reads the response as a Server-Sent Events (SSE) stream using `ReadableStream` + `TextDecoder`.
- Maintains a `buffer` string and splits on newlines to parse `data: {...}` lines.
- Calls `onEvent(parsedJSON)` for each valid SSE line.
- Returns an abort function: `() => controller.abort()` using AbortController.

#### fetchHistory()

- Sends `GET /api/research/history` with Authorization header.
- Returns the array of past session objects from the database.
- Returns an empty array on any error (never throws).

#### sendChatMessage(sessionId, message, signal)

- Sends `POST /api/research/:id/chat` with Authorization header and optional AbortSignal.
- Body: `{ message }` string.
- On success: returns `{ reply }` string.
- On HTTP error: throws with the server's error message.

---

### 5.4 Components — Detailed Breakdown

#### AuthPage.jsx — Authentication Screen

**Purpose**: The app's entry gate. Renders before the main layout if not authenticated and not guest.

**Features**:
- Dual-mode form with animated tab switching between Login and Register.
- Register tab: collects name, email, password. POSTs to /api/auth/register. On success stores token + user object in localStorage and calls onAuthSuccess(token, user).
- Login tab: collects email, password. POSTs to /api/auth/login. Same post-auth logic.
- "Continue as Guest" button: calls onGuest() which sets isGuest = true in App, skipping auth entirely.
- Displays server error messages inline below the form.
- All fields validated client-side for emptiness before submitting.

---

#### SearchPage.jsx — Company Search Input

**Purpose**: The home/search screen. Entry point for running a new analysis.

**Features**:
1. Centered search input where user types any company name, ticker, or partial name (e.g. "Apple", "TSLA", "Nvidia", "Infosys").
2. Submit on Enter key or button click.
3. Provider selector toggle: Groq (described as "Fast & Free, Llama 3.1 8B") or Gemini (described as "Deep Reasoning, Gemini 2.0 Flash"). Selected provider is passed to handleSearch in App.
4. Recent analyses section: shows up to 3 past ResultCard components from history for quick re-run with one click.
5. Displays error message passed from App when phase === 'error'.

---

#### LoadingPage.jsx — Live Agent Console

**Purpose**: Shows while phase === 'loading'. Renders the agent running in real time.

**Features**:
1. Company query banner at the top.
2. Agent step timeline — a vertical list of steps showing:
   - Spinner (animated) for steps with status 'running'.
   - Green checkmark for steps with status 'completed'.
   - Step label text (e.g. "Gathering Market Data, Sentiment & Company Background").
   - Step data preview (e.g. resolved ticker) when available.
3. LLM thought stream panel: a terminal-style scrolling text area showing the raw character-by-character stream of the AI deliberation text as it arrives. Styled with JetBrains Mono font.
4. The 4 agent steps that appear:
   - resolveCompany: "Resolving Entity" -> "Entity Resolved"
   - fetchFinancials: "Gathering Market Data, Sentiment & Company Background" -> "Data Gathered"
   - analyzeCompany: "LLM Analysis (GROQ or GEMINI)" -> "Analysis Complete" (streams live text)
   - generateVerdict: "Generating Final Verdict" -> "Verdict Generated"

---

#### ResultPage.jsx — Full Analysis Dashboard

**Purpose**: The main result view. Shows all collected data, the AI verdict, and provides the follow-up chat interface.

**Features**:

**1. Company Header Section**
- Company name and ticker symbol (large heading).
- Niche/industry descriptor.
- Three meta chips: CEO name, Founded year, Headquarters city.

**2. Signal Badge**
- Large INVEST (green) or AVOID (red) badge with confidence percentage.
- e.g. "INVEST — 82%"

**3. Price and Target**
- Current stock price (live from Finnhub).
- AI-predicted 6-12 month target price range (e.g. "$180 - $210").

**4. Financial Metrics Grid**
Eight key metrics displayed in a 2x4 or 4x2 grid:
- Current Price
- Day High
- Day Low
- Open
- Previous Close
- 52-Week High
- 52-Week Low
- P/E Ratio
- Market Cap

**5. Price Trajectory Chart (Recharts)**
- LineChart with two series:
  - Historical: last 6 months of daily close prices (solid line).
  - Projected: next 6 months of simulated price points (dashed line, different color).
- ReferenceLine at "Today" to visually separate historical from projected.
- Custom tooltip showing date and price.
- Responsive container adapts to screen width.

**6. AI Analysis Summary**
- The 75-100 word plain English verdict summary rendered with react-markdown.
- Color-coded border: green for INVEST, red for AVOID.

**7. Pros and Risks Lists**
- Pros: green checkmark bullets (market leadership, revenue growth, innovation — currently mock data, intended for future LLM extraction).
- Risks: red X bullets — actual risks from LLM structured output (3-5 specific, company-relevant risks).

**8. Agent Step Log (Collapsible)**
- Expandable section showing all 4 agent steps with their raw output data.
- Useful for transparency and debugging.

**9. Follow-up Chat Panel**
- Full chat interface at the bottom of the page.
- Shows message history with user (right-aligned) and AI (left-aligned) bubbles.
- Text input with Send button at the bottom.
- While AI is responding: shows a "typing..." indicator with animated dots.
- On send: calls sendChatMessage(sessionId, message, abortSignal) from api.js.
- On component unmount: aborts any in-flight request via AbortController ref.
- If no sessionId (guest mode or error): falls back to mock response mode.
- Auto-scrolls to latest message when new messages are added.
- Scrolls to TOP of page on initial mount (window.scrollTo instant) so user sees the verdict first.

---

#### HistoryPage.jsx — Research History

**Purpose**: Shows a list of all past research sessions.

**Features**:
1. Grid of ResultCard components, one per session.
2. Each card shows: company name, ticker, verdict badge (INVEST/AVOID), confidence score, analysis summary snippet, timestamp.
3. Re-run button on each card: calls onRerun(ticker) which triggers a new handleSearch with that ticker.
4. If guest mode: shows a message asking user to log in to see persistent history.
5. Empty state message if no history entries.

---

#### SideNav.jsx — Collapsible Left Sidebar

**Purpose**: Primary navigation of the app.

**Features**:
1. Three nav items: Research (home icon), History (clock icon), Settings (gear icon).
2. Toggle button to collapse/expand:
   - Expanded: 240px wide, shows icon + label text.
   - Collapsed: 72px wide, shows icon only.
   - Smooth CSS transition (transition-all duration-300).
3. "New Analysis" button at the top to call onNewAnalysis() resetting to idle state.
4. User info at the bottom: avatar initials circle + name + email (in expanded mode).
5. Active page highlighted with accent color.

---

#### TopBar.jsx — Top Navigation Bar

**Purpose**: Secondary nav / status bar at the top of every page.

**Features**:
1. Hamburger menu icon: toggles sidebar open/closed via onMenuClick.
2. App title "InvestIQ Terminal" as breadcrumb.
3. Agent status indicator (conditionally rendered):
   - "Agent Active" with pulsing green dot when phase === 'loading'.
   - "Analysis Complete" with static green dot when phase === 'result'.
4. Notification bell icon:
   - Shows unread count badge (red) when there are unread notifications.
   - Clicking opens a dropdown list of notifications (title, message, time).
   - "Mark all read" button calls onMarkRead callback.
5. User avatar circle: clicking navigates to Settings page.

---

#### SettingsPage.jsx — User Settings

**Purpose**: User profile management and app preferences.

**Features**:
1. Displays current user's name and email.
2. Shows account creation date (if available).
3. Provider preference section (Groq vs Gemini).
4. Logout button: calls onLogout() which clears all auth state.
5. Guest mode indicator: shows a message if user is in guest mode with a prompt to sign up.

---

#### ResultCard.jsx — Session Summary Card

**Purpose**: Compact summary of a single research session. Used in SearchPage (recent analyses) and HistoryPage (full history).

**Displays**:
- Company ticker (prominent, bold).
- Full company name.
- Verdict badge: green "INVEST" or red "AVOID" pill.
- Confidence percentage.
- One-line summary snippet.
- Relative timestamp (e.g. "2 hours ago").
- Current stock price if available.
- Re-run button.

---

#### Toast.jsx — Notification Toast

**Purpose**: Small pop-up notification that appears briefly.

**Features**:
- Appears in a corner of the screen.
- Shows title + message text.
- Auto-dismisses after N seconds.
- Smooth fade-in/fade-out animation.

---

#### LoadingState.jsx — Skeleton Loader

**Purpose**: Placeholder UI while data is being fetched.

**Features**:
- Animated shimmer/pulse effect over placeholder rectangles.
- Mimics the shape of the actual content that will appear.
- Used within pages that load data asynchronously.

---

#### Header.jsx — Minimal Page Header

**Purpose**: Simple titled header bar used within certain sub-pages.

**Features**:
- Renders a page title as an h2 or h3.
- Optional subtitle text.
- Styled with the app's design tokens.

---

### 5.5 Utilities — utils/historyMapper.js

**Purpose**: Normalizes the raw database session rows returned by the backend API into the shape expected by UI components.

**Maps**:
- `company_name` -> `companyName`
- `financial_data` -> `financialData`
- `created_at` -> `createdAt` (formatted as relative or absolute timestamp)
- Ensures `ticker`, `verdict`, `confidence`, `summary` all exist with appropriate fallbacks.
- Returns a clean, UI-safe object ready to be passed to ResultCard or HistoryPage.

---

### 5.6 Styling — index.css and tailwind.config.js

1. **TailwindCSS v3** is the primary styling approach with a fully custom theme.
2. `tailwind.config.js` defines custom color tokens used across all components:
   - `background`: the main dark background (#111318 range).
   - `on-background`: primary text color.
   - `surface`: card/panel background color.
   - `primary-fixed-dim`: the accent green used for INVEST signals.
   - `signal-red`: the accent red used for AVOID signals.
   - Various surface variants for depth hierarchy.
3. `index.css` contains:
   - Tailwind `@tailwind base/components/utilities` directives.
   - Custom CSS for scrollbar styling.
   - Global animation keyframes (shimmer, pulse, fade-in).
   - Base font settings pointing to the Google Fonts loaded in index.html.
4. Dark mode is applied at the `<html>` level (class="dark") making it always-dark by default.


---

## 6. Backend Detailed Breakdown

### 6.1 Server Entry Point — src/index.js

1. Loads all environment variables via dotenv at startup.
2. Creates Express 5 app instance.
3. Configures global middleware:
   - CORS: allows only the origin configured in CLIENT_URL env var (default: http://localhost:5173). Credentials are allowed (for cookie-based auth if added later).
   - express.json(): parses JSON request bodies for all routes.
4. Mounts route modules:
   - /api/auth routes from src/api/auth.js (register and login).
   - /api/research routes from src/routes/research.js (SSE research stream and history).
   - /api/research routes from src/routes/chat.js (follow-up chat endpoints).
5. Health check endpoint: GET /api/health returns { status: 'ok', timestamp: new Date().toISOString() }.
6. Startup async function:
   - Calls testConnection() from db.js to verify PostgreSQL connectivity.
   - Logs a warning if DB not connected (server still starts — research still works, just history won't persist).
   - Starts HTTP server listening on PORT (default 3001).
   - Logs URLs for health check and DB status.

---

### 6.2 Authentication — src/api/auth.js

All auth routes are mounted at /api/auth. Uses bcryptjs for password hashing and jsonwebtoken for JWT signing.

#### POST /api/auth/register

1. Reads `name`, `email`, `password` from request body.
2. Validates all three fields are present; returns 400 Bad Request if missing.
3. Queries `users` table for existing email; returns 409 Conflict if email already registered.
4. Generates bcrypt salt (10 rounds) and hashes the password.
5. Inserts new user into `users` table (id, name, email, password_hash). Returns the new user row.
6. Signs a JWT with payload: `{ id, name, email, token_version: 0 }`, secret from JWT_SECRET env var, expires in 7 days.
7. Returns HTTP 201 with `{ token, user: { id, name, email } }`.

#### POST /api/auth/login

1. Reads `email` and `password` from request body.
2. Validates both are present; returns 400 if missing.
3. Fetches full user row from `users` table by email.
4. Returns 401 Invalid credentials if user not found (intentionally vague to prevent email enumeration).
5. Calls bcrypt.compare(password, user.password_hash). Returns 401 if no match.
6. Signs JWT with same payload structure, includes `token_version` from DB (handles older accounts without it via fallback to 0).
7. Returns HTTP 200 with `{ token, user: { id, name, email } }`.

---

### 6.3 JWT Middleware — src/api/middleware.js

Provides two middleware functions for protecting routes.

#### authenticateToken(req, res, next) — Strict Authentication

1. Reads `Authorization` header. Extracts the token part from "Bearer TOKEN" format.
2. If no token: immediately returns HTTP 401 Unauthorized.
3. Calls `jwt.verify(token, JWT_SECRET)`. If verification fails (expired, tampered, wrong secret): returns HTTP 403 Forbidden.
4. Database revocation check: queries `SELECT token_version FROM users WHERE id = $1` using the decoded user's id.
   - If user not found in DB: returns HTTP 403.
   - If DB token_version does not match the JWT's token_version field: returns HTTP 403 (token revoked).
5. Attaches the decoded user object to `req.user` and calls next().

#### optionalAuthenticateToken(req, res, next) — Permissive Authentication

1. Runs the same verification logic as authenticateToken.
2. On any failure (missing token, verification error, revocation): does NOT block the request. Instead sets `req.user = null`.
3. Calls next() in all cases.
4. Used on POST /api/research to allow both authenticated users (req.user set) and guests (req.user = null) to run analyses.

---

### 6.4 Research Route — src/routes/research.js

#### POST /api/research — Start a New Research Analysis (SSE Stream)

**Middleware applied**: researchLimiter (rate limit), optionalAuthenticateToken.

**Rate Limit**: 10 requests per IP per 15-minute window.

**Process**:

1. Reads `companyName` (required) and `provider` (optional, default 'groq') from request body.
2. Validates companyName is a non-empty string; returns 400 if invalid.
3. Sets SSE response headers:
   - Content-Type: text/event-stream
   - Cache-Control: no-cache
   - Connection: keep-alive
   - X-Accel-Buffering: no (disables Nginx proxy buffering for live streaming)
4. Calls res.flushHeaders() to immediately start the response.
5. Creates a research session in DB: calls createSession(req.user?.id || null, companyName). The user_id is null for guests.
6. Sends first SSE event to client: { type: 'session', sessionId, companyName }.
7. Defines the `onStep` callback that is passed to the AI agent:
   - If data contains a 'chunk' key: sends { type: 'stream', text: data.chunk } SSE event (live LLM token, not saved to DB).
   - Otherwise: sends { type: 'step', step, label, status, data } SSE event.
   - DB tracking:
     - status === 'running': calls createStep() to insert a research_steps row.
     - status === 'completed': calls completeStep() to update the step with result data.
     - status === 'failed': calls failStep() to mark the step as failed.
     - DB errors here are caught and logged but do NOT fail the research (DB is non-critical for the SSE stream).
8. Calls runResearchAgent(companyName, sessionId, onStep, provider) from agent/graph.js.
9. On result.error: calls failSession(). Sends { type: 'error', message } and { type: 'done' } SSE events. Ends response.
10. On success:
    - Calls updateSessionCompanyInfo() to store ticker, sector, industry in the DB.
    - Calls completeSession() to mark status='completed', store verdict, confidence, summary, financial_data JSON, and full research_context JSON.
    - Sends { type: 'verdict', verdict, companyInfo, financialData, companyAnalysis, riskAssessment } SSE event.
    - Sends { type: 'done' } SSE event and calls res.end().

#### GET /api/research/history — Fetch User's Research History

- Middleware: authenticateToken (requires JWT).
- Calls getSessionHistory(req.user.id, 30) to get the last 30 sessions for the user.
- Returns JSON array of session summary objects.

#### GET /api/research/:id — Fetch a Specific Session

- Middleware: authenticateToken.
- Calls getSession(req.params.id) which returns the session + all steps + all chat messages.
- Returns 404 if session not found.
- Returns the full session object as JSON.

---

### 6.5 Chat Route — src/routes/chat.js

#### POST /api/research/:id/chat — Send a Follow-up Chat Message

**Process**:

1. Validates `message` body is a non-empty string; returns 400 if not.
2. Fetches the session from DB using getSession(id); returns 404 if not found.
3. Returns 400 if session.status is not 'completed' (chat only available after analysis finishes).
4. Saves user message: calls addChatMessage(id, 'user', message).
5. Fetches the last 4 chat messages for conversation context via getChatHistory(id).
6. Builds a detailed system prompt for the LLM containing:
   - Full company info (ticker, sector, industry, name).
   - Detailed financial data table: current price, target price (from LLM verdict), 52-week high/low, day high/low, open, prev close, market cap, P/E ratio, revenue growth, profit margins, debt-to-equity, free cash flow.
   - Full company analysis text from research_context.
   - Risk assessment from research_context.
   - Investment verdict and confidence score.
   - CEO, founded, headquarters, niche meta fields.
   - Recent 4 chat messages as conversation history.
   - Instruction to be "EXTREMELY CONCISE" (2-3 sentences max).
7. Sets up a disconnect handler: listens for req 'close' event, sets isAborted flag.
8. Creates a ChatGroq instance with model 'llama-3.3-70b-versatile', temperature 0.3.
   - NOTE: Groq is used here (not Gemini) specifically to avoid Google rate limit issues with large context prompts.
9. Invokes the LLM with messages array (SystemMessage + recent chat history messages + current question as HumanMessage).
10. If client disconnected before response: logs and returns without saving.
11. Saves assistant reply: calls addChatMessage(id, 'assistant', reply).
12. Returns { reply: response.content } as JSON.

#### GET /api/research/:id/chat — Fetch Chat History

- Calls getChatHistory(sessionId) for all chat messages.
- Returns array of message objects { id, session_id, role, content, created_at } ordered by time.

---

### 6.6 Yahoo Finance Service — src/services/yahooFinance.js

A structured wrapper around the yahoo-finance2 npm package.

#### searchCompany(companyName) — Ticker Resolution

1. Calls yahooFinance.search(companyName, { newsCount: 0 }) to minimize response size.
2. Filters results to only those with quoteType === 'EQUITY' and a symbol — excluding funds, ETFs, indices.
3. Returns the first (best) match as { ticker, name, exchange }.
4. Returns null if no equity matches found or on any error.

#### getFinancialData(ticker) — Comprehensive Financial Fetch

Runs 3 parallel requests via Promise.all:

**Request 1 — yahooFinance.quote(ticker)**
Returns real-time price data:
- regularMarketPrice (current price)
- regularMarketPreviousClose
- regularMarketChange, regularMarketChangePercent
- fiftyTwoWeekHigh, fiftyTwoWeekLow
- fiftyDayAverage, twoHundredDayAverage
- marketCap, regularMarketVolume, averageDailyVolume3Month
- dividendYield, dividendRate, beta

**Request 2 — yahooFinance.quoteSummary(ticker, { modules: [...] })**
Four modules:
- summaryProfile: sector, industry, website, longBusinessSummary, fullTimeEmployees, country.
- financialData: totalRevenue, revenueGrowth, grossMargins, operatingMargins, profitMargins, ebitda, totalDebt, totalCash, debtToEquity, currentRatio, returnOnEquity, returnOnAssets, freeCashflow, operatingCashflow, targetMeanPrice, targetHighPrice, targetLowPrice, recommendationMean, recommendationKey, numberOfAnalystOpinions, earningsGrowth.
- defaultKeyStatistics: trailingPE, forwardPE, pegRatio, priceToBook, priceToSalesTrailing12Months, enterpriseValue, enterpriseToRevenue, enterpriseToEbitda, beta, earningsQuarterlyGrowth, payoutRatio.
- earnings: quarterly earnings data.

**Request 3 — yahooFinance.chart(ticker, { period1: 180 days ago, interval: '1d' })**
- Returns daily OHLCV data for the last 180 days.
- Mapped to { date, close, volume } array.
- Falls back to empty array if chart data is unavailable.

**Output**: A unified object with 40+ normalized fields. All null-safe with || null fallbacks.

#### Helper Utilities
- `formatNumber(num)`: Converts large numbers to human-readable format. >= 1T -> "3.21T", >= 1B -> "156.73B", >= 1M -> "45.23M", >= 1K -> "1.23K", else 2 decimal places.
- `formatPercent(num)`: Multiplies by 100 and appends "%" to convert decimal ratios.

---

### 6.7 Database Config — src/config/db.js

1. Creates a `pg.Pool` (connection pool) using the DATABASE_URL from environment.
2. Pool configuration:
   - max: 10 concurrent connections.
   - idleTimeoutMillis: 30000 (30 seconds before idle connections are closed).
   - connectionTimeoutMillis: 20000 (20 seconds to wait for a connection — increased specifically to allow Neon serverless DB "cold starts" which can take up to 5-10 seconds).
3. SSL detection: if DATABASE_URL contains 'neon.tech', enables SSL with rejectUnauthorized: false (Neon uses self-signed certs).
4. Pool error event handler: logs unexpected errors to console but does NOT crash the server process.
5. Exports:
   - `pool` as default export (used by all query functions and middleware).
   - `testConnection()`: acquires a client, runs `SELECT NOW()`, releases it. Returns true on success, false on failure.

---

### 6.8 Database Queries — src/db/queries.js

All SQL is parameterized to prevent injection. All functions are async and use the shared pool.

#### Research Sessions

**createSession(userId, companyName)**
- INSERT INTO research_sessions (user_id, company_name, status) VALUES ($1, $2, 'running') RETURNING *
- userId may be null (guest sessions).
- Returns the full new row including auto-generated UUID id.

**updateSessionCompanyInfo(sessionId, { ticker, sector, industry })**
- UPDATE research_sessions SET ticker = $2, sector = $3, industry = $4 WHERE id = $1
- Called after step 1 (resolveCompany) completes.

**completeSession(sessionId, { verdict, confidence, summary, financialData, researchContext })**
- UPDATE research_sessions SET verdict, confidence, summary, financial_data, research_context, status='completed', completed_at=NOW() WHERE id = $1
- financialData and researchContext are stored as JSONB via JSON.stringify().

**failSession(sessionId, errorMessage)**
- UPDATE research_sessions SET status='failed', error_message=$2, completed_at=NOW() WHERE id = $1

**getSession(sessionId)**
- SELECT * FROM research_sessions WHERE id = $1
- Then SELECT * FROM research_steps WHERE session_id = $1 ORDER BY started_at
- Then SELECT * FROM chat_messages WHERE session_id = $1 ORDER BY created_at
- Returns merged object: { ...session, steps: [...], chatMessages: [...] }
- Returns null if session not found.

**getSessionHistory(userId, limit)**
- SELECT id, company_name, ticker, sector, verdict, confidence, summary, status, created_at, financial_data FROM research_sessions WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2
- Returns lightweight rows (no heavy JSONB research_context) for the history list.

#### Research Steps

**createStep(sessionId, stepName, stepLabel)**
- INSERT INTO research_steps (session_id, step_name, step_label, status) VALUES ($1, $2, $3, 'running') RETURNING *

**completeStep(stepId, stepData)**
- UPDATE research_steps SET status='completed', step_data=$2, completed_at=NOW() WHERE id = $1
- stepData stored as JSONB.

**failStep(stepId)**
- UPDATE research_steps SET status='failed', completed_at=NOW() WHERE id = $1

#### Chat Messages

**addChatMessage(sessionId, role, content)**
- INSERT INTO chat_messages (session_id, role, content) VALUES ($1, $2, $3) RETURNING *
- role must be 'user' or 'assistant' (enforced by DB CHECK constraint).

**getChatHistory(sessionId)**
- SELECT * FROM chat_messages WHERE session_id = $1 ORDER BY created_at
- Returns all messages in chronological order.


---

## 7. AI Agent Pipeline

The agent in `src/agent/graph.js` implements a sequential 5-step pipeline. Each step emits progress via the `onStep(stepName, label, status, data)` callback which streams updates to the client in real time.

The agent function signature: `runResearchAgent(companyName, sessionId, onStep, provider)` where provider is 'groq' or 'gemini'.

---

### Step 0 — LLM Initialization

Before any steps run, the appropriate LLM is initialized based on the `provider` parameter:

**Groq (default)**:
- Uses ChatGroq from @langchain/groq.
- Model: llama-3.1-8b-instant.
- Temperature: 0.2 (low randomness for consistent financial analysis).
- Requires GROQ_API_KEY env var.

**Gemini**:
- Uses ChatGoogleGenerativeAI from @langchain/google-genai.
- Model: gemini-2.0-flash.
- Temperature: 0.2.
- Requires GOOGLE_API_KEY or GEMINI_API_KEY env var.

---

### Step 1 — resolveCompany

**Purpose**: Convert free-text user input into a canonical stock ticker and company name.

**Emits**: onStep('resolveCompany', 'Resolving Entity', 'running') then onStep('resolveCompany', 'Entity Resolved', 'completed', { ticker, name }).

**Process**:
1. Validates userInput is non-empty.
2. Calls searchCompany(query) from yahooFinance.js.
3. If company not resolved: throws a descriptive error that the frontend shows to the user.
4. Stores { ticker, officialName } in agent state as `companyInfo`.

**Why Yahoo Finance for resolution?** Yahoo Finance's search endpoint is the most reliable free-tier resolver that handles common name variants, partial names, and direct tickers.

---

### Step 2 — fetchFinancials (Context Assembly)

**Purpose**: Gather all available market data, sentiment, and background information in parallel.

**Emits**: onStep('fetchFinancials', 'Gathering Market Data, Sentiment & Company Background', 'running') then onStep('fetchFinancials', 'Data Gathered', 'completed', financialData).

**Calls `assembleContext(ticker, companyName)` which runs 4 fetches in parallel using Promise.allSettled:**

#### Fetch A — fetchFinnhubCore(ticker) — Cached 60 seconds

Makes 3 Finnhub API calls in parallel:
- GET /api/v1/quote: returns { c: currentPrice, o: open, h: high, l: low, pc: prevClose }.
- GET /api/v1/stock/metric?metric=all: returns 100+ financial metrics including peExclExtraTTM, marketCapitalization, 52WeekHigh, 52WeekLow, and many others.
- GET /api/v1/company-news (last 30 days): returns up to 3 articles, each truncated to 300 characters (headline + summary). Failures here are caught gracefully and return an empty string.

#### Fetch B — fetchSocialSentiment(ticker) — Cached 15 minutes

- GET /api/v1/stock/social-sentiment for the last 7 days.
- Returns { reddit: { mention, positiveMention, negativeMention }, twitter: { ... } } for the most recent data point.
- On 403 Forbidden (common on Finnhub free tier): returns null gracefully — does not crash the pipeline.

#### Fetch C — fetchYahooExtras(ticker) — Cached 1 hour

- Calls getFinancialData(ticker) from yahooFinance.js.
- Extracts the 180-day historical price array and converts it to { date, price, type: 'historical' } chart points.
- Extracts analyst data: forwardPE, pegRatio, evToEbitda, targetMeanPrice, recommendationMean, recommendationKey.
- Also stores current price from Yahoo (yahooClose) for discrepancy checking.

#### Fetch D — fetchWikipediaSummary(companyName) — Cached 24 hours

- Calls Wikipedia API: action=query, prop=extracts, exchars=2000, titles=companyName, redirects=1.
- Returns up to 2000 characters of plain text from the company's Wikipedia article.
- exchars=2000 is intentionally small to minimize LLM token usage.

#### Discrepancy Detection

After all fetches complete, checks if Finnhub quote price and Yahoo Finance price differ by more than 2%. If so, adds a discrepancy note to the context metadata which gets included in the LLM prompt.

#### Financial Data Construction for UI

From the assembled context, builds the `financialData` object:
- currentPrice: from Finnhub quote.c
- recommendation: from Yahoo analyst recommendationKey
- peRatio: from Finnhub metrics peExclExtraTTM or Yahoo forwardPE
- marketCap: from Finnhub metrics marketCapitalization (converted to Billions string)
- dayHigh, dayLow, open, prevClose: from Finnhub quote
- fiftyTwoWeekHigh, fiftyTwoWeekLow: from Finnhub metrics
- trajectoryData: historical price array + a "Today" point

**Fallback for missing historical data**: If no historical prices returned, generates 6 months of random-walk synthetic historical data based on current price (for UI chart display only).

---

### Step 3 — analyzeCompany (LLM Deliberation — Streamed Live)

**Purpose**: Have the LLM perform deep quantitative analysis of all assembled data.

**Emits**: onStep('analyzeCompany', 'LLM Analysis (GROQ)', 'running') then streams chunk events, then onStep('analyzeCompany', 'Analysis Complete', 'completed', { text: fullAnalysis }).

**Prompt Structure**:

The prompt is a ChatPromptTemplate with dynamic sections conditionally included based on data availability:

Section 1: Finnhub quote data (only if available):
- Current price, open, high, low, P/E TTM

Section 2: Yahoo analyst data (only if available):
- Forward P/E, PEG Ratio, EV/EBITDA, Target Mean Price, Recommendation

Section 3: Company background (only if Wikipedia fetch succeeded):
- First 2000 characters of Wikipedia article

Section 4: Finnhub news (only if available):
- Up to 3 recent headlines + 300-char summaries

Section 5: Finnhub social sentiment (only if available and not null):
- Disclaimer that this is "quantitative signal only, not verified fact, no individual post content"
- Reddit mention count, positive/negative mention scores
- Twitter mention count, positive/negative mention scores

Section 6: System notes (only if present):
- Which data sources failed to load
- Any price discrepancies found between sources

**5-Dimension Deliberation Instructions** (the core analytical framework):

The prompt explicitly instructs the LLM to work through 5 analytical dimensions — NOT as a generic template but with company-specific data:

**Dimension 1 — Valuation Reality Check**:
- Is current price already pricing in future growth? Genuine upside remaining?
- How does valuation compare to peers? Does the gap make sense?
- If wrong about upside, what is the realistic downside magnitude?

**Dimension 2 — Business Fundamentals**:
- Is revenue/earnings growth organic or driven by one-time factors?
- What is the actual competitive moat? Is it strengthening or eroding?
- Are margins improving or is growth being bought at profitability expense?

**Dimension 3 — Risk and Downside**:
- What is the single biggest risk that could break the investment thesis?
- Are regulatory/competitive/macro headwinds quantifiable or underweighted?
- Is the balance sheet resilient under a worse-than-expected scenario?

**Dimension 4 — Contrarian Check (Devil's Advocate)**:
- If arguing AGAINST investing, what is the strongest point?
- Is there a reason sophisticated/institutional investors might be avoiding this?
- Is there cherry-picking of data that confirms initial bias?

**Dimension 5 — Time Horizon**:
- Does the thesis hold over 6-12 months or only multiple years?
- If market sentiment shifts, do fundamentals still support the thesis?

**Streaming**:
- The LangChain chain uses `.pipe(llm).pipe(new StringOutputParser())`.
- `.stream()` is called and the async generator iterated.
- Each chunk is emitted via onStep with `{ chunk: text }` which the route handler converts to a `stream` SSE event.
- All chunks are concatenated into `analysisText` for use in the next step.

---

### Step 4 — generateVerdict (Structured JSON Output)

**Purpose**: Convert the free-form LLM deliberation into a structured, reliable JSON verdict.

**Emits**: onStep('generateVerdict', 'Generating Final Verdict', 'running') then onStep('generateVerdict', 'Verdict Generated', 'completed', verdictObject).

**Zod Schema**:
```
{
  verdict:     string  // Must be exactly "INVEST" or "AVOID"
  confidence:  number  // 0 to 100
  targetPrice: string  // Format: "$XXX - $YYY" (6-12 month range)
  summary:     string  // 75-100 words plain English
  risks:       string[] // Array of 3-5 specific risk strings
}
```

**Implementation**:
- Calls `llm.withStructuredOutput(schema)` — LangChain's structured output feature which uses function calling / tool use under the hood for reliable JSON extraction.
- The verdict prompt provides the full analysis text and asks the LLM to make a final INVEST/AVOID decision while weighing all contrarian arguments with equal seriousness.
- The prompt explicitly warns: "do not default back to your initial impression."
- Includes a specific instruction that `risks` must be a valid JSON array of strings (not comma-separated string) to prevent a common formatting mistake.
- On parsing failure: falls back to a safe default verdict with AVOID, confidence 50, and an error message explaining the formatting issue.

**Meta Data Extraction (no extra LLM call)**:

Instead of making an additional LLM call to extract CEO, founded, HQ, niche — the agent:
1. First checks a hardcoded dictionary of 15 major companies (TSLA, AAPL, MSFT, GOOGL, GOOG, AMZN, META, NVDA, F, GM, NFLX, JPM, V, WMT, DIS) for exact ticker matches.
2. Falls back to regex pattern matching against the Wikipedia text for unknown companies:
   - CEO: patterns like "X is the chief executive of..." or "CEO, X"
   - Founded: patterns like "founded in YYYY" or "incorporated in YYYY"
   - HQ: patterns like "headquartered in City" or "based in City"
   - Niche: pattern like "is a [5-40 chars] company/corporation/manufacturer/etc."
3. All extracted values are capped at 50 characters to prevent long sentences appearing.

**Trajectory Projection**:

After verdict is determined, adds 6 projected monthly price data points to the chart:
- INVEST verdict: each month multiplies by (1 + random between 0.01 and 0.06) — upward random walk.
- AVOID verdict: each month multiplies by (1 - random between 0.01 and 0.06) — downward random walk.
- Starting price: last historical price point.

**Risk Assessment Object**:
- `risks`: from LLM structured output (3-5 company-specific risks).
- `pros`: currently hardcoded as ["Market leadership", "Strong revenue growth", "Innovation capability"] — intended for future LLM extraction.

**onStep for assessRisk**:
- onStep('assessRisk', 'Risk Assessment Complete', 'completed', riskAssessment) is also emitted at this point, even though it's part of the verdict generation step.

---

### Error Handling in the Agent

The entire agent is wrapped in a try-catch. Error messages are cleaned up for user-facing display:

- Rate limit errors (429): Extracts the wait time from the error message. Shows "Please wait X seconds before trying again" or "API Quota Exhausted" for billing errors.
- Company not found: Shows "Couldn't find a public company matching..." with the original query.
- Generic errors: Shows the raw error message.

The error is stored in `state.error` and returned. The route handler detects this, marks the session as failed, and sends an error SSE event to the client.

---

## 8. Database Schema

PostgreSQL database with 4 tables and 5 performance indexes. Uses the pgcrypto extension for UUID generation.

### Table: users

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | UUID | PRIMARY KEY DEFAULT gen_random_uuid() | Auto-generated unique identifier |
| name | VARCHAR(255) | nullable | Display name from registration |
| email | VARCHAR(255) | UNIQUE NOT NULL | Login email address |
| password_hash | VARCHAR(255) | NOT NULL | bcrypt hash (10 rounds) |
| token_version | INTEGER | DEFAULT 0 | JWT revocation counter |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | Account creation timestamp |

### Table: research_sessions

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | UUID | PRIMARY KEY DEFAULT gen_random_uuid() | Session unique identifier |
| user_id | UUID | REFERENCES users(id) ON DELETE CASCADE, nullable | NULL for guest sessions |
| company_name | VARCHAR(255) | NOT NULL | Original user-entered company name |
| ticker | VARCHAR(20) | nullable | Resolved stock ticker (set after step 1) |
| sector | VARCHAR(100) | nullable | Company sector from Yahoo Finance |
| industry | VARCHAR(150) | nullable | Company industry from Yahoo Finance |
| verdict | VARCHAR(10) | nullable | 'INVEST' or 'AVOID' |
| confidence | INTEGER | CHECK 0-100 | AI confidence score |
| summary | TEXT | nullable | 75-100 word AI verdict summary |
| financial_data | JSONB | nullable | Full financial metrics snapshot |
| research_context | JSONB | nullable | Full agent output (analysis text, risks, verdict meta, company info) |
| status | VARCHAR(20) | DEFAULT 'pending', CHECK IN ('pending','running','completed','failed') | Session lifecycle status |
| error_message | TEXT | nullable | Error details when status='failed' |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | Session start time |
| completed_at | TIMESTAMPTZ | nullable | Session completion time |

### Table: research_steps

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | UUID | PRIMARY KEY DEFAULT gen_random_uuid() | Step unique identifier |
| session_id | UUID | REFERENCES research_sessions(id) ON DELETE CASCADE | Parent session (cascades on session delete) |
| step_name | VARCHAR(50) | NOT NULL | Internal step key: 'resolveCompany', 'fetchFinancials', 'analyzeCompany', 'generateVerdict', 'assessRisk' |
| step_label | VARCHAR(200) | NOT NULL | Human-readable label shown in UI |
| step_data | JSONB | nullable | Step result data (varies by step) |
| status | VARCHAR(20) | DEFAULT 'running' | 'running', 'completed', or 'failed' |
| started_at | TIMESTAMPTZ | DEFAULT NOW() | Step start time |
| completed_at | TIMESTAMPTZ | nullable | Step completion time |

### Table: chat_messages

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | UUID | PRIMARY KEY DEFAULT gen_random_uuid() | Message unique identifier |
| session_id | UUID | REFERENCES research_sessions(id) ON DELETE CASCADE | Parent session |
| role | VARCHAR(10) | NOT NULL, CHECK IN ('user','assistant') | Message sender role |
| content | TEXT | NOT NULL | Message text content |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | Message sent timestamp |

### Performance Indexes

| Index Name | Table | Columns | Type | Purpose |
|---|---|---|---|---|
| idx_sessions_user | research_sessions | (user_id, created_at DESC) | B-tree | Fast user history lookups |
| idx_sessions_created | research_sessions | (created_at DESC) | B-tree | Global recent session sort |
| idx_sessions_status | research_sessions | (status) | B-tree | Filter sessions by status |
| idx_steps_session | research_steps | (session_id, started_at) | B-tree | Fetch ordered steps for a session |
| idx_chat_session | chat_messages | (session_id, created_at) | B-tree | Fetch ordered chat for a session |


---

## 9. API Reference

### 9.1 Authentication Endpoints

#### POST /api/auth/register

Creates a new user account and returns a JWT token.

Request body:
- name (string, required): Display name
- email (string, required): Email address
- password (string, required): Password

Success response (201):
- token: JWT string (7-day expiry)
- user: { id, name, email }

Error responses:
- 400: Missing required fields
- 409: Email already registered
- 500: Server error during registration

---

#### POST /api/auth/login

Authenticates an existing user and returns a JWT token.

Request body:
- email (string, required): Email address
- password (string, required): Password

Success response (200):
- token: JWT string (7-day expiry)
- user: { id, name, email }

Error responses:
- 400: Missing email or password
- 401: Invalid credentials
- 500: Server error during login

---

### 9.2 Research Endpoints

#### POST /api/research

Starts a new AI research analysis. Returns a Server-Sent Events stream.

Headers required:
- Content-Type: application/json
- Authorization: Bearer {token} (optional — works without for guest mode)

Request body:
- companyName (string, required): Any company name or ticker (e.g. "Apple", "TSLA", "Infosys")
- provider (string, optional): "groq" (default) or "gemini"

Rate limit: 10 requests per IP per 15 minutes.

Response: text/event-stream with the following event types:

**Event: session**
Sent immediately after session is created in DB.
Data fields: type, sessionId (UUID), companyName

**Event: step**
Sent at each agent step transition.
Data fields: type, step (step name key), label (human text), status ('running' or 'completed'), data (step-specific payload or null)

**Event: stream**
Sent for each LLM token chunk during the analysis step.
Data fields: type, text (one or more characters of LLM output)

**Event: verdict**
Sent when the full analysis is complete.
Data fields: type, verdict (object with verdict/confidence/targetPrice/summary/ceo/founded/headquarters/niche), companyInfo (object with ticker/name/sector), financialData (object with price metrics and trajectoryData array), companyAnalysis (object with text field), riskAssessment (object with risks array and pros array)

**Event: error**
Sent if the agent fails.
Data fields: type, message (error description)

**Event: done**
Sent after verdict or error to signal stream end.
Data fields: type only

---

#### GET /api/research/history

Returns the authenticated user's past research sessions.

Headers required:
- Authorization: Bearer {token} (required)

Success response (200): Array of session objects with fields:
id, company_name, ticker, sector, verdict, confidence, summary, status, created_at, financial_data

Error responses:
- 401: No auth token
- 403: Invalid or revoked token
- 500: Database error

---

#### GET /api/research/:id

Returns a specific research session with all steps and chat messages.

Headers required:
- Authorization: Bearer {token} (required)

URL param: id = session UUID

Success response (200): Session object with fields:
All research_sessions columns plus:
- steps: array of research_steps rows
- chatMessages: array of chat_messages rows

Error responses:
- 401: No auth token
- 403: Invalid or revoked token
- 404: Session not found
- 500: Database error

---

### 9.3 Chat Endpoints

#### POST /api/research/:id/chat

Sends a follow-up question about a completed research session.

Headers:
- Content-Type: application/json
- Authorization: Bearer {token} (optional)

URL param: id = session UUID

Request body:
- message (string, required): The follow-up question

Success response (200):
- reply: AI response string

Error responses:
- 400: Missing message or session not yet completed
- 404: Session not found
- 500: LLM or server error

---

#### GET /api/research/:id/chat

Returns the full chat history for a research session.

URL param: id = session UUID

Success response (200): Array of chat message objects with fields:
id, session_id, role ('user' or 'assistant'), content, created_at

---

### 9.4 Health Endpoint

#### GET /api/health

Returns server health status.

Response (200):
- status: "ok"
- timestamp: ISO 8601 datetime string

---

## 10. Environment Variables

### Server — server/.env

Create this file from server/.env.example and fill in your values.

| Variable | Required | Default | Description |
|---|---|---|---|
| PORT | No | 3001 | Port the Express server listens on |
| JWT_SECRET | Yes | fallback_secret_investiq_dev_only | Secret key for signing JWTs. Use a long random string in production |
| DATABASE_URL | Yes | postgres://postgres:password@localhost:5432/investiq | Full PostgreSQL connection string. Supports Neon serverless format |
| NODE_ENV | No | development | Set to 'production' in prod environments |
| CLIENT_URL | No | http://localhost:5173 | Frontend URL allowed by CORS |
| FINNHUB_API_KEY | Yes | — | Get free key at https://finnhub.io/register |
| GROQ_API_KEY | Yes | — | Get free key at https://console.groq.com/ |
| GEMINI_API_KEY | Yes | — | Get free key at https://aistudio.google.com/apikey (also accepted as GOOGLE_API_KEY) |

### Client — client/.env

| Variable | Description |
|---|---|
| VITE_API_URL | Optional. If set, used for API base URL. If not set, Vite's proxy config handles /api routing. |

---

## 11. Setup and Installation

### Prerequisites

- Node.js 18 or higher
- npm 9 or higher
- PostgreSQL 14+ installed locally OR a Neon serverless PostgreSQL URL
- API keys for Finnhub, Groq, and Google Gemini (all free tier available)

### Step 1 — Clone the Repository

```
git clone <repo-url>
cd InvestIQ
```

### Step 2 — Install Backend Dependencies

```
cd server
npm install
```

### Step 3 — Install Frontend Dependencies

```
cd ../client
npm install
```

### Step 4 — Configure Backend Environment

```
cd ../server
copy .env.example .env
```

Then edit server/.env with your actual values:
- Set JWT_SECRET to a long random string (e.g. 32+ characters)
- Set DATABASE_URL to your PostgreSQL connection string
- Add your FINNHUB_API_KEY, GROQ_API_KEY, GEMINI_API_KEY

### Step 5 — Initialize the Database

```
cd server
npm run db:init
```

This runs `src/db/init.js` which reads `src/db/schema.sql` and executes it against your PostgreSQL instance using the DATABASE_URL from .env. Creates all 4 tables and 5 indexes. Uses IF NOT EXISTS so it is safe to run multiple times.

### Step 6 — Configure Frontend Environment (Optional)

```
cd ../client
copy .env.example .env
```

The client's .env is optional — the Vite dev server is pre-configured to proxy /api requests to http://localhost:3001.

### Step 7 — Start Development Servers

Open two terminals:

Terminal 1 (Backend):
```
cd server
npm run dev
```
Uses `node --watch` for automatic restart on file changes. Runs on port 3001.

Terminal 2 (Frontend):
```
cd client
npm run dev
```
Vite dev server with Hot Module Replacement. Runs on port 5173.

### Step 8 — Open the App

Navigate to http://localhost:5173 in your browser.

### Production Build

```
cd client
npm run build
```

Output goes to `client/dist/`. Serve this static directory with any web server or CDN.

For the server in production:
```
cd server
npm start
```

---

## 12. Testing

Tests use **Vitest** as the test runner. All tests are in `server/tests/`.

### Run All Tests

```
cd server
npm test
```

Vitest runs all *.test.js files in the tests directory.

### Test Files and Coverage

#### auth.test.js — JWT Middleware Tests

Tests the `authenticateToken` and `optionalAuthenticateToken` middleware functions. Mocks the pg pool using vi.mock.

- **G1: JWT rejected if expired/tampered or revoked**:
  - Verifies a valid token with matching token_version passes authentication.
  - Verifies a token with mismatched token_version (revoked) returns HTTP 403.
  - Verifies a tampered token (appended "bad" to JWT string) returns HTTP 403.
  - Verifies a request with no Authorization header returns HTTP 401.

- **G2: Guest mode (optional auth) allows requests without crashing**:
  - Verifies optionalAuthenticateToken with no token sets req.user = null and calls next().
  - Does NOT return any HTTP error status.

#### cache.test.js — In-Memory Cache Tests

Tests the `withCache(key, ttlMs, fetchFn)` and `withTimeout(promise, ms)` functions exported via _testExports.

- Cache hit: second call with same key within TTL does not call the fetch function again.
- Cache miss: call after TTL expiry calls the fetch function again.
- withTimeout: promise that resolves before timeout succeeds; promise that exceeds timeout rejects with timeout error.

#### context.test.js — Context Assembly Tests

Tests the `assembleContext(ticker, companyName)` function.

- **Graceful degradation**: even if all 4 data sources (Finnhub, Sentiment, Yahoo, Wikipedia) throw errors, assembleContext returns a result object without throwing.
- The returned object has null fields for failed sources and records failure reasons in _meta.failures.

#### api.test.js — External API Integration Tests

Tests that the external API functions (fetchFinnhubCore, fetchSocialSentiment, fetchYahooExtras, fetchWikipediaSummary) make the correct API calls and return data in the expected shape. Uses mocked axios and mocked yahoo-finance2.

#### llm.test.js — LLM Chain Tests

Tests that the LangChain chains are constructed correctly and invoked with the right parameters. Uses mocked ChatGroq and ChatGoogleGenerativeAI.

---

## 13. Security

### 13.1 Password Security

- Passwords are never stored in plaintext.
- bcryptjs with 10 salt rounds is used for hashing. bcrypt is slow by design (resistant to GPU-accelerated brute force).
- Comparison is done with bcrypt.compare (timing-safe).
- Password is never returned in any API response.

### 13.2 JWT Token Security

- Tokens are signed with a server-side JWT_SECRET (should be a long random string in production).
- Tokens expire after 7 days.
- **Token versioning** (server-side revocation): Each user has a `token_version` INTEGER in the DB. The JWT payload includes the version at time of signing. On every authenticated request, the middleware queries the DB and compares versions. If they don't match (because the version was incremented e.g. password change), the token is rejected with 403. This allows immediate server-side logout without maintaining a blocklist.

### 13.3 Rate Limiting

- The POST /api/research endpoint is rate-limited to 10 requests per IP per 15-minute window.
- Uses express-rate-limit middleware.
- Returns a clear error message when the limit is hit.
- Prevents abuse of expensive LLM API calls.

### 13.4 CORS

- Express CORS middleware is configured to allow only the specific CLIENT_URL origin.
- Credentials are enabled (for potential future cookie-based auth).
- All other origins are rejected by the browser's CORS policy.

### 13.5 API Key Protection

- All external API keys (Finnhub, Groq, Gemini) are server-side only.
- They exist only in the .env file and are read via process.env on the server.
- The frontend client never receives or has access to these keys.
- The Vite proxy ensures /api requests go through the backend, so the client only ever communicates with the Express server.

### 13.6 SQL Injection Prevention

- All database queries use parameterized statements: `pool.query('SELECT ... WHERE id = $1', [id])`.
- No string interpolation is used in SQL queries.
- node-postgres (pg) handles parameter escaping automatically.

### 13.7 Input Validation

- companyName: validated as non-empty string before any processing.
- message (chat): validated as non-empty string.
- name, email, password: all validated for presence in auth routes.
- JSON body parsing errors are handled by Express's built-in error handling.

### 13.8 Guest Session Handling

- Guest sessions have user_id = NULL in the database.
- They are recorded for audit purposes but cannot be retrieved through any authenticated endpoint.
- Guests cannot access /api/research/history (requires auth token).

---

## 14. Caching Strategy

An in-memory Map-based cache is implemented in `graph.js` to avoid redundant API calls when multiple users analyze the same company within a short time window.

### Cache Implementation

```
const cache = new Map();

async function withCache(key, ttlMs, fetchFn) {
  const entry = cache.get(key);
  if (entry && Date.now() <= entry.expiresAt) {
    return entry.value; // Cache hit
  }
  const result = await fetchFn();
  cache.set(key, { value: result, expiresAt: Date.now() + ttlMs });
  return result;
}
```

### Cache TTLs and Keys

| Cache Key Pattern | TTL | Rationale |
|---|---|---|
| finnhub_core_{ticker} | 60 seconds | Real-time quotes change frequently; 60s is a balance between freshness and API rate limit conservation |
| sentiment_{ticker} | 15 minutes | Social sentiment aggregated data doesn't change minute-to-minute |
| yahoo_{ticker} | 1 hour | Analyst ratings and financial summaries change infrequently within a trading day |
| wiki_{companyName} | 24 hours | Wikipedia company descriptions rarely change; aggressively cached to save bandwidth |

### Timeout Wrapper

Each data fetch is also wrapped in an 8-second timeout using Promise.race:

```
function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`Timeout after ${ms}ms`)), ms)
    )
  ]);
}
```

If a source (e.g. Finnhub) takes longer than 8 seconds, the timeout rejects and assembleContext's Promise.allSettled records it as a failure — keeping the overall pipeline time bounded.

### Cache Limitations

The current cache is process-memory-based (a JavaScript Map). This means:
- Cache is not shared across multiple server instances (not suitable for horizontally scaled deployments without Redis).
- Cache is lost on server restart.
- No cache size limit is enforced (could theoretically grow unbounded for a very large number of distinct tickers).

For production at scale, replacing this with Redis would be the recommended approach.

---

## 15. Key Design Decisions

### 15.1 Server-Sent Events (SSE) Over WebSockets

The research pipeline uses SSE for streaming progress to the browser.

Why SSE instead of WebSockets:
- The data flow is strictly unidirectional: server sends, client only receives during the research phase.
- SSE works over standard HTTP — no protocol upgrade needed, no extra library on either side.
- The browser's native `fetch` + `ReadableStream` API handles SSE parsing without needing an EventSource or socket.io client.
- SSE automatically reconnects on drop (when using EventSource) and works through HTTP/2 multiplexing.

### 15.2 Promise.allSettled for Resilient Data Assembly

All 4 external data sources (Finnhub core, Finnhub sentiment, Yahoo extras, Wikipedia) are fetched in parallel using Promise.allSettled rather than Promise.all.

Why allSettled:
- With Promise.all, a single slow or failing API would block or crash the entire pipeline.
- With allSettled, each source independently succeeds or fails.
- Failed sources record their error in `_meta.failures` which is included in the LLM prompt as a system note.
- The LLM can then acknowledge in its analysis that certain data was unavailable.

### 15.3 Groq for Chat, Switchable for Analysis

The follow-up chat endpoint always uses Groq regardless of which provider the user selected for analysis.

Why:
- The chat system prompt is very large (includes all financial data, full analysis text, conversation history).
- Google Gemini's free tier has stricter rate limits for large context requests, which causes 429 errors in practice.
- Groq's llama-3.3-70b-versatile model handles the large context efficiently and is within free tier limits.
- For analysis, users get to choose their provider as a preference (Groq for speed, Gemini for potentially deeper reasoning).

### 15.4 Zod Schema for Reliable LLM Output

The final verdict is extracted using LangChain's `.withStructuredOutput(zodSchema)` rather than prompting the LLM to output raw JSON.

Why:
- Raw JSON prompting is unreliable — LLMs frequently include markdown code blocks, trailing commas, missing brackets, or incorrect field names.
- .withStructuredOutput uses the LLM's function calling / tool use feature to guarantee structurally valid output.
- Zod validation catches type errors (e.g. LLM returning a string instead of a number for confidence).
- The risks field specifically required this because LLMs frequently output a single comma-separated string instead of a proper JSON array.
- If parsing still fails, the fallback mechanism returns a safe AVOID verdict with an explanatory error message.

### 15.5 Token Versioning for Server-Side Logout

JWT tokens are stateless by nature — once issued, they cannot be "cancelled" without a server-side check.

The approach taken:
- A `token_version` integer is stored in the `users` table alongside each user.
- Every JWT payload includes the token_version at time of signing.
- Every authenticated request queries the DB to compare the stored version with the JWT version.
- To revoke all tokens (e.g. on password change or forced logout): increment the user's token_version in the DB.
- All previously issued tokens immediately become invalid on the next request.

Why not a blocklist:
- A blocklist requires storing every revoked token (unbounded growth).
- A blocklist requires scanning the list on every request (O(n) lookup or requires Redis/indexed storage).
- Token versioning is O(1) — a single DB row read — and uses existing infrastructure.

### 15.6 Wikipedia for Company Background

Rather than asking the LLM to recall company information from its training data, the agent fetches a Wikipedia extract and injects it as structured context.

Why:
- LLM training data can be outdated, hallucinated, or confidently wrong for less well-known companies.
- Wikipedia provides consistent, verified factual information (founding year, HQ, description) for public companies.
- The fetch is cached for 24 hours so it's essentially free for repeat analyses.
- Only 2000 characters are fetched (exchars=2000) to minimize token usage in the LLM prompt.

### 15.7 Guest Mode Architecture

Guest mode was designed to be a zero-friction entry point.

Implementation:
- Frontend: If the user clicks "Continue as Guest", App sets `isGuest = true` and renders the full app layout.
- Backend: The research endpoint uses `optionalAuthenticateToken`. For guests, `req.user = null`. The session is still created with `user_id = NULL`.
- History: Guest history exists only in React local state (the `history` array in App.jsx). It is lost on page refresh.
- No additional backend changes needed — the existing optional auth handles it transparently.

### 15.8 LLM Token Budget Management

Several deliberate choices were made to keep LLM API usage within free tier limits:

- Wikipedia extract capped at 2000 characters (reduced from an initial 10,000).
- Finnhub news limited to 3 articles, each truncated to 300 characters.
- Chat context limited to the last 4 messages (not full history).
- Groq's llama-3.1-8b-instant used for analysis (smallest fast model).
- Social sentiment data summarized to aggregate counts only (no individual post content).

---

## License

MIT License

---

*Built with React 19, Express 5, LangChain, Groq, Google Gemini, Yahoo Finance, Finnhub, and PostgreSQL.*
