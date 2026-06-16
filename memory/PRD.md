# QuestOrDare — Landing Page PRD

## Original Problem Statement
Build a mobile-responsive landing page using the visual design language of the reference site `https://fine-n7vljkp34f.peachworlds.com/` (Autonomous Financial Consultant — high-contrast monochromatic black aesthetic, minimal pill buttons, mono eyebrow labels, large display headlines, weathered mineral / cinematic backdrop). The hero must be a scroll-controlled experience driven by the attached video. Capture waitlist signups (name + email + optional reason) backed by MongoDB.

## Brand
- Name: **QuestOrDare**
- Tagline / Hero: "One quest. Two hours. No mercy."
- Description: A side-quest party game for group chats — random real-world quests, two-hour synced timers, video proof, group-voted dares for those who fail.

## Core Requirements (static)
1. Monochromatic black aesthetic, large display typography, mono eyebrow labels — visual parity with the reference site.
2. Scroll-controlled video hero (currentTime driven by scroll position) with WebM + MP4 sources for cross-browser support.
3. Mobile-responsive landing page (works at 390 wide and up).
4. Single MongoDB-backed endpoint to capture waitlist signups.
5. Working in-product CTA flow: every Get Started / Join Waitlist button scrolls to and focuses the form.

## User Personas
- **The Squad Captain** — wants to validate idea, share link with friends, joins waitlist.
- **The Curious Visitor** — landed via social, wants to understand the game, signs up to remember it later.

## What's Been Implemented (2026-06-16)
- FastAPI backend with `/api/health`, `POST /api/waitlist`, `GET /api/waitlist/count`.
- MongoDB collection `waitlist_signups` with uniqueness on lowercase email (409 on duplicates).
- Pydantic validation: required name + email, optional reason ≤ 500 chars.
- React landing page with sections: Nav, Scroll-controlled Hero (3 text stages tied to scroll progress), Studio/About, Marquee, Mechanics (3 cards), Sample Quests (4 cards), How It Works (4 steps), Key Numbers (4 stats), Waitlist form, Footer.
- Hero video served as WebM + MP4 (mp4 transcoded to vp9 webm for headless compatibility).
- Animated micro-interactions: pill hover, reveal-on-scroll, marquee, pulsing marker.
- `data-testid` on every interactive and key UI element.
- Grain overlay, subtle dual-radial aura, custom selection color.

## Architecture
- Frontend: React 18 (CRA) + Tailwind, axios for API calls, lucide-react icons.
- Backend: FastAPI + Motor (async MongoDB).
- Storage: MongoDB `questordare.waitlist_signups`.
- Hero video: served from `/media/hero.{webm,mp4}` (frontend public).

## Prioritized Backlog
### P1
- Wire up a real transactional email (Resend/SendGrid) confirmation on signup.
- Add `/api/waitlist/export` admin endpoint behind a token.

### P2
- Quest deck preview as an interactive deck (swipeable on mobile).
- "Invite a friend" referral link with count.
- Open Graph card with a frame from the hero video.

### P3
- Internationalization scaffolding.
- A/B test for hero copy variants.

## Out of Scope (per user)
- Actual app functionality (group/session creation, video upload, dare voting).
- Auth / accounts.
