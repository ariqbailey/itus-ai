# Itus AI

**AI-powered unified digital workspace platform — Charlotte, NC (2023–2026)**

![SvelteKit](https://img.shields.io/badge/SvelteKit-FF3E00?style=flat&logo=svelte&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)
![PocketBase](https://img.shields.io/badge/PocketBase-B8DBE4?style=flat&logo=pocketbase&logoColor=black)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat&logo=docker&logoColor=white)
![OpenAI](https://img.shields.io/badge/OpenAI-412991?style=flat&logo=openai&logoColor=white)
![Status](https://img.shields.io/badge/status-archived-lightgrey?style=flat)

---

## What Was Itus AI

Itus AI was a B2B SaaS platform that aggregated communication tools, file systems, and scheduling data into a single AI-powered workspace. It was built for healthcare SMBs that needed AI-assisted productivity without training external models on their data.

The platform ran from 2023 to early 2026, when it was shut down. This repository is the full source — open-sourced as a reference for the developer community.

---

## What This Repository Is Useful For

This repository may be useful as a reference implementation for:

- A multi-tenant SaaS architecture using PocketBase access rules for isolation  
- A SvelteKit backend-for-frontend (BFF) pattern with server-side OpenAI streaming  
- Company-scoped AI configuration and rule-based content flagging  
- Nightly aggregation jobs for analytics dashboards  
- A small-team production deployment using Dokku on a VPS  

It reflects real-world tradeoffs made under speed constraints, not a greenfield tutorial project.

---

## Tech Stack

### Frontend
| Layer | Technology |
|---|---|
| Framework | SvelteKit |
| Language | TypeScript |
| Component Library | Skeleton UI |
| Styling | Tailwind CSS |
| Charts | Custom Svelte chart components (bar, line, donut) |
| Auth Client | PocketBase JS SDK |

### Backend
| Layer | Technology |
|---|---|
| Runtime | PocketBase 0.25.4 |
| Hooks / Cron | PocketBase JS hooks (`pb_hooks`) |
| Container | Docker on Alpine 3.20 |

### Infrastructure
| Service | Role |
|---|---|
| Hetzner VPS | Hosting |
| Dokku | Deployment and process management |
| Cloudflare | DNS, CDN, DDoS protection |
| OpenAI (GPT-4o) | AI model |
| MailerSend | Transactional email |
| Sentry | Error monitoring |

---

## Repository Structure

```
itus-ai/
└── dev/
    ├── backend/
    │   ├── Dockerfile
    │   ├── pb_hooks/
    │   │   └── jobs.pb.js
    │   └── pb_migrations/
    │       ├── 1739331146_collections_snapshot.js
    │       └── 1739334635_created_test.js
    └── frontend/
        └── guardian-ai-app/
            ├── src/
            │   ├── lib/
            │   │   ├── components/
            │   │   ├── modals/
            │   │   ├── server/
            │   │   ├── stores/
            │   │   ├── types/
            │   │   ├── utils/
            │   │   ├── pocketbase.ts
            │   │   ├── settings.ts
            │   │   └── utils.ts
            │   └── routes/
            │       ├── (login)/
            │       ├── (welcome)/
            │       ├── admin/
            │       ├── api/
            │       ├── app/
            │       ├── ari/
            │       └── josh/
            ├── static/
            ├── tests/
            └── [config files]
```

---

## Architecture

The system was a two-tier architecture: a SvelteKit frontend that served both the UI and acted as a backend-for-frontend (BFF), and a PocketBase instance handling persistence, auth, and real-time subscriptions.

```
Browser
  │
  ▼
SvelteKit (SSR + API Routes)
  ├── Server routes (/api/*) ──► OpenAI API (streaming)
  ├── Server-side load functions ──► PocketBase REST API
  └── Client-side ──► PocketBase JS SDK (real-time)

PocketBase
  ├── Auth (email-based, company-scoped)
  ├── Collections (data layer)
  └── pb_hooks (server-side JS — cron, CLI)
```

AI requests were handled server-side through SvelteKit API routes, which streamed responses from the OpenAI API back to the browser. This kept API keys off the client and allowed per-company settings (model selection, web search toggle) to be applied server-side before each request.

**Multi-tenancy** was enforced at the PocketBase access rule level — every collection used `company`-scoped filters so that users could only read and write records belonging to their own company. Admins had an elevated `isAdmin` flag on their `member` record, which unlocked the `/admin` route group.

---

## Key Design Decisions

**PocketBase as the full backend.** Chosen for speed of development — it provided auth, a REST API, real-time subscriptions, and an admin UI out of the box. The tradeoff was limited query flexibility and JS-only hook scripting rather than a typed backend.

**SvelteKit as BFF.** We used SvelteKit as both the frontend framework and backend-for-frontend layer for speed of development, since we were already building the UI in Svelte.

**Company-scoped access rules.** Multi-tenancy was enforced at the database rule level rather than in application code. Any data leak would require a bug in PocketBase's rule engine itself, not just a missed `if` statement in application logic.

**Nightly aggregation for analytics.** Rather than computing analytics on the fly, a cron job in `pb_hooks/jobs.pb.js` ran at midnight to aggregate the prior 30 days of data into `companyInsights`. This kept admin dashboard queries fast at the cost of data being up to 24 hours stale.

**Per-company AI configuration.** Each company could independently select their AI model, enable or disable web search augmentation, and tune fuzzy matching for keyword detection. Defaults were GPT-4o, web search on, fuzzy matching off at threshold 0.8.

---

## Ari's Reflection: What I'd Build Differently

*From Ari Bailey, co-founder and CTO.*

---

We built Itus AI fast. That was always the constraint: we were two founders trying to ship a product that could compete against tools with years of runway behind them. A lot of the choices in this codebase reflect that reality.

Looking at it now, with the benefit of hindsight and AI tooling that simply did not exist when we started, here is what I would do differently:

**I'd write tests from the start.**

There are no tests in this codebase. We moved too fast to build them, and we paid for it every time we refactored. With tools like Vitest and Testing Library for Svelte, and AI-assisted test generation, there's no longer a good excuse for skipping unit tests even at an early stage. The admin panel logic in particular, flagging rules, insights aggregation, needed tests badly.

**I'd think harder about PocketBase's ceiling earlier.**

PocketBase was the right call to get to v1. It cut weeks off backend development. But as we added features, we started hitting its limits: complex relational queries were awkward, the JS hook runtime was constrained, and the access rule language became hard to reason about as the data model grew. I'd still use it to prototype, but I'd plan the migration to a proper database, i.e. PostgreSQL, before we needed it, not after.

**I'd use AI tooling throughout the development cycle.**

We built this before the current generation of AI coding tools was capable enough to be a real development partner. With what exists today, Cursor, Claude, and context-aware code generation, the entire development velocity changes. We could have written better abstractions, caught more edge cases, and shipped features in half the time without cutting corners on quality.

**I'd be more intentional about admin boundaries.**

The admin panel ended up embedded in the same SvelteKit app as the end-user experience. That made sense structurally, since admins are ultimately users of the system. But it meant admin routes had to be carefully guarded and separation of concerns required discipline. I would think more intentionally about isolating admin-only logic, even if it remained in the same application.

**I'd rethink where background jobs lived.**

We did have a typed backend through SvelteKit. Most of the core application logic lived there. Where things became painful was background processing, specifically timed jobs implemented through PocketBase's JavaScript hook system (`pb_hooks/jobs.pb.js`). It worked, but writing job logic inside PocketBase’s sandboxed runtime meant no type safety, limited npm package support, and debugging that amounted to reading logs and guessing. I'd move background jobs to a small dedicated TypeScript service, still simple, but with proper tooling, types, and testability. PocketBase was great for speed, but background jobs were one of the places where the abstraction started to show its limits.

None of these are regrets exactly. The decisions we made got a real product in front of real customers, and that mattered. But if we were starting today, with the tools and perspective we now have, the architecture would look meaningfully different.

---

## Recognition

Itus AI was featured in the **Harvard Journal of Sports and Entertainment Law** (Volume 16, Issue 1, 2025) in an article by Professor Max Stul Oppenheimer. The platform was used in a published experiment examining AI's role in patent obviousness analysis.

---

## Status

This repository is **archived**. Itus AI LLC ceased operations in February 2026. No further development is planned. The code is open-sourced as a reference — feel free to study it, fork it, or use any patterns from it in your own work.

---

*Itus AI LLC — Charlotte, NC — 2023–2026*
