// `npm run guide:build` (slice 69, D-T13): writes the modelling rules of `docs/agent-guide/*.md` into the code files the
// agent's tool `get_modeling_guide` answers from: an outside tool's, and the chat's (slice 70). Run it in the same commit as a change of the rules; `tests/agent-guide.test.ts`
// fails while the two differ.

import { writeFileSync } from "node:fs";
import { CHAT_FILE, chatFileText, GUIDE_FILE, guideFileText } from "./lib/guide-text";

writeFileSync(GUIDE_FILE, guideFileText());
writeFileSync(CHAT_FILE, chatFileText());
console.log(`${GUIDE_FILE} and ${CHAT_FILE} written`);
