// Whether agents may read at all (slice 65, A12): `INFOMAPPER_AGENT_READ=on`. Unset, the endpoint does not exist and no
// table of `20261223120000_agent_read.sql` is read or written: both adapters call `assertAgentReadOn` before every read of
// them and refuse a write set that names one, so a database without that migration serves the app as before.

import { AGENT_ACCESS_TABLES } from "@/domain/agent/access";
import type { Write } from "@/domain/changes";
import { domainError, type DomainError } from "@/domain/errors";

export const AGENT_READ_ENV = "INFOMAPPER_AGENT_READ";
export const isAgentReadOn = (): boolean => process.env[AGENT_READ_ENV] === "on";
export const AGENT_READ_OFF = "Reading by agents is turned off on this server.";

export function assertAgentReadOn(): void {
  if (!isAgentReadOn()) throw new Error(`${AGENT_READ_OFF} (${AGENT_READ_ENV})`);
}

/** The refusal of a write to the agents' tables while the variable is unset, or null. */
export const agentWriteRefusal = (writes: readonly Write[]): DomainError | null =>
  !isAgentReadOn() && writes.some((w) => (AGENT_ACCESS_TABLES as readonly string[]).includes(w.table)) ? domainError("invalid", AGENT_READ_OFF) : null;
