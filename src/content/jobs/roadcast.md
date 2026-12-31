---
order: 3
company: Roadcast
site: https://roadcast.in
role: Full-stack software engineer
period: January to August 2026
place: Delhi
star: Aldebaran
note: 15 million GPS points a day
result: 15 million GPS points a day
drawings:
  - { kind: fleet, title: Every vehicle keeps sending its position, perSecond: 174 }
work:
  - title: Addresses
    points: ["Rebuilt the Go service that turns a position into an address. **20 µs** a lookup across 6M+ records, with **55% less CPU** in production."]
  - title: Sign-in
    points: ["One sign-in and permissions service for **20+ applications**, with under 15 ms authentication latency."]
  - title: Dashcams
    points: ["Helped build an Elixir service that takes **100,000+ events** a day, such as collisions, and passes them to Kafka."]
  - title: Log analysis
    points: ["Search and LLM tools that find causes faster. Recovery time after incidents fell by **45%**."]
stack: [Go, Elixir, Python, Kafka, GraphQL, Angular, PostgreSQL, Redis, Docker]
---

A fleet platform that follows 100,000+ devices as they move, and takes in more than 15 million GPS points a day.
