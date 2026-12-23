<div align="center">
  <img src="dist/assets/logo.svg" width="76" alt="Assessia logo">
  <h1>Assessia</h1>
  <p><strong>Assess with clarity. Give feedback with context.</strong></p>
  <p>A browser-local, rubric-driven workspace for educators and technical interview-style project reviews.</p>
  <img src="docs/screenshots/showcase.jpg" width="100%" alt="Assessia product showcase with the actual evaluation and feedback interfaces">
</div>

## Why Assessia?

During live project presentations, an educator needs to evaluate the software, follow a student's explanation, remember technical questions, and give actionable feedback. Paper forms and scattered notes make that difficult. Assessia puts the rubric, observed evidence, scoring, and follow-up in one place. It records what the evaluator actually observed rather than automatically judging the learner.

## Experience

| Evaluation workspace | Session results |
| --- | --- |
| ![Evaluation](docs/screenshots/evaluation.jpg) | ![Results](docs/screenshots/results.jpg) |
| **Rubric builder** | **Evidence and feedback** |
| ![Rubric](docs/screenshots/rubric.jpg) | ![Feedback](docs/screenshots/feedback.jpg) |

All screenshots show the running application with fictional demonstration participants.

## Features

- Multiple assessment sessions with independent rubrics and participant rosters
- Custom criterion names and point limits; individual or bulk roster entry
- Live scores, one-tap full marks, completion status and completed-only averages
- Separate observation notes, personal feedback and technical Q&A records
- Automatic browser-local persistence; zero and unassessed are distinct
- CSV results export, validated JSON backup/restore and native file sharing where supported
- Responsive desktop, tablet and phone layouts
- No third-party dependencies, backend, account registration or analytics

## Run locally

Requires Node.js 20 or later.

```bash
git clone https://github.com/goncakoprulu/assessia.git
cd assessia
npm start
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). The workspace starts with fictional sample data. Select **New assessment** to begin an empty session, then define its rubric and add participants.

The static `dist/` directory can also be served by any HTTPS static host. No environment variables or API keys are required.

## Architecture

```mermaid
flowchart LR
    UI["Responsive UI"] --> APP["Application controller"]
    APP --> DOMAIN["Rubric and scoring domain"]
    APP --> STORE["Storage adapter"]
    STORE --> LOCAL["Browser localStorage"]
    DOMAIN --> CSV["CSV exporter"]
    STORE --> JSON["JSON backup / restore"]
```

```text
dist/
├── index.html
└── assets/
    ├── app.js       # Application controller and UI rendering
    ├── model.js     # Rubrics, scoring, schema validation, CSV
    ├── storage.js   # Persistence and file export
    ├── style.css    # Responsive design system
    └── logo.svg
scripts/serve.mjs    # Dependency-free development server
tests/model.test.mjs # Domain and storage unit tests
docs/screenshots/    # Real UI captures and product mockup
.github/workflows/   # Automated test workflow
```

## Quality and verification

```bash
npm test
```

Automated tests cover score ranges, decimal scoring, missing vs. zero, completion, CSV formula injection, backup validation, and storage round trips. A browser smoke test also verified the seeded evaluation, full-score action, editing a score, refresh persistence, the results and rubric views, and a downloaded JSON backup.

## Data and privacy

Assessia is intentionally local-first. The app does not transmit roster names, scores or notes to a server. Data remains in browser storage on the current device and origin, and can be removed by browser data clearing or private browsing behavior. Back up after each session; do not commit backup files or real student data to a public repository. Use institution-approved storage and sharing practices for academic records. Backup import validates the schema and asks before replacing the workspace.

## Roadmap

- Accessible keyboard-first scoring improvements
- Explicit rubric version snapshots for long-running sessions
- Printable individual feedback reports and institution-specific integrations
- Optional secure sync, subject to privacy requirements

---

**Product direction & design:** Gonca Köprülü

Built as an independent portfolio project inspired by real teaching workflows.
