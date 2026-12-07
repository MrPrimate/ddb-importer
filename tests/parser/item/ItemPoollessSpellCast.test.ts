// @vitest-environment jsdom
/**
 * A spell DDB ships on an item, costed in item uses, where the item has no uses pool (Night Caller's
 * Animate Dead when DDB sends no munch pool, the homebrew Foot of the Crow's Speak with Dead). dnd5e
 * refuses a spend from an empty pool, so the cast gets one use of its own. Built on real DDB payloads
 * from the private audit fixture submodule (tests/audit/fixtures/items); skips when it is not populated.
 */
vi.mock("../../../src/parser/companions/DDBCompanionFactory", () => ({
  default: class {
    companions: any[] = [];

    async parse() {
      // no-op
    }

    async updateOrCreateCompanions() {
      // no-op
    }

    async prepareStatBlockEmbeds() {
      // no-op
    }

    rewriteStatBlocks(html: string) {
      return html;
    }

    async addCompanionsToDocuments() {
      // no-op
    }

    async addCRSummoning() {
      // no-op
    }
  },
}));
vi.mock("../../../src/parser/companions/DDBSummonsManager", () => ({
  default: class {
    static async addGeneratedSummons() {
      // no-op
    }

    async init() {
      // no-op
    }
  },
}));

import fs from "node:fs";
import path from "node:path";

const FIXTURE_DIR = path.resolve(__dirname, "../../audit/fixtures/items");
// Non-literal specifier on purpose: the harness lives in the private submodule, and a literal
// path makes `tsc` resolve it, which fails on CI checkouts where tests/audit is empty.
const HARNESS_MODULE = "../../audit/_classAuditHarness";

const NIGHT_CALLER = "Night Caller";
const FOOT_OF_THE_CROW = "Foot of the Crow";
// a free copy of Night Caller's spell (DDB costs it 0) must not get a use counter
const FREE_COPY = "Night Caller (free copy)";
const FREE_COPY_ID = 99_000_001;
// and a copy costed 2 gets a counter that covers one cast
const COSTLY_COPY = "Night Caller (costly copy)";
const COSTLY_COPY_ID = 99_000_002;

function fixturesPresent(): boolean {
  try {
    return fs.readdirSync(FIXTURE_DIR).some((f) => f.endsWith(".json"));
  } catch {
    return false;
  }
}

/** The fixture items with these names, with the spells and munch data DDB sends for them. */
function findSource(names: string[]): { items: any[]; spells: any[]; extra: any[] } {
  const source = { items: [] as any[], spells: [] as any[], extra: [] as any[] };
  for (const file of fs.readdirSync(FIXTURE_DIR).filter((f) => f.startsWith("RAW-") && f.endsWith(".json")).sort()) {
    const data = JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, file), "utf-8")).data ?? {};
    const items = (data.items ?? []).filter((item: any) => names.includes(item.name)
      && !source.items.some((found) => found.name === item.name));
    if (items.length === 0) continue;
    const ids = new Set(items.map((item: any) => item.id));
    source.items.push(...items);
    source.spells.push(...(data.spells ?? []).filter((spell: any) => ids.has(spell.componentId)));
    source.extra.push(...(data.extra ?? []).filter((entry: any) => ids.has(entry.id)));
  }
  return source;
}

describe.skipIf(!fixturesPresent())("item spells costed in item uses on an item without uses", () => {
  const docs = new Map<string, any>();

  beforeAll(async () => {
    const harness = await import(HARNESS_MODULE);
    harness.installDDBImporterGlobalStub();
    harness.installCompendiumStub({ spellNames: ["Animate Dead", "Speak with Dead"], spellIndex: true });
    harness.installLeakFreeDomParser();
    await harness.setupClassAuditEnvironment();

    const source = findSource([NIGHT_CALLER, FOOT_OF_THE_CROW]);
    const nightCaller = source.items.find((item) => item.name === NIGHT_CALLER);
    const nightSpell = source.spells.find((spell) => spell.componentId === nightCaller.id);
    const copies: [string, number, number | null][] = [[FREE_COPY, FREE_COPY_ID, 0], [COSTLY_COPY, COSTLY_COPY_ID, null]];
    for (const [name, id, maxCost] of copies) {
      source.items.push({ ...nightCaller, id, name, definitionKey: `${nightCaller.entityTypeId}:${id}` });
      source.spells.push({
        ...nightSpell,
        componentId: id,
        limitedUse: { ...nightSpell.limitedUse, minNumberConsumed: maxCost === 0 ? 0 : 2, maxNumberConsumed: maxCost },
      });
    }
    // the capture's munch data gives neither item a pool, which is the case this covers
    source.extra = [];
    await harness.auditItemSource("poolless", source, {
      onDocument: (doc: any) => docs.set(doc.name, doc),
    });
  }, 120_000);

  const cast = (name: string): any => {
    const doc = docs.get(name);
    expect(doc, name).toBeDefined();
    return Object.values(doc.system.activities).find((activity: any) => activity.type === "cast");
  };

  it.each([NIGHT_CALLER, FOOT_OF_THE_CROW])("gives %s's cast one use of its own, recovered by hand", (name) => {
    expect(docs.get(name).system.uses.max ?? "").toBe("");
    const activity = cast(name);
    expect(activity.uses).toMatchObject({ max: "1", recovery: [] });
    expect(activity.consumption.targets.map((target: any) => [target.type, target.value])).toEqual([["activityUses", "1"]]);
    expect(docs.get(name).flags.ddbimporter.retainActivityUseSpent).toBe(true);
  });

  it("sizes the counter to a cast DDB costs at 2", () => {
    const activity = cast(COSTLY_COPY);
    expect(activity.uses).toMatchObject({ max: "2", recovery: [] });
    expect(activity.consumption.targets.map((target: any) => [target.type, target.value])).toEqual([["activityUses", "2"]]);
  });

  it("leaves a cast DDB costs at 0 without a use counter", () => {
    const activity = cast(FREE_COPY);
    expect(activity.uses.max ?? "").toBe("");
    expect(activity.consumption.targets.every((target: any) => target.type !== "activityUses")).toBe(true);
  });
});
