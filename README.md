# Tredence HR Workflow Designer — React + TypeScript + React Flow

This repository delivers the front-end solution for the **Tredence Full Stack Developer Assignment**, covering the HR Workflow Designer module described in the attached specification PDF. The assignment focuses on providing a production-ready visual workflow builder with configurable nodes, mock API-driven simulations, and AI-assisted productivity flows.

The application enables HR process authors to design workflows via React Flow, configure nodes in a structured form experience, simulate execution using MSW-backed APIs, and leverage AI-powered helpers for rapid scaffolding and validation.

---

## 🚀 Tech Stack

- React 18 + Vite  
- TypeScript  
- React Flow  
- Tailwind CSS  
- MSW (Mock Service Worker)  
- Axios  
- Dagre auto-layout  
- Jest + React Testing Library  
- (Optional) Cypress/Playwright  

---

## 📦 Installation & Running Locally

```bash
npm install
npm run dev
```

The Mock Service Worker spins up automatically in development mode, providing `/automations` and `/simulate` endpoints without external dependencies.

### Tests

```bash
npm test
```

### Optional E2E (if you have Cypress configured)

```bash
npm run cypress:open
```

---

## 🧱 Project Architecture

```text
src/
  components/   – UI modules (Sidebar, CanvasArea, NodeConfigPanel, SimulationPanel, ErrorAssistant)
  nodes/        – Custom React Flow node components
  hooks/        – useFlowState (centralized workflow graph state)
  services/     – Axios API wrapper + aiMock (LLM simulation helpers)
  mock-api/     – MSW handlers for /automations and /simulate
  utils/        – Dagre layout helpers, workflow import/export utilities, validation helpers
  types/        – Strong TypeScript node and workflow definitions
```

Key architectural choices:

- **Separation of Concerns:** Canvas interaction, node configuration forms, and global state live in dedicated modules to prevent coupling and simplify reasoning.  
- **Type-Driven Design:** Node definitions use discriminated unions to guarantee safety when reading or mutating workflow data.  
- **Offline-First APIs:** MSW supplies deterministic endpoints to align with the assignment’s “no backend” constraint while keeping HTTP semantics intact.  
- **AI Isolation:** All AI-like functionality (workflow generator, suggestions, auto-fix) resides in `aiMock.ts`, easing future replacement with real LLM endpoints.

---

## 🧩 Features Implemented (Checklist)

### Core Workflow Features

- Visual drag-and-drop workflow builder  
- Custom node types: Start, Task, Approval, Automation, End  
- Dynamic form-based node configuration  
- Node type–specific validation rules  
- Auto-layout using Dagre  

### Simulation Features

- Workflow serialization  
- Mock execution simulation via `/simulate`  
- Timeline-based visualization  
- Node highlighting animation during simulation  

### AI-Assisted Features

- **AI Workflow Generator** (natural-language prompt → auto-built workflow)  
- **AI Suggest Values** (auto-fill node forms)  
- **AI Error Fix Assistant** (auto-correct workflow validation issues)  

### Utility Features

- Export workflow to JSON  
- Import workflow from JSON  
- Dark/Light theme toggle  
- Minimap + zoom controls  
- Visual validation error highlighting  

---

## ⚠️ Known Limitations

- Simulation logic is deterministic and not a full business rules engine.  
- AI helpers rely on deterministic heuristics; they do not call external LLM services.  
- Validation focuses on common HR workflow constraints and is not an exhaustive graph validator.  
- Persistence is intentionally omitted to match the assignment scope; workflows live in memory.  

---

## 🚀 Future Improvements

- Advanced workflow rules engine with conditional branches and timers  
- Real-time collaborative editing with multi-user cursors  
- Cloud persistence (e.g., Firestore, Postgres) and version history  
- Server-side validation and execution orchestration  
- Node templates and reusable workflow library  

---

### 🚀 Deployment (Vercel)

This project deploys cleanly to Vercel with the following configuration:

- **Build Command**

  ```bash
  npm run build
  ```

- **Output Directory**

  ```text
  dist
  ```

- **Install Command**

  ```bash
  npm install
  ```

- **Framework Preset**

  ```text
  Vite
  ```

Notes:

- Mock Service Worker (MSW) is registered only during development; the production build omits the service worker to avoid intercepting live requests.  
- No server-side runtime is required—the generated `dist` bundle is fully static.  

---

## 📄 License

For Tredence evaluation purposes.  

---

### ✅ Final Developer Checklist

1. Install dependencies

   ```bash
   npm install
   ```

2. Run the development server

   ```bash
   npm run dev
   ```

3. Open `http://localhost:5173`

4. Test core functionality
   - Drag/drop nodes
   - Configure node fields
   - Run AI Workflow Generator
   - Run Simulation panel
   - Validate error assistant
   - Export JSON
   - Import JSON
   - Test theme toggle

5. Build for production

   ```bash
   npm run build
   ```

6. Deploy to Vercel.

---

### 📤 Submission Overview (Tredence Assignment)

This project was created as part of the **Tredence Full Stack Developer Assignment**. It delivers:

- Full React Flow workflow designer  
- Node configuration engine  
- Simulation module  
- AI workflow generator  
- AI error fix assistant  
- Export/Import JSON  
- Theme system  
- Minimap + zoom controls  
- Full TypeScript architecture  
- MSW-backed API mocking  
- Production-ready deployment + CI workflow  

Reference: [Build Prototype PDF](./docs/Tredence-HR-Workflow-Designer.pdf)
