# Architecture decisions

- **Local-first:** No backend is required for a single evaluator working on one device. The trade-off is no cross-device sync; JSON backup is explicit.
- **Domain separation:** Scoring and backup validation are pure operations in the model module. The UI handles events, not business calculations.
- **Stable identifiers:** Rubrics use criterion IDs rather than display labels. Renaming criteria preserves existing scores; lowering an allowed maximum below a previously entered score is blocked.
- **Completion:** A score of zero counts as an assessed criterion. Empty fields do not. Session averages use complete evaluations only.
- **Security:** Free-text UI is constructed using DOM nodes and textContent. CSV export prefixes potential spreadsheet formulas. Restore validates the schema before overwriting anything.
- **Limitations:** A browser-local app is not a multi-evaluator gradebook, encrypted student-record store, or institutional LMS. The exported files themselves include evaluation data; protect them appropriately.
