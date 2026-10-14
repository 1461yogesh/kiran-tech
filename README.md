# 🏭 Kiran Tech — Industrial Automation Portal

A modern web portal for **Kiran Tech**, an industrial automation and engineering services provider. The site presents core services, helps clients submit and track service requests, and gives the operations team an admin workspace for managing requests and communication.

> **Focus areas:** PLC programming · Robot programming · Mechanical fabrication · Automation components

<p align="center">
  <a href="#services">Services</a> ·
  <a href="#features">Features</a> ·
  <a href="#technology-stack">Technology</a> ·
  <a href="#setup">Setup</a> ·
  <a href="#security">Security</a>
</p>

---

## 📸 Screenshots

Add screenshots from the running application to `docs/screenshots/` and update these paths to match your filenames.

| Home page | Core services |
|---|---|
| `docs/screenshots/home.png` | `docs/screenshots/services.png` |

| About section | Contact section |
|---|---|
| `docs/screenshots/about.png` | `docs/screenshots/contact.png` |

To display them directly in this README after uploading the images, uncomment and use the Markdown below:

```md
![Kiran Tech home page](docs/screenshots/home.png)
![Kiran Tech services](docs/screenshots/services.png)
![Kiran Tech about section](docs/screenshots/about.png)
![Kiran Tech contact section](docs/screenshots/contact.png)
```

## 🧰 Services

- **PLC Programming** — PLC software development, legacy-code modification, I/O mapping, fault recovery, and commissioning support.
- **Robot Programming** — Industrial robot programming and integration support for platforms such as ABB, FANUC, KUKA, and Yaskawa, depending on project requirements.
- **Mechanical Work** — Mechanical design, tooling and fabrication, pneumatic installations, and machine-overhaul support.
- **Automation Components** — Supply of industrial automation components such as PLCs, photoelectric sensors, variable-frequency drives, HMIs, and control gear.

## ✨ Features

- Responsive service-oriented landing page with clear navigation.
- Service cards describing the main industrial automation offerings.
- Client workflow for submitting service requirements and tracking requests.
- Supabase Authentication for sign-in and access control.
- PostgreSQL database with Row Level Security (RLS) policies.
- Supabase Storage for supported files or attachments.
- Realtime updates for request status and operational activity.
- Admin workspace for reviewing and managing service requests.
- Secure internal notes for operations workflows.
- Resend email integration for service-related notifications.

*Authentication, tracking, file upload, admin, realtime, and email features depend on the configured backend services and the current implementation.*

## 🧱 Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | HTML, CSS, vanilla JavaScript | Responsive UI and client interactions |
| Authentication | Supabase Auth | User sign-in and session management |
| Database | Supabase PostgreSQL | Store service requests and related records |
| Authorization | PostgreSQL Row Level Security | Enforce user- and role-based data access |
| File storage | Supabase Storage | Store supported uploads and attachments |
| Live updates | Supabase Realtime | Reflect permitted changes without manual refresh |
| Email | Resend | Send service-related email notifications through a trusted server-side function |

## 🔄 How It Works

1. A visitor explores the services and submits a service requirement.
2. The application validates the input and sends the request to the configured backend.
3. Supabase Auth identifies signed-in users where authentication is required.
4. PostgreSQL stores the request and applies RLS policies to each database operation.
5. Authorized staff review requests in the admin workspace and update their status or add internal notes.
6. Realtime subscriptions can reflect supported changes in the interface, while server-side email integration can send notifications.

## ⚙️ Setup

> This is a general setup guide. Keep the commands and configuration names aligned with the actual files in your repository.

### 1. Clone the repository

```bash
git clone https://github.com/1461yogesh/kiran-tech.git
cd kiran-tech
```

### 2. Configure Supabase

1. Create a project at [Supabase](https://supabase.com/).
2. Create the database tables, indexes, and policies required by the application.
3. Enable Row Level Security on tables that contain client requests, user information, or internal notes.
4. Configure the authentication providers and allowed redirect URLs used by the project.
5. Create Storage buckets and access policies if the app supports uploaded files.
6. Add the project URL and **publishable/anon key** to the frontend configuration using the approach expected by the codebase.

For a vanilla JavaScript app, the public Supabase URL and publishable/anon key may be used in the browser. These are not substitutes for authorization: RLS policies must enforce access to the data.

### 3. Configure email safely

Configure Resend through a server-side endpoint, backend service, or Supabase Edge Function. Store the Resend API key as a server-side secret, never in browser JavaScript or a public repository. Validate requests and restrict who can trigger privileged notifications.

### 4. Run locally

If the project is a static HTML/CSS/JavaScript site, you can run a local development server from the project root:

```bash
python -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000). If your repository provides its own development command or backend, follow that project-specific command instead.

### 5. Deploy

Deploy the frontend to a static hosting provider that supports your project. Before launch, configure production environment values, authentication redirect URLs, database policies, Storage policies, and the server-side email function in the hosting provider or Supabase dashboard.

## 🔐 Security

- Enable and test RLS for every table containing non-public data.
- Apply least-privilege policies for clients, staff, and administrators.
- Never place Supabase `service_role` keys, Resend API keys, or other privileged secrets in frontend code.
- Keep internal notes visible only to authorized staff; do not rely on hiding UI elements as a security control.
- Validate and sanitize user-submitted data on trusted server-side boundaries where appropriate.
- Restrict Storage access and validate upload types and sizes.
- Avoid placing real customer details, credentials, or confidential operational data in screenshots or test fixtures.
- Test access rules with both authorized and unauthorized accounts before deployment.

## ✅ Suggested Testing Checklist

- [ ] Main navigation and service sections work on desktop and mobile.
- [ ] Request forms validate required fields and show useful error messages.
- [ ] Signed-out users cannot access protected pages or records.
- [ ] Clients can access only the requests they are authorized to see.
- [ ] Admin-only actions are enforced by backend/database authorization.
- [ ] Internal notes are not visible to client accounts.
- [ ] Realtime updates respect authorization policies.
- [ ] Uploads follow Storage rules and file restrictions.
- [ ] Email notifications work without exposing the Resend API key.
- [ ] Production redirect URLs and secrets are configured correctly.

## 🚀 Possible Improvements

- Request status timeline with clear stages and timestamps.
- Search, filtering, and pagination in the admin desk.
- Email templates branded to Kiran Tech.
- File attachments for drawings, specifications, and supporting documents.
- Audit history for important administrative actions.
- Accessibility improvements and automated tests.
- A project gallery showing completed work, published only with permission.

## 👨‍💻 Project

**Kiran Tech** — Industrial Automation Solutions

Repository: [github.com/1461yogesh/kiran-tech](https://github.com/1461yogesh/kiran-tech)

## 📄 License

Add a `LICENSE` file if you want to publish the project under a specific open-source license. Until then, no open-source license should be assumed.
