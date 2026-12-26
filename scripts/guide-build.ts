// `npm run guide:build` (slice 69, D-T13): writes the modelling rules of `docs/agent-guide/*.md` into the code file the
// agent's tool `get_modeling_guide` answers from. Run it in the same commit as a change of the rules; `tests/agent-guide.test.ts`
// fails while the two differ.

import { writeFileSync } from "node:fs";
import { GUIDE_FILE, guideFileText } from "./lib/guide-text";

writeFileSync(GUIDE_FILE, guideFileText());
console.log(`${GUIDE_FILE} written`);
