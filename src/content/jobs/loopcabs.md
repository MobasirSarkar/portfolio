---
order: 2
company: Loopcabs
site: https://loopcabs.com
role: Full-stack software engineer
period: September 2026 to now
place: remote
star: Rigel
note: 97% of rides matched without staff
result: 97% of assigned rides matched without staff
drawings:
  - { kind: dispatch, title: "The nearest car on the map is often not the nearest by road" }
work:
  - title: Dispatch
    points: ["**97%** of assigned rides are matched without staff, in a median of **4 seconds**. If a car can't take it, the next best is tried at once."]
  - title: Tracking
    points: ["GPS trackers and driver phones feed one map. **49,000 positions** a day, saved within 7 seconds at p95, with failover when a source drops."]
  - title: Admin panel
    points: ["**25 modules** that staff use to run the fleet: live map, dashcam video, SOS alerts, rosters, shifts."]
  - title: Infrastructure
    points: ["All of production on AWS, **94 resources** in OpenTofu. 39 of them were made by hand before I brought them in."]
  - title: Releases
    points: ["**27 in 12 days**, at a median of **4.4 minutes** from tag to live."]
stack: [Go, React, TypeScript, PostgreSQL, Redis, AWS, OpenTofu, Docker]
---

I built most of the Go backend for a live ride-hailing service: 225,000 requests a day at a 5 ms median.
