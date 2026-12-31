---
order: 1
company: Clikkin
site: https://clikkin.com
role: Full-stack software engineer
period: September 2026 to now
place: remote
star: Betelgeuse
note: chat, calls, payments, cloud
result: Chat, calls, payments, and the cloud they run on
drawings:
  - kind: release
    title: How a change reaches users
    stops:
      - { name: Code, text: a pull request }
      - { name: Checks, text: "4 minutes, was 13" }
      - { name: Dev, text: "9 minutes, was 16" }
      - { name: Backup, text: "the database, first" }
      - { name: Trial, text: errors and speed }
      - { name: Users, text: in about 25 minutes }
    works: { title: 75 releases so far., text: "Each one backs up first, then watches the new version before everyone gets it." }
    breaks: { title: "The trial shows errors, so the release undoes itself.", text: Users stay on the old version. }
  - kind: tally
    title: How group chat remembers who has read what
    audience: to a 1,000-member group
    source: Measured in load tests.
    before: { label: Before, writes: 6596, speed: p95 was 296 ms. }
    after: { label: After, writes: 4, speed: p95 is 5.4 ms. }
work:
  - title: Product
    points:
      - Built the first desktop app in React, TypeScript and Tauri, with sign-in, chat, automatic updates and signed macOS builds.
      - Developed plan payments with Stripe and Razorpay. They cover renewals, refunds and cancellations, and a daily check recovers unmatched payments.
  - title: Calls and recording
    points:
      - Moved group calls off the API servers onto dedicated media servers, then took self-hosted LiveKit **live in production**.
      - Built call recording, now in testing. It saves one file with everyone and one for each speaker, and the recorder turns itself on only around events.
  - title: Speed and safety
    points:
      - Fixed **300+** repeated queries and related bugs. A job over 100,000 members went from **40.8 s to 1.8 s** in benchmarks.
      - Closed **75 race conditions**, so the rules hold when people retry or act at the same moment.
      - Upgraded the production database while users stayed online.
  - title: Cloud and cost
    points:
      - Run production on AWS and GCP as code, with **35+ Terraform modules**. Build machines start only when they are needed.
      - Signed container images, short-lived credentials in place of stored keys, and weekly scans for known weaknesses.
      - Audited both clouds and removed waste worth **about 20%** of the monthly bill, with no slowdown.
stack: [Elixir, Phoenix, TypeScript, React, Tauri, PostgreSQL, Redis, WebRTC, LiveKit, Terraform, GitHub Actions, GCP, AWS]
---

I work on the whole product: the API behind the mobile, desktop and web apps, calls, payments, and the cloud it all runs on.
