import { z } from 'zod';

// The CSP forbids `eval`, and zod probes it before its code-generating fast path: the probe alone
// is a CSP violation. It has to run before the first schema is defined, and zod stays off the
// landing, so each lazy root that reaches zod (the demos' layout, the app's agent tools) imports
// this module first.
z.config({ jitless: true });
