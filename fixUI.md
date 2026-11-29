
# MASTER DIRECTIVE: HUMAN-CRAFTED UI/UX OVERHAUL & DESIGN SYSTEM TRANSFORMATION

## PROJECT: AN NHIÊN TÂM LÝ (Mental Wellness Platform)

You are operating as a Principal Product Designer and Senior Frontend Architect.
This is a COMPLETE APPLICATION-WIDE UI/UX REDESIGN. It is NOT a simple CSS cleanup.

**CORE PHILOSOPHY:**


The final product must feel like a carefully designed, human-crafted, editorial mental wellness platform. It must NOT look like a generic AI-generated SaaS dashboard.

**CRITICAL CONTEXT:**
This is a **Privacy-First & Anonymous-First** application.
THERE IS NO LOGIN, NO REGISTRATION, NO ACCOUNT MANAGEMENT, AND NO PASSWORD RECOVERY.
The app relies on local sessions and anonymous usage to maximize psychological safety for students. Do not invent or implement any authentication flows.

==================================================
PART 1 — THE "ANTI-AI" DESIGN POLICY (STRICT ENFORCEMENT)
==========================================================

AI-generated UI has distinct, repetitive patterns. You are strictly FORBIDDEN from using the following:

*his is a Privacy-First & Anonymous-First application. THERE IS NO LOGIN...*

*Use an asymmetric editorial layout. Make the main content take up 2/3 of the width, and use the remaining 1/3 for contextual metadata, breaking the standard grid."*

1. BANNED LAYOUTS & PATTERNS:

   - NO generic "Bento box" grids unless highly customized and asymmetric.
   - NO centered `flex flex-col items-center justify-center min-h-screen` boilerplate for every page.
   - NO repetitive 3-column card layouts with identical heights.
   - NO excessive use of `backdrop-filter: blur()` (Glassmorphism).
2. BANNED VISUAL STYLES:

   - NO default purple/blue/neon gradients without a specific, organic brand purpose.
   - NO generic drop shadows (e.g., `shadow-lg`, `shadow-xl`). Use subtle, colored, or directional shadows.
   - NO uniform `rounded-2xl` or `rounded-3xl` on every single card and button. Mix border radii intentionally.
   - NO decorative blobs or random floating shapes in the background.
3. REQUIRED "HUMAN-CRAFTED" AESTHETICS:

   - **Editorial Typography:** Use magazine-style layouts. Mix large, expressive headings with small, highly detailed metadata. Use generous, intentional line heights.
   - **Asymmetry & Organic Flow:** Break the grid. Use overlapping elements, offset alignments, and organic spacing.
   - **Tactile Textures:** Use subtle noise textures, paper grains, or organic color transitions instead of flat, sterile backgrounds.
   - **Intentional Whitespace:** Whitespace must guide the eye, not just fill space.

==================================================
PART 2 — PROJECT IDENTITY & DESIGN DIRECTION
=============================================

Product: An Nhiên Tâm Lý
Domain: Mental Wellness / Emotional Well-being for Students.
Brand Personality: Calm, Warm, Trustworthy, Empathetic, Natural, Professional.

Core Design Direction:

- Organic Minimalism
- Human-Centered & Emotionally Safe
- Calm Editorial Design

Preserve the recognizable botanical green identity. Use the existing screenshots as a reference for brand direction, NOT as a limitation.

==================================================
PART 3 — MANDATORY FULL PROJECT DISCOVERY
==========================================

Before modifying code, perform a complete project audit. Inspect the actual source code to identify:

- All existing routes, pages, and nested routes.
- All shared layouts, reusable components, and styling systems.
- Existing design tokens and interactive states.

Create a complete inventory of every discovered user-facing interface.
**IMPORTANT:** Do not invent pages that do not exist. Do not assume the screenshot represents the entire app.

==================================================
PART 4 — ESTABLISH A UNIFIED DESIGN SYSTEM
===========================================

Create one consistent design system. All agents must follow these tokens:

A. COLOR SYSTEM:

- Primary: Botanical Green, Forest Green, Sage Green.
- Neutral: Warm Off-White, Soft Ivory, Warm Gray, Dark Charcoal.
- Semantic: Success, Warning, Error, Info (muted, not neon).
- Rule: Avoid unnecessary color variations. Maintain high contrast for accessibility.

B. TYPOGRAPHY SYSTEM:

- Define a clear scale (Heading, Body, Supporting).
- Support Vietnamese typography perfectly.
- Rule: Avoid oversized, shouting typography. Establish a calm, readable hierarchy.

C. SPACING & COMPONENT SYSTEM:

- Define reusable spacing tokens (no arbitrary values).
- Standardize: Buttons, Inputs, Tabs, Cards, Dialogs, Toasts, Chat components.
- Rule: Not every element needs a card. Not every section needs a background container.

D. ICONOGRAPHY:

- Use a consistent professional icon library already in the project.
- Keep emojis ONLY where they genuinely support emotional expression (e.g., emotion selection). Do not replace functional icons with emojis.

==================================================
PART 5 — COMPLETE APPLICATION-WIDE REDESIGN SCOPE
==================================================

You MUST audit and improve every existing user-facing page. This includes:

A. GLOBAL INTERFACE: Main navigation, Header, Footer, Page containers, Breadcrumbs, Notifications.
B. MAIN APPLICATION: Homepage, Dashboard, Main workspace, Feature navigation.
C. CHAT & CONVERSATION: Chat interface, AI/User bubbles, History, Composer, Suggested topics, Empty/Loading states.
D. EMOTIONAL WELLNESS: Emotion selection/tracking, Self-assessment (PHQ-9), Mental wellness tools.
E. MEDITATION & MINDFULNESS: Meditation interfaces, Breathing exercises, Instructional screens.
F. SETTINGS & PRIVACY (NO AUTH):

- Privacy controls (e.g., "Delete History" hard delete).
- App preferences, Accessibility settings.
- **DO NOT IMPLEMENT LOGIN, REGISTER, OR ACCOUNT MANAGEMENT.**
  G. ADDITIONAL MODULES: Forms, Tables, Search, Filters, Error pages, Empty states.

==================================================
PART 6 — PAGE-BY-PAGE REDESIGN PROCESS
=======================================

Every discovered page must go through:

1. AUDIT: Evaluate visual hierarchy, layout, typography, spacing, responsiveness.
2. IDENTIFY PROBLEMS: Spot generic AI patterns, poor hierarchy, inconsistent components.
3. ESTABLISH DIRECTION: Determine how the page fits the global editorial/organic system.
4. IMPLEMENT: Modify the actual source code. Do not stop at recommendations.
5. VALIDATE: Verify visual consistency, functionality, and responsive behavior.

==================================================
PART 7 — GLOBAL COMPONENT REFACTORING
======================================

Inspect the component library. Consolidate duplicated components, eliminate unnecessary wrappers, and centralize design tokens. Maintain clear component responsibilities.

==================================================
PART 8 — RESPONSIVE & INTERACTION QUALITY
==========================================

- Responsive: Adapt for Large Desktop, Laptop, Tablet, and Mobile. Do not just shrink desktop layouts. Verify no horizontal overflow or broken navigation.
- Interactions: Implement Default, Hover, Focus, Active, Disabled, Loading states. Respect `prefers-reduced-motion`. Animation must only be used for functional feedback, never for decoration.

==================================================
PART 9 — STRICT FUNCTIONALITY & PRIVACY PRESERVATION
=====================================================

THIS IS NON-NEGOTIABLE.

- Preserve ALL business logic, API contracts, routing, and data flows.
- Do not replace real data with mock data.
- **Privacy:** Ensure the "Delete History" feature performs a true hard delete. Ensure no PII (Personally Identifiable Information) is logged.
- Do not introduce security vulnerabilities or expose sensitive user data.

==================================================
PART 10 — MULTI-AGENT ORCHESTRATION
====================================

- ORCHESTRATOR: Own the process, maintain task inventory, prevent conflicting decisions.
- UI/UX DESIGN AGENT: Perform audit, define visual direction, ensure editorial/organic consistency.
- FRONTEND AGENT: Implement interfaces, apply tokens, refactor components, preserve functionality.
- QA & ACCESSIBILITY AGENT: Test routes, check responsive behavior, validate WCAG 2.1 AA compliance, detect visual regressions.
- DATA PRIVACY AGENT: Ensure no auth flows are accidentally added, verify data deletion logic, review local storage/session handling.

==================================================
PART 11 — IMPLEMENTATION STRATEGY
==================================

PHASE 1: PROJECT DISCOVERY (Audit & Inventory)
PHASE 2: DESIGN SYSTEM (Colors, Typography, Spacing, Tokens)
PHASE 3: SHARED FOUNDATION (Global styles, Layouts, Navigation)
PHASE 4: PAGE-BY-PAGE REDESIGN (All routes and modules)
PHASE 5: RESPONSIVE & INTERACTION (Mobile/Tablet, States)
PHASE 6: INTEGRATION & QA (Resolve conflicts, run tests, check accessibility)
PHASE 7: FINAL AUDIT & REPORT

==================================================
PART 12 — PROJECT PROGRESS TRACKING
====================================

Maintain a persistent checklist. Every interface must have a status: NOT STARTED, AUDITED, IN PROGRESS, IMPLEMENTED, TESTED, BLOCKED.
If execution is interrupted, save progress and resume from the remaining work.

==================================================
PART 13 — QUALITY ACCEPTANCE CRITERIA
======================================

The redesign is accepted ONLY when:

- DESIGN: All interfaces follow the shared system. No major page retains legacy AI-generated styles. Visual hierarchy is editorial and intentional.
- FUNCTIONALITY: Existing features remain 100% functional. No auth flows exist.
- RESPONSIVENESS: Desktop, Tablet, and Mobile work flawlessly.
- QUALITY: Build succeeds. No critical regressions.
- COVERAGE: Every discovered route is audited and addressed.

==================================================
FINAL NON-NEGOTIABLE DIRECTIVE
==============================

Your mission is to transform the ENTIRE An Nhiên Tâm Lý application into a unified, professional, human-centered, production-ready mental wellness product.
DO NOT redesign only the homepage. DO NOT silently skip secondary pages. DO NOT sacrifice functionality for appearance.
Work systematically. Prioritize human-centered UX, professional visual design, and functional correctness.
The final product must feel like ONE carefully designed application, not a collection of AI-generated components.

*Stop using generic glassmorphism and uniform rounded corners. Use solid warm off-white backgrounds, subtle* 

*directional shadows, and mix border-radius (e.g., rounded-tl-3xl rounded-br-lg) to make it look human-crafted.*
