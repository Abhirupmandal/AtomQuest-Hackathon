# 🌌 AtomQuest Hackathon 1.0 - Enterprise Goal Setting & Tracking Portal

> **A premium, high-fidelity, and cost-optimized Next.js enterprise application designed for Atomberg's goal alignment, performance index auditing, and rule-based organizational escalations.**

---

## 🏛️ System Architecture Diagram

Below is the complete architectural layout illustrating the data flow, security boundaries, asynchronous notification triggers, and the performance caching layers:

```mermaid
graph TD
    %% Roles & Access Points
    subgraph Client Desk (Browser UI)
        EmpUI["👤 Employee Portal (Draft Goals, Check-ins)"]
        MgrUI["👥 Manager Review Desk (Approvals, Comments)"]
        AdmUI["⚡ Executive Admin Workspace (Analytics, Escalations)"]
    end

    %% Routing & Authentication Layer
    subgraph Enterprise Edge Gateway
        SSO["🔐 Microsoft Entra ID (Azure AD SSO)"]
        CookieAuth["🍪 Cookie-based Session Manager"]
    end

    %% Application Server
    subgraph Next.js 16 Production Core (Serverless Hosting)
        subgraph Server Actions (Type-Safe RPC)
            GoalAction["📝 Goal Form Actions (Validations)"]
            CheckInAction["🎯 Quarterly Check-in Handler"]
            AdminActions["⚙️ Admin Escalation & Salary Engine"]
        end
        
        subgraph Data & Caching Strategy
            Redis["⚡ Redis Cache Layer (Dashboard Buffering)"]
            PrismaORM["💎 Prisma ORM Client"]
        end
    end

    %% Persistence & Notification Layer
    subgraph Storage & Webhooks
        SQLite["💾 SQLite Database File (dev.db)"]
        TeamsBot["💬 MS Teams Webhook Notification Dispatcher"]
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

## 🛠️ Complete Technology Stack & Choices

| Layer | Technology | Selection Rationale & Cost Benefits |
| :--- | :--- | :--- |
| **Core Framework** | **Next.js 16 (App Router)** | Hybrid static/server rendering allows blazing-fast initial load times while Server Actions provide type-safe API operations without HTTP roundtrip overheads. |
| **Language** | **TypeScript** | Strict compile-time checks guarantee zero runtime component-import failures during critical employee evaluations. |
| **Styling & UI** | **Vanilla CSS + Tailwind CSS v4** | Custom-engineered glassmorphic dark-mode aesthetics provide a state-of-the-art enterprise user experience (UX) satisfying premium design guidelines. |
| **Database ORM** | **Prisma ORM** | Schema migration safety and database-agnostic client allows seamless transition from local evaluation engines to relational server systems. |
| **Persistence** | **SQLite (dev.db)** | Completely serverless, zero-maintenance database file. Eliminates hosting network latency and incurs **$0 active hosting costs**, perfect for micro-services and prototypes. |
| **Caching Engine** | **Redis Caching Layer** | In-memory key-value caching protects database nodes from dashboard-refresh queries, drastically reducing active server workloads. |

---

## 🗺️ Role-Based End-to-End User Journeys

The portal supports three fully realized user journeys, each validated with strict server-side logic:

```mermaid
stateDiagram-v2
    [*] --> LoginPortal : Authenticate SSO / Entra ID
    
    state Employee_Journey {
        LoginPortal --> CreateGoals : Role = EMPLOYEE
        CreateGoals --> CheckValidations : Add Target & Weightage (>10%)
        CheckValidations --> SubmitGoalSheet : Weightage Sums to Exactly 100%
        SubmitGoalSheet --> WaitForApproval : Lock Sheet to SUBMITTED
        WaitForApproval --> LogQuarterlyActuals : Status = APPROVED
    }

    state Manager_Journey {
        LoginPortal --> PendingRoster : Role = MANAGER
        PendingRoster --> ReviewGoals : Inspect Reportee Drafts
        ReviewGoals --> ReturnToDraft : Request Adjustments with Comments
        ReviewGoals --> ApproveAndLock : Status Reached = APPROVED
        ApproveAndLock --> AddCheckinComments : Add Quarterly Feedback
    }

    state Admin_Journey {
        LoginPortal --> AdminConsole : Role = ADMIN
        AdminConsole --> DispatchKPIs : Push Global Shared Goals
        AdminConsole --> SetWarnings : Adjust Salary & 5-Layer Warnings
        AdminConsole --> AuditTracker : View Real-time Work Logs & Export CSV
        AdminConsole --> EscalationDesk : Adjust Timelines & View Escalations Log
    }
```

### 1. 👤 The Employee Journey
1. **SSO Authentication:** Sign in securely using Microsoft Entra ID or seed credentials.
2. **Drafting Goals:** Add up to 8 goals, classifying them by corporate **Thrust Areas** (e.g., Sales, Operations, Safety) and **Unit of Measure (UoM) Types** (Numeric, Percent, Timeline, Zero-Based).
3. **Validation Gates:** The system actively locks form submissions unless:
   - Each goal carries a minimum weightage of **10%**.
   - Total weightage across all goals sums to exactly **100%**.
4. **Submission:** Lock the sheet from further changes and push to the manager's pending folder.
5. **Quarterly Actuals Logging:** Once approved, record actual accomplishments during open quarterly check-in windows.

### 2. 👥 The Manager (L1) Journey
1. **Roster Monitoring:** Instantly see the names, emails, and direct reports under your span of control.
2. **Review Desk:** Review employee goal sheets. Adjust targets/weights if necessary (which creates an entry in the system **Audit Trail**).
3. **Approval Decision:**
   - **Return:** Revert the sheet to DRAFT with feedback comments, reopening input privileges for the employee.
   - **Approve & Lock:** Seal the sheet's weightages, unlocking the employee's quarterly achievement trackers.
4. **Qualitative Coaching:** Review logged quarterly achievements and enter coaching feedback comments.

### 3. ⚡ The Executive Admin (HR) Journey
1. **Global Mandates:** Push corporate KPIs or safety shared goals simultaneously to all employee sheets.
2. **Talent Governance:** Control employee salary values and issue/clear warnings across the **5-Layer Pre-Layoff Warning Scale**.
3. **Audit Room:** Filter and track active manager/employee tasks, and export a complete organizational **Achievement Report as a CSV**.
4. **Escalations & Analytics:** Toggle active submission timeline thresholds and view live escalations (Employee $\to$ Manager $\to$ HR Skip-level notifications).

---

## ⚡ Setup & Production Deployment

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
