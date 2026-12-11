// S50-03: the example shows chapter B's story read-only: each system's imports, BOOKING's two and FLEET's one open
// changes to resolve, FLEET's resolved retirement, the columns' states (missing, retired, not needed), WEATHER and
// DOCK_FEED, GPS data and the two notes; no action is offered, and nothing is written.

import { signInAs } from "../slice-00/helpers";
import { test, expect } from "./fixtures";
import { exampleCanvasUrl, fileHash } from "../slice-48/helpers";
import { SOURCES } from "./helpers";

const SOURCES_CANVAS = (query: string) => exampleCanvasUrl("Learn: B Sources", "Topic: Source systems", query);
const REIMPORT = (query: string) => exampleCanvasUrl("Learn: B Sources", "Topic: Re-import", query);
const STATES = (query: string) => exampleCanvasUrl("Learn: B Sources", "Topic: Column states", query);

test("S50-03: the systems' imports and changes to resolve, read-only", async ({ page }) => {
  await signInAs(page, "Marek Lis");
  const before = fileHash();

  await page.goto(SOURCES_CANVAS(`?system=${SOURCES.system("BOOKING")}`));
  const system = page.getByTestId("panel-source-system");
  // slice 51: 27 mapped since REFERRED_BY feeds Customer.referred_by
  await expect(system.getByTestId("system-counts")).toHaveText("4 tables, 29 columns, 27 mapped, 1 missing from source");
  await expect(system.getByTestId("change-card")).toHaveCount(2);
  await expect(system.getByTestId("change-title")).toHaveText(["New column to decide", "Column left the source"]);
  await expect(system.getByTestId("change-detail")).toHaveText(["New in the source, int.", "Not in the file. Was varchar(30)."]);
  await expect(system.getByTestId("import-entry")).toHaveCount(2);
  await expect(system.getByTestId("import-entry").first()).toContainText("booking-dbo.sql (translated) · Alex Modeller");
  await expect(system.getByTestId("import-entry").first()).toContainText("1 new column, 1 renamed column, 1 missing from source, 2 to resolve");
  await expect(system.getByTestId("button-reimport")).toHaveCount(0);
  await expect(system.locator("[data-testid^=change-action-]")).toHaveCount(0);

  await page.goto(REIMPORT(`?system=${SOURCES.system("FLEET")}`));
  await expect(system.getByTestId("change-card")).toHaveCount(1);
  await expect(system.getByTestId("change-card")).toHaveAttribute("data-severity", "high");
  await expect(system.getByTestId("change-detail")).toHaveText("The approved mapping to Bike.serial_number went back to review: business key column changed type, varchar(16) → varchar(20).");
  await system.getByTestId("changes-resolved").locator("summary").click();
  await expect(system.getByTestId("resolved-change")).toContainText("Column left the source · Sheets.BIKE.PURCHASED");
  await expect(system.getByTestId("resolved-change")).toContainText("Retired: kept as historical · Alex Modeller · 2026-12-09");

  // the columns' states in CUSTOMER's and BIKE's lists
  await page.goto(STATES(`?card=source:${SOURCES.table("CUSTOMER")}`));
  const table = page.getByTestId("panel-source-table");
  await expect(table.getByTestId("column-missing")).toContainText("CREATED_BY");
  await expect(table.getByTestId("column-missing")).toContainText("missing");
  await page.goto(STATES(`?card=source:${SOURCES.table("BIKE")}`));
  await expect(table.getByTestId("column-retired")).toContainText("PURCHASED");

  // WEATHER's file with WIND_DIR not needed; DOCK_FEED's LAT with GPS data; RENTAL's note and comment
  await page.goto(SOURCES_CANVAS(`?card=source:${SOURCES.table("DAILY_WEATHER")}`));
  await expect(table).toContainText("Source file (csv) of");
  await expect(table.getByTestId("list-table-columns")).toContainText("not needed");
  // slice 51: Weather reads six of its columns, City Mobility Report.rainy_days three
  await expect(table.getByText("Weather", { exact: true })).toBeVisible();
  await expect(table.getByText("6 mappings", { exact: true })).toBeVisible();
  await expect(table.getByText("City Mobility Report", { exact: true })).toBeVisible();
  await page.goto(SOURCES_CANVAS(`?card=source:${SOURCES.table("RENTAL")}`));
  await expect(table.getByTestId("source-table-facts")).toHaveText("912,400 rows · From the source: One row per rental, written when the bike is taken.");
  await expect(table.getByTestId("input-source-note")).toHaveValue("Loaded every night at 02:00 from the booking app's replica; rentals still running have END_TS empty.");
  await expect(table.getByTestId("dv-reading-line")).toHaveText([
    "Hub on RENTAL_NO",
    "Link to CUSTOMER via CUST_ID (foreign key; not marked Link key)",
    "Link to STATION via START_STATION_ID (foreign key; not marked Link key)",
    "Link key END_STATION_ID with no relationship known: which table does it point to?",
    "Satellite with 6 descriptive columns",
  ]);

  expect(fileHash()).toBe(before);
});
