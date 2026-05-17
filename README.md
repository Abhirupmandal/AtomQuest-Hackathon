# AtomQuest Hackathon 1.0 - Enterprise Goal Setting & Tracking Portal

> **A premium, high-fidelity, and cost-optimized Next.js enterprise application designed for Atomberg's goal alignment, performance index auditing, and rule-based organizational escalations.**

[![Next.js](https://img.shields.io/badge/next.js-%23000000.svg?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/react-%2320232d.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/typescript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![TailwindCSS](https://img.shields.io/badge/tailwindcss-%2338B2AC.svg?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Prisma](https://img.shields.io/badge/Prisma-398278?style=for-the-badge&logo=Prisma&logoColor=white)](https://www.prisma.io/)
[![SQLite](https://img.shields.io/badge/sqlite-%2307405e.svg?style=for-the-badge&logo=sqlite&logoColor=white)](https://www.sqlite.org/)
[![Redis](https://img.shields.io/badge/redis-%23DD0031.svg?style=for-the-badge&logo=redis&logoColor=white)](https://redis.io/)

---

## System Architecture Diagram

Below is the complete architectural layout illustrating the data flow, security boundaries, asynchronous notification triggers, and the performance caching layers:

```mermaid
graph TD
    %% Roles & Access Points
    subgraph ClientDesk ["Client Desk (Browser UI)"]
        EmpUI["Employee Portal (Draft Goals, Check-ins)"]
        MgrUI["Manager Review Desk (Approvals, Comments)"]
        AdmUI["Executive Admin Workspace (Analytics, Escalations)"]
    end

    %% Routing & Authentication Layer
    subgraph EdgeGateway ["Enterprise Edge Gateway"]
        SSO["Microsoft Entra ID (Azure AD SSO)"]
        CookieAuth["Cookie-based Session Manager"]
    end

    %% Application Server
    subgraph NextCore ["Next.js 16 Production Core (Serverless Hosting)"]
        subgraph ServerActions ["Server Actions (Type-Safe RPC)"]
            GoalAction["Goal Form Actions (Validations)"]
            CheckInAction["Quarterly Check-in Handler"]
            AdminActions["Admin Escalation & Salary Engine"]
        end
        
        subgraph DataStrategy ["Data & Caching Strategy"]
            Redis["Redis Cache Layer (Dashboard Buffering)"]
            PrismaORM["Prisma ORM Client"]
        end
    end

    %% Persistence & Notification Layer
    subgraph StorageWebhooks ["Storage & Webhooks"]
        SQLite["SQLite Database File (dev.db)"]
        TeamsBot["MS Teams Webhook Notification Dispatcher"]
    end

    %% Connections
    EmpUI & MgrUI & AdmUI --> SSO
    SSO --> CookieAuth
    CookieAuth --> GoalAction & CheckInAction & AdminActions
    GoalAction & CheckInAction & AdminActions --> Redis
    Redis --> PrismaORM
    PrismaORM --> SQLite
    AdminActions -.-> TeamsBot
```

---

## Complete Technology Stack & Choices

| Layer | Technology | Selection Rationale & Cost Benefits |
| :--- | :--- | :--- |
| **Core Framework** | **Next.js 16 (App Router)** | Hybrid static/server rendering allows blazing-fast initial load times while Server Actions provide type-safe API operations without HTTP roundtrip overheads. |
| **Language** | **TypeScript** | Strict compile-time checks guarantee zero runtime component-import failures during critical employee evaluations. |
| **Styling & UI** | **Vanilla CSS + Tailwind CSS v4** | Custom-engineered glassmorphic dark-mode aesthetics provide a state-of-the-art enterprise user experience (UX) satisfying premium design guidelines. |
| **Database ORM** | **Prisma ORM** | Schema migration safety and database-agnostic client allows seamless transition from local evaluation engines to relational server systems. |
| **Persistence** | **SQLite (dev.db)** | Completely serverless, zero-maintenance database file. Eliminates hosting network latency and incurs **$0 active hosting costs**, perfect for micro-services and prototypes. |
| **Caching Engine** | **Redis Caching Layer** | In-memory key-value caching protects database nodes from dashboard-refresh queries, drastically reducing active server workloads. |

---

## Role-Based End-to-End User Journeys

The portal supports three fully realized user journeys, each validated with strict server-side logic:

```mermaid
flowchart TD
    Start([SSO Authentication]) --> RoleSelect{Role Selected}

    subgraph Employee ["Employee Journey"]
        RoleSelect -->|EMPLOYEE| Create["Create Goals (Thrust Areas & UoM)"]
        Create --> Validate{"Weight Validation"}
        Validate -->|Fail: <10% per goal or total != 100%| Create
        Validate -->|Pass: Exactly 100%| Submit["Submit Sheet to Manager"]
        Submit --> Locked["Sheet Locked (SUBMITTED)"]
        Locked --> LogActuals["Log Quarterly Actuals (Once Approved)"]
    end

    subgraph Manager ["Manager Journey"]
        RoleSelect -->|MANAGER| Roster["Span of Control Employee Roster"]
        Roster --> Review["Review Submitted Sheets"]
        Review --> Return["Return with Feedback (DRAFT)"]
        Review --> Approve["Approve & Lock Goal Weights"]
        Approve --> Coaching["Add Quarterly Coaching Comments"]
    end

    subgraph Admin ["Executive Admin Journey"]
        RoleSelect -->|ADMIN| Console["HR Admin Control Center"]
        Console --> Shared["Push Global Shared Goals (Safety/KPI)"]
        Console --> Warnings["Adjust Warnings & Salary Levels"]
        Console --> Audit["Search Live Audit Trail Logs"]
        Console --> CSV["Export Corporate Achievement CSV"]
        Console --> Timeline["Toggle Active Escalation Windows"]
    end

    classDef empStyle fill:#042f1a,stroke:#10b981,stroke-width:1px,color:#fff;
    classDef mgrStyle fill:#0c0a09,stroke:#6366f1,stroke-width:1px,color:#fff;
    classDef admStyle fill:#1e1b4b,stroke:#a855f7,stroke-width:1px,color:#fff;
    class Employee empStyle;
    class Manager mgrStyle;
    class Admin admStyle;
```

### 1. The Employee Journey
1. **SSO Authentication:** Sign in securely using Microsoft Entra ID or seed credentials.
2. **Drafting Goals:** Add up to 8 goals, classifying them by corporate **Thrust Areas** (e.g., Sales, Operations, Safety) and **Unit of Measure (UoM) Types** (Numeric, Percent, Timeline, Zero-Based).
3. **Validation Gates:** The system actively locks form submissions unless:
   - Each goal carries a minimum weightage of **10%**.
   - Total weightage across all goals sums to exactly **100%**.
4. **Submission:** Lock the sheet from further changes and push to the manager's pending folder.
5. **Quarterly Actuals Logging:** Once approved, record actual accomplishments during open quarterly check-in windows.

### 2. The Manager (L1) Journey
1. **Roster Monitoring:** Instantly see the names, emails, and direct reports under your span of control.
2. **Review Desk:** Review employee goal sheets. Adjust targets/weights if necessary (which creates an entry in the system **Audit Trail**).
3. **Approval Decision:**
   - **Return:** Revert the sheet to DRAFT with feedback comments, reopening input privileges for the employee.
   - **Approve & Lock:** Seal the sheet's weightages, unlocking the employee's quarterly achievement trackers.
4. **Qualitative Coaching:** Review logged quarterly achievements and enter coaching feedback comments.

### 3. The Executive Admin (HR) Journey
1. **Global Mandates:** Push corporate KPIs or safety shared goals simultaneously to all employee sheets.
2. **Talent Governance:** Control employee salary values and issue/clear warnings across the **5-Layer Pre-Layoff Warning Scale**.
3. **Audit Room:** Filter and track active manager/employee tasks, and export a complete organizational **Achievement Report as a CSV**.
4. **Escalations & Analytics:** Toggle active submission timeline thresholds and view live escalations (Employee -> Manager -> HR Skip-level notifications).

---

## Setup & Production Deployment

### 1. Local Evaluation
1. Clone the repository and navigate to the project directory:
   ```bash
   cd portal
   ```
2. Install optimized enterprise dependencies:
   ```bash
   npm install
   ```
3. Initialize the serverless persistence engine and seed demo credentials:
   ```bash
   npx prisma db push
   npx tsx prisma/seed.ts
   ```
4. Fire up the development environment:
   ```bash
   npm run dev
   ```

### 2. Enterprise Production Hosting
* **App Server:** Easily deployable to **Vercel** with one click.
* **Database Scaling:** Transition seamlessly from SQLite to PostgreSQL by altering the `provider` line in `prisma/schema.prisma` to `postgresql` and passing a connection string from Supabase, Neon, or AWS RDS.

---

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

Copyright (c) 2026 Abhirup Mandal
