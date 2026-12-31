/** Who the site is about. Jobs and projects are in `src/content`. */
export const site = {
  url: "https://www.mobasir-portfolio.in",
  name: "Mobasir Sarkar",
  title: "Mobasir Sarkar, full-stack software engineer",
  description:
    "Full-stack software engineer in Gurugram, India. Group chat, ride dispatch, vehicle tracking, and the servers under them.",
  intro:
    "I'm a full-stack software engineer in Gurugram, India. I build the parts that have to keep up: group chat, ride dispatch, vehicle tracking, and the servers under them.",
  contact: "Write to me about a job, a project, or something on this page you'd have built differently.",
  email: "sarkar.mobasir@gmail.com",
  resume: "/Mobasir_Sarkar_resume.pdf",
  github: "https://github.com/MobasirSarkar",
  linkedin: "https://linkedin.com/in/mobasir-sarkar-744643299",
};

/** The sections of the home page. Each `id` is also its address, as in /#projects. */
export const menu = [
  { label: "Experience", id: "experience" },
  { label: "Projects", id: "projects" },
  { label: "Skills", id: "skills" },
  { label: "Contact", id: "contact" },
] as const;
export type SectionId = (typeof menu)[number]["id"];

export const links = [
  { label: "Resume", href: site.resume },
  { label: "GitHub", href: site.github },
  { label: "LinkedIn", href: site.linkedin },
];

/** Every word on the site that is not about one job or one project. */
export const words = {
  light: { dark: "Change to the light page", light: "Change to the dark page" },
  release: { group: "What happens to the release", works: "It works", breaks: "Something breaks", again: "Send it again" },
  tally: { group: "Read tracking", again: "Send another message", picture: "Tally marks, one for every database write that a single message caused" },
  dispatch: {
    group: "Choose the car by",
    line: "Straight line",
    road: "By road",
    refuse: "This driver says no",
    move: "Move the rider",
    rider: "rider",
    nobody: "Every driver has said no. Move the rider to start again.",
    picture: "A cratered moon with roads, seven cars and one rider. Click to move the rider.",
  },
  fleet: {
    count: "points since you opened this page, at the platform's average of",
    hint: "Each blue dot is one position on its way in. Drag the planet to turn it.",
    picture: "A small planet with four vehicles driving round it. Each one sends blue dots to a tower.",
  },
  night: {
    slider: "Time of night",
    hint: "An example night. Drag the moon to any hour.",
    play: "Play the night",
    pause: "Pause",
    picture: "A base on the ground, cut open, under a moon that moves with the time. Someone sleeps on the left. On the right a small creature works at a desk, under a board that shows the tests.",
  },
  project: {
    more: "How it works",
    why: "Why I built it",
    needs: "What it had to do",
    source: "Source on GitHub",
    watch: "Watch the demo",
    demo: "Demo",
    size: (size: string) => `The video is ${size}. It loads only when you press play.`,
    next: "Next:",
  },
};

/** The three pages that stand in for another one. They share one design, in `Status.tsx`. */
export const status = {
  loading: { title: "Finding it", text: "This page is on its way." },
  missing: { title: "Nothing here", text: "This page has moved or never existed." },
  broken: { title: "This page broke", text: "Something went wrong while opening it. Trying again often helps." },
  again: "Try again",
  home: "Go to the start",
};

export const skills = [
  { title: "Languages", points: ["Go, TypeScript, JavaScript, Python, Elixir, SQL, Bash"] },
  { title: "Backend", points: ["Node.js, NestJS, Fastify, Gin, Phoenix, FastAPI, REST, GraphQL, WebSockets, gRPC"] },
  { title: "Web and desktop", points: ["React, Next.js, Angular, Tauri, Tailwind CSS"] },
  { title: "Data", points: ["PostgreSQL, Redis, MongoDB, Elasticsearch, Kafka, RabbitMQ, NATS JetStream"] },
  { title: "Cloud", points: ["AWS, GCP, OpenTofu, Terraform, Docker, GitHub Actions, GitLab CI/CD, Linux"] },
  { title: "Live media and monitoring", points: ["WebRTC, LiveKit, OpenTelemetry, OpenObserve, CloudWatch"] },
  { title: "Education", points: ["Bachelor of Computer Applications, Maharshi Dayanand University, 2021 to 2024"] },
] as const;
