# Docs index

| Doc | Purpose |
|-----|---------|
| **[ARCHITECTURE.md](./ARCHITECTURE.md)** | Whole product map — apps, all eight verification flows, public APIs, and the three log layers |
| **[CODEBASE-AUDIT.md](./CODEBASE-AUDIT.md)** | Read-only audit — schema, routes, HE/OTP traces, canvas coupling, risks, refactor estimate |
| **[FLOW-ARCHITECTURE.md](./FLOW-ARCHITECTURE.md)** | **Canonical AI reference** — subscription detect, HE, attribution, redirects, postbacks, invariants. §0.1 explains Detect vs Flow Builder vs Canvas button routing (KEEP/SIMPLIFY/REMOVE) |
| [SAFARICOM_HE_SETUP_GUIDE.md](./SAFARICOM_HE_SETUP_GUIDE.md) | Safaricom token → MSISDN admin checklist |
| [HE-DETECT-FLOW-ARCHITECTURE.md](./HE-DETECT-FLOW-ARCHITECTURE.md) | Short stub → points to FLOW-ARCHITECTURE |
| [WAP_MANAGER_DESIGN.md](./WAP_MANAGER_DESIGN.md) | Product / schema brief (funnel sketch may lag code) |
| [SAFWAP_VS_MANAGER_GAP.md](./SAFWAP_VS_MANAGER_GAP.md) | Gap analysis vs SAFWAP |
| [ROUTES.md](./ROUTES.md) | HTTP path → handler file map |
| [TEST-DUMMY-APIS.md](./TEST-DUMMY-APIS.md) | Local dummy checksub / subscribe / OTP URLs to paste on a campaign |

When changing public flow behaviour, update **FLOW-ARCHITECTURE.md** in the same PR.
