// The reader and the plan, loaded with a dynamic `import()` when the dialog reads a file (slice 62, D-T5): `yaml` and
// micromark stay out of the canvas page's first load.

import { planLdm, type LdmPlan, type LdmWorkspace } from "@/domain/ldm/plan";
import { readLdm } from "@/domain/ldm/read";

export const planFile = (text: string, workspace: LdmWorkspace): LdmPlan => planLdm(readLdm(text), workspace);
