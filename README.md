![Kiran Tech project banner](assets/project-banner.svg)

<div align="center">
  <h1>🏭 Kiran Tech</h1>
  <p><strong>An industrial automation and engineering services portal with client request tracking and an admin workspace.</strong></p>
  <p>
    <img src="https://img.shields.io/badge/Frontend-HTML%20%7C%20CSS%20%7C%20JavaScript-E34F26?style=for-the-badge" alt="HTML CSS JavaScript" />
    <img src="https://img.shields.io/badge/Backend-Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase" />
    <img src="https://img.shields.io/badge/Email-Resend-000000?style=for-the-badge" alt="Resend" />
  </p>
</div>

---

## About the project

**Kiran Tech** is a modern web portal for an industrial automation and engineering services provider. The site presents core services—PLC programming, robot programming, mechanical fabrication, and automation components—helps clients submit and track service requests, and provides the operations team with an admin workspace for managing requests and communication.

Authentication, tracking, file uploads, admin tools, realtime updates, and email notifications depend on the configured backend services and current implementation.

## Services and modules

| Module | Purpose |
|---|---|
| PLC programming | PLC software development, legacy-code modification, I/O mapping, fault recovery, and commissioning |
| Robot programming | Industrial robot programming and integration for platforms such as ABB, FANUC, KUKA, and Yaskawa |
| Mechanical work | Mechanical design, tooling and fabrication, pneumatic installations, and machine overhauls |
| Automation components | Supply of PLCs, photoelectric sensors, variable-frequency drives, HMIs, and control gear |
| Client request portal | Submit service requirements and track request status |
| Admin workspace | Review requests, update status, and manage secure internal notes |

## Technology stack

| Technology | Role |
|---|---|
| HTML, CSS, Vanilla JavaScript | Responsive UI and client interactions |
| Supabase Auth | User sign-in and session management |
| Supabase PostgreSQL | Store service requests and related records |
| PostgreSQL Row Level Security | Enforce user- and role-based data access |
| Supabase Storage | Store supported uploads and attachments |
| Supabase Realtime | Reflect permitted status updates without manual refresh |
| Resend | Server-side email notifications |
| Git and GitHub | Version control |

## Architecture

```text
Browser (HTML / CSS / Vanilla JS)
      │
      ├── Supabase Client
      │     ├── Supabase Auth
      │     ├── PostgreSQL + Row Level Security (RLS)
      │     ├── Supabase Storage
      │     └── Supabase Realtime
      │
      └── Server-side / Edge Function
            └── Resend Email API
```

## Run locally

### 1. Clone the repository

```bash
git clone https://github.com/1461yogesh/kiran-tech.git
cd kiran-tech
```

### 2. Configure Supabase

1. Create a project at [Supabase](https://supabase.com/).
2. Create the required database tables, indexes, and RLS policies.
3. Configure authentication providers, allowed redirect URLs, and Storage bucket policies.
4. Add your Supabase project URL and **publishable/anon key** to the frontend configuration.

### 3. Configure email safely

Configure Resend through a server-side endpoint, backend service, or Supabase Edge Function. Store the Resend API key as a server-side secret, never in browser JavaScript or a public repository.

### 4. Start a local web server

**Python**
```bash
python -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000).

## Security notes

- Enable and test RLS for every table containing non-public data.
- Apply least-privilege policies for clients, staff, and administrators.
- Never place Supabase `service_role` keys, Resend API keys, or other privileged secrets in frontend code.
- Keep internal notes visible only to authorized staff at the database level.
- Restrict Storage access and validate upload types and sizes.

## Developer and license

**Developer:** [Yogesh Kumar](https://github.com/1461yogesh)  
**Repository:** [1461yogesh/kiran-tech](https://github.com/1461yogesh/kiran-tech)  
**License:** Add a `LICENSE` file if you want to define permissions for reuse and redistribution.

---

<div align="center">
  <strong>Kiran Tech — Industrial Automation Solutions.</strong>
  <p><sub>Streamlining engineering service requests and operations.</sub></p>
</div>