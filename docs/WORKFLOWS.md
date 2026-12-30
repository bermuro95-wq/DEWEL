# Workflows (as built)
```mermaid
flowchart LR
  R[Register] --> V{Administrator review}
  V -->|approve| I[DEWEL ID] --> C[Coordinator assigns clinician]
  V -->|correction| R
  V -->|reject| X[No access]
  C --> S[Manual health status] --> N[Participant notified]
  S -->|Yellow or Red| F[Undated follow-up task and staff alert]
```
```mermaid
flowchart LR
  L[Email and password] --> A[Supabase Auth session] --> Ro[Role lookup] --> P[Protected page] --> RLS[Database rules on every query]
```
```mermaid
stateDiagram-v2
  [*] --> requested
  requested --> confirmed
  confirmed --> completed
  requested --> cancelled
  confirmed --> cancelled
```
```mermaid
flowchart LR
  Cr[Clinician creates referral] --> At[Attended or not attended] --> Co[Completed, outcome recorded]
```
