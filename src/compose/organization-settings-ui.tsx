"use client";

// The client part of "Organization settings…" (slice 44, S44-03): each section's component by the key the shown list
// (`organization-settings.ts`, read by the shell) names. InfoMapper's dialog draws them in this order.

import type { ComponentType } from "react";
import { CatalogEditorsSection, type SettingsSectionProps } from "@/modules/infocatalog/app/editors";

export type { SettingsSave, SettingsSectionProps } from "@/modules/infocatalog/app/editors";

export const ORGANIZATION_SETTINGS_SECTIONS: Readonly<Record<string, ComponentType<SettingsSectionProps>>> = {
  "catalog-editors": CatalogEditorsSection,
};
