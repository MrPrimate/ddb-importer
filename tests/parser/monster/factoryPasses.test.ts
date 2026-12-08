// @vitest-environment jsdom
vi.mock("../../../src/parser/monster/features/DDBMonsterFeature", () => ({
  default: class DDBMonsterFeature {
    name: string;
    options: any;
    data: any = null;
    constructor(name: string, options: any) {
      this.name = name;
      this.options = options;
    }

    static legendaryCopyActivityIds(activities: Record<string, any>) {
      return Object.keys(activities);
    }

    async loadEnricher() {}

    // as the real parse does, a copy's legendary activities spend only the legendary cost
    async parse() {
      if (!this.options.actionCopy || !this.data) return;
      for (const activity of Object.values(this.data.system.activities) as any[]) {
        activity.consumption.targets = [{ type: "attribute", target: "resources.legact.value", value: "3", scaling: { mode: "", formula: "" } }];
      }
    }
  },
}));

import DDBMonsterFeatureFactory from "../../../src/parser/monster/features/DDBMonsterFeatureFactory";

// foundryMocks stubs jQuery's parseHTML with one that returns nothing; the factory splits HTML with it
beforeAll(() => {
  ((globalThis as any).$ as any).parseHTML = (text: string) => {
    const template = document.createElement("template");
    template.innerHTML = text;
    return Array.from(template.content.childNodes);
  };
});

function factory() {
  return new DDBMonsterFeatureFactory({ ddbMonster: { name: "Lurker" } as any });
}

describe("DDBMonsterFeatureFactory special traits", () => {
  it("keeps bold spell-level lines inside the Spellcasting trait rather than making features of them", async () => {
    const built = factory();
    await built.generateActions([
      "<p><strong>Spellcasting.</strong> The lurker is a 3rd-level spellcaster. It has the following spells prepared:</p>",
      "<p><strong>Cantrips (at will):</strong> light, mending</p>",
      "<p><strong>1st level (4 slots):</strong> shield, sleep</p>",
      "<p><strong>2nd level (2 slots):</strong> darkness</p>",
      "<p><strong>Evasive.</strong> The lurker dodges.</p>",
    ].join(""), "special");
    const names = built.features.special.map((feature: any) => feature.name);
    expect(names).toEqual(["Spellcasting", "Evasive"]);
    const spellcasting = built.features.special[0] as any;
    expect(spellcasting.options.html).toContain("1st level (4 slots):");
    expect(spellcasting.options.html).toContain("darkness");
  });
});

function action(name: string, { uses = null, consumption = [] }: { uses?: string | null; consumption?: any[] } = {}): any {
  const identifier = name.toLowerCase().replace(/\W+/g, "-");
  return {
    name,
    data: {
      name,
      type: "feat",
      system: {
        identifier,
        description: { value: `<div class="ddb">\n<p>${name} text.</p>\n</div>` },
        uses: uses ? { max: uses, spent: 0, recovery: [{ period: "recharge", type: "recoverAll", formula: "5" }] } : { max: "", spent: 0, recovery: [] },
        activities: { abc: { type: "save", activation: { type: "action" }, consumption: { targets: consumption, spellSlot: false } } },
      },
    },
  };
}

async function legendary(actions: any[], html: string) {
  const built = factory();
  built.features.action.push(...actions);
  await built.generateActions(`<p>The lurker can take 3 legendary actions.</p>${html}`, "legendary");
  built.finishLegendaryCopies();
  return built;
}

function built(factoryResult: any): any[] {
  return factoryResult.features.legendary.filter((feature: any) => feature.options.actionCopy);
}

describe("DDBMonsterFeatureFactory legendary copies", () => {
  it.each([
    ["Gloom Touch (Costs 2 Actions)", "Gloom Touch"],
    ["Gloom Touch (Costs 2 Uses)", "Gloom Touch"],
    ["Gloom Touch (2 Actions)", "Gloom Touch"],
    ["Bite (Costs 2 Actions)", "Bite (Moth Form Only)"],
  ])("matches the heading %s to the action %s, keeping the cost in the name it parses", async (heading, actionName) => {
    const built = await legendary([action(actionName)], `<p><strong>${heading}.</strong> The lurker makes one attack.</p>`);
    const copy = built.features.legendary.find((feature: any) => feature.options.actionCopy) as any;
    expect(copy).toBeDefined();
    expect(copy.data.name).toBe(heading.replace(/ \(.*\)$/, ""));
    expect(copy.options.fullName).toBeUndefined();
    expect(copy.name).toBe(heading);
    expect(copy.data.system.activities.abc.activation.type).toBe("legendary");
  });

  it("heads the copy's description with the legendary option and leaves the action alone", async () => {
    const built = await legendary([action("Gloom Touch")], "<p><strong>Gloom Touch (Costs 2 Actions).</strong> The lurker makes one Gloom Touch attack with advantage.</p>");
    const copy = built.features.legendary.find((feature: any) => feature.options.actionCopy) as any;
    expect(copy.data.system.description.value).toBe(`<div class="ddb">\n<p><strong>Gloom Touch (Costs 2 Actions).</strong> The lurker makes one Gloom Touch attack with advantage.</p>\n<p>Gloom Touch text.</p>\n</div>`);
    expect(built.features.action[0].data.system.description.value).not.toContain("advantage");
    expect(copy.data.system.identifier).toBe("gloom-touch");
  });

  it("reads an option sharing its paragraph with others or set in a list item", async () => {
    const shared = await legendary([action("Gloom Touch"), action("Claw")], "<p><strong>Move.</strong> The lurker moves.<br /><strong>Claw.</strong> The lurker makes one Claw attack.<br /><strong>Gloom Touch (Costs 2 Actions).</strong> The lurker makes one Gloom Touch attack with advantage.</p>");
    const copies = Object.fromEntries(built(shared).map((feature: any) => [feature.data.name, feature.data.system.description.value]));
    expect(copies["Claw"]).toContain("<p><strong>Claw.</strong> The lurker makes one Claw attack.</p>");
    expect(copies["Gloom Touch"]).toContain("<p><strong>Gloom Touch (Costs 2 Actions).</strong> The lurker makes one Gloom Touch attack with advantage.</p>");
    const listed = await legendary([action("Gloom Touch")], "<ul><li><strong>Gloom Touch.</strong> The lurker makes one Gloom Touch attack.</li></ul>");
    expect(built(listed)[0].data.system.description.value).toContain("<p><strong>Gloom Touch.</strong> The lurker makes one Gloom Touch attack.</p>");
  });

  it("puts the option inside a hidden description's secret section", () => {
    const copy = action("Gloom Touch").data;
    copy.system.description.value = `<div class="ddb">\n<section class="secret">\n<p>Gloom Touch text.</p></section>\nThe [[lookup @name]] uses Gloom Touch.</div>`;
    DDBMonsterFeatureFactory.finishLegendaryCopy(copy, action("Gloom Touch").data, "<p><strong>Gloom Touch.</strong> The lurker attacks.</p>");
    expect(copy.system.description.value).toBe(`<div class="ddb">\n<section class="secret">\n<p><strong>Gloom Touch.</strong> The lurker attacks.</p>\n<p>Gloom Touch text.</p></section>\nThe [[lookup @name]] uses Gloom Touch.</div>`);
  });

  const own = { type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } };
  const legact = { type: "attribute", target: "resources.legact.value", value: "3", scaling: { mode: "", formula: "" } };

  it("spends the action's own recharge from the copy rather than a duplicated pool", async () => {
    const result = await legendary([action("Gloom Flood", { uses: "1", consumption: [own] })], "<p><strong>Gloom Flood (Costs 3 Actions).</strong> The lurker uses Gloom Flood, if available.</p>");
    const copy = built(result)[0];
    expect(copy.data.system.activities.abc.consumption.targets).toEqual([legact, { ...own, target: "feat:gloom-flood" }]);
    expect(copy.data.system.identifier).toBe("gloom-flood-legendary");
    expect(copy.data.system.uses).toEqual({ max: "", spent: 0, recovery: [] });
    const original = result.features.action[0].data;
    expect(original.system.uses.max).toBe("1");
    expect(original.system.activities.abc.consumption?.targets).toEqual([own]);
  });

  it("spends nothing of the action's when the option recharges it first", async () => {
    const result = await legendary([action("Gloom Flood", { uses: "1", consumption: [own] })], "<p><strong>Gloom Flood (Costs 3 Actions).</strong> The lurker recharges its Gloom Flood and uses it.</p>");
    const copy = built(result)[0];
    expect(copy.data.system.activities.abc.consumption.targets).toEqual([legact]);
    expect(copy.data.system.identifier).toBe("gloom-flood");
    expect(copy.data.system.uses).toEqual({ max: "", spent: 0, recovery: [] });
  });

  it("leaves the copy alone when an item parsed later shares the action's identifier", async () => {
    const result = factory();
    result.features.action.push(action("Gloom Flood", { uses: "1", consumption: [own] }));
    await result.generateActions("<p>The lurker can take 3 legendary actions.</p><p><strong>Gloom Flood (Costs 3 Actions).</strong> The lurker uses Gloom Flood, if available.</p>", "legendary");
    // bonus actions are parsed after legendary ones
    result.features.bonus.push(action("Gloom Flood", { uses: "2", consumption: [own] }));
    result.finishLegendaryCopies();
    const copy = built(result)[0];
    expect(copy.data.system.activities.abc.consumption.targets).toEqual([legact]);
    expect(copy.data.system.identifier).toBe("gloom-flood");
  });

  it("shares the action's uses with every copy of it", async () => {
    const result = await legendary([action("Gloom Flood", { uses: "1", consumption: [own] })], "<p><strong>Gloom Flood (Costs 2 Actions).</strong> The lurker uses Gloom Flood, if available.</p><p><strong>Gloom Flood (Costs 3 Actions).</strong> The lurker uses Gloom Flood twice, if available.</p>");
    const copies = built(result);
    expect(copies).toHaveLength(2);
    for (const copy of copies) {
      expect(copy.data.system.activities.abc.consumption.targets).toEqual([legact, { ...own, target: "feat:gloom-flood" }]);
    }
  });

  it("shares the recharge unless the option recharges this action", async () => {
    const other = await legendary([action("Gloom Flood", { uses: "1", consumption: [own] })], "<p><strong>Gloom Flood (Costs 3 Actions).</strong> The lurker recharges its ward, then uses Gloom Flood, if available.</p>");
    expect(built(other)[0].data.system.activities.abc.consumption.targets).toEqual([legact, { ...own, target: "feat:gloom-flood" }]);
    const bare = await legendary([action("Gloom Flood", { uses: "1", consumption: [own] })], "<p><strong>Gloom Flood (Costs 3 Actions).</strong> The lurker recharges Gloom Flood and uses it.</p>");
    expect(built(bare)[0].data.system.activities.abc.consumption.targets).toEqual([legact]);
  });

  it("keeps bold prose and repeated heading text inside an option", async () => {
    const result = await legendary([action("Gloom Touch"), action("Claw")], "<p><strong>Gloom Touch.</strong> It then uses Claw.<br /><em><strong>Claw.</strong></em> It strikes <strong>with advantage</strong> this turn.</p>");
    const copies = Object.fromEntries(built(result).map((feature: any) => [feature.data.name, feature.data.system.description.value]));
    expect(copies["Gloom Touch"]).toContain("<p><strong>Gloom Touch.</strong> It then uses Claw.</p>");
    expect(copies["Claw"]).toContain("<p><strong>Claw.</strong> It strikes with advantage this turn.</p>");
  });

  it("moves a period printed after the heading onto it", async () => {
    const result = await legendary([action("Claw")], "<p><strong>Claw</strong>. The lurker makes one Claw attack.</p>");
    expect(built(result)[0].data.system.description.value).toContain("<p><strong>Claw.</strong> The lurker makes one Claw attack.</p>");
  });

  it("strips the action's own uses from every copy activity when the option recharges it", () => {
    const copy = action("Gloom Flood", { uses: "1", consumption: [own] }).data;
    copy.system.activities.rider = { type: "save", activation: { type: "special" }, consumption: { targets: [own], spellSlot: false } };
    DDBMonsterFeatureFactory.finishLegendaryCopy(copy, action("Gloom Flood", { uses: "1", consumption: [own] }).data, "<p><strong>Gloom Flood.</strong> The lurker recharges its Gloom Flood and uses it.</p>");
    expect(copy.system.activities.rider.consumption.targets).toEqual([]);
    expect(copy.system.activities.abc.consumption.targets).toEqual([]);
  });

  it("inserts option text literally", () => {
    const copy = action("Gloom Touch").data;
    copy.system.description.value = `<div class="ddb">\n<section class="secret">\n<p>Hidden.</p></section>\nShown.</div>`;
    DDBMonsterFeatureFactory.finishLegendaryCopy(copy, action("Gloom Touch").data, "<p><strong>Gloom Touch.</strong> Costs $' and $& gold.</p>");
    expect(copy.system.description.value).toBe(`<div class="ddb">\n<section class="secret">\n<p><strong>Gloom Touch.</strong> Costs $' and $& gold.</p>\n<p>Hidden.</p></section>\nShown.</div>`);
  });
});

describe("DDBMonsterFeatureFactory lead options", () => {
  const own: I5eConsumptionTarget = { type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } };

  function feature(name: string, html: string, { uses = null, type = "save", consumption = [], template = "" }: { uses?: string | null; type?: string; consumption?: I5eConsumptionTarget[]; template?: string } = {}): ReturnType<typeof action> {
    const built = action(name, { uses, consumption });
    built.html = html;
    const activity = built.data.system.activities.abc;
    activity.type = type;
    activity.target = { template: { type: template, size: template ? "30" : "", units: "ft" }, affects: { type: "" } };
    activity.range = { units: template ? "self" : "" };
    return built;
  }

  function lead(features: any[]) {
    const result = factory();
    result.features.action.push(...features);
    result.finishLeadOptions();
    return features;
  }

  it("spends the lead's uses from each named option and none from the lead, stopping at the next action", () => {
    const [breath, fire, sleep, shape] = lead([
      feature("Breath Weapons", "<p><strong>Breath Weapons (Recharge 5-6).</strong> The drake uses one of the following breath weapons.</p>", { uses: "1", type: "utility", consumption: [own] }),
      feature("Fire Breath", "<p><strong>Fire Breath.</strong> The drake exhales fire in a 30-foot line.</p>"),
      feature("Sleep Breath", "<p><strong>Sleep Breath.</strong> The drake exhales sleep gas in a 30-foot cone.</p>"),
      feature("Change Shape", "<p><strong>Change Shape.</strong> The drake polymorphs.</p>", { type: "utility" }),
    ]);
    expect(breath.data.system.activities.abc.consumption.targets).toEqual([]);
    for (const option of [fire, sleep]) {
      expect(option.data.system.activities.abc.consumption.targets).toEqual([{ ...own, target: "feat:breath-weapons" }]);
    }
    expect(shape.data.system.activities.abc.consumption.targets).toEqual([]);
  });

  it("spends the lead's use and takes its area on the option's first roll only, not on a repeat save", () => {
    const sleep = feature("Sleep Breath", "<p><strong>Sleep Breath.</strong> The drake exhales sleep gas. It repeats the saving throw at the end of each of its turns.</p>");
    sleep.data.system.activities.rep = {
      type: "save",
      activation: { type: "special" },
      consumption: { targets: [], spellSlot: false },
      target: { template: { type: "", size: "", units: "ft" }, affects: { type: "creature" } },
      range: { units: "" },
    };
    lead([
      feature("Breath Weapons", "<p><strong>Breath Weapons (Recharge 5-6).</strong> The drake uses one of the following breath weapons.</p>", { uses: "1", type: "utility", consumption: [own], template: "cone" }),
      feature("Fire Breath", "<p><strong>Fire Breath.</strong> The drake exhales fire.</p>"),
      sleep,
    ]);
    expect(sleep.data.system.activities.abc.consumption.targets).toEqual([{ ...own, target: "feat:breath-weapons" }]);
    expect(sleep.data.system.activities.abc.target.template.type).toBe("cone");
    expect(sleep.data.system.activities.rep.consumption.targets).toEqual([]);
    expect(sleep.data.system.activities.rep.target.template.type).toBe("");
  });

  it("leaves the save a hit calls for to the hit, whatever its activation", () => {
    const bite = feature("Venom Bite", "<p><strong>Venom Bite.</strong> Melee Weapon Attack. Hit: the target must make a DC 12 Constitution saving throw.</p>", { type: "attack" });
    bite.data.system.activities.sav = {
      type: "save",
      activation: { type: "action" },
      consumption: { targets: [], spellSlot: false },
      target: { template: { type: "", size: "", units: "ft" }, affects: { type: "creature" } },
      range: { units: "" },
    };
    lead([
      feature("Venoms", "<p><strong>Venoms (Recharge 5-6).</strong> The test snake uses one of the following venoms.</p>", { uses: "1", type: "utility", consumption: [own] }),
      feature("Spit Venom", "<p><strong>Spit Venom.</strong> The snake spits venom.</p>"),
      bite,
    ]);
    expect(bite.data.system.activities.abc.consumption.targets).toEqual([{ ...own, target: "feat:venoms" }]);
    expect(bite.data.system.activities.sav.consumption.targets).toEqual([]);
  });

  it("spends the lead's use from each of an attack's modes, never its save", () => {
    const bite = feature("Venom Bite", "<p><strong>Venom Bite.</strong> Melee Weapon Attack. Hit: 7 (2d6) Poison damage, or 14 (4d6) Poison damage while enlarged, and the target must make a DC 12 Constitution saving throw.</p>", { type: "attack" });
    const extra = (type: string) => ({
      type,
      activation: { type: "action" },
      consumption: { targets: [], spellSlot: false },
      target: { template: { type: "", size: "", units: "ft" }, affects: { type: "creature" } },
      range: { units: "" },
    });
    bite.data.system.activities.big = extra("attack");
    bite.data.system.activities.sav = extra("save");
    lead([
      feature("Venoms", "<p><strong>Venoms (Recharge 5-6).</strong> The test snake uses one of the following venoms.</p>", { uses: "1", type: "utility", consumption: [own] }),
      feature("Spit Venom", "<p><strong>Spit Venom.</strong> The snake spits venom.</p>"),
      bite,
    ]);
    for (const id of ["abc", "big"]) {
      expect(bite.data.system.activities[id].consumption.targets).toEqual([{ ...own, target: "feat:venoms" }]);
    }
    expect(bite.data.system.activities.sav.consumption.targets).toEqual([]);
  });

  it("spends a special attack option's use on the attack, not the save its hit calls for", () => {
    const bite = feature("Venom Bite", "<p><strong>Venom Bite.</strong> Melee Weapon Attack. Hit: the target must make a DC 12 Constitution saving throw.</p>", { type: "attack" });
    bite.data.system.activities.abc.activation = { type: "special" };
    bite.data.system.activities.sav = {
      type: "save",
      activation: { type: "action" },
      consumption: { targets: [], spellSlot: false },
      target: { template: { type: "", size: "", units: "ft" }, affects: { type: "creature" } },
      range: { units: "" },
    };
    lead([
      feature("Venoms", "<p><strong>Venoms (Recharge 5-6).</strong> The test snake uses one of the following venoms.</p>", { uses: "1", type: "utility", consumption: [own] }),
      feature("Spit Venom", "<p><strong>Spit Venom.</strong> The snake spits venom.</p>"),
      bite,
    ]);
    expect(bite.data.system.activities.abc.consumption.targets).toEqual([{ ...own, target: "feat:venoms" }]);
    expect(bite.data.system.activities.sav.consumption.targets).toEqual([]);
  });

  it("spends a trait option's use on its own special roll, not a turn-end repeat", () => {
    const sleep = feature("Sleep Breath", "<p><strong>Sleep Breath.</strong> The drake exhales sleep gas. It repeats the saving throw at the end of each of its turns.</p>");
    sleep.data.system.activities.abc.activation = { type: "special" };
    sleep.data.system.activities.rep = {
      type: "save",
      activation: { type: "turnEnd" },
      consumption: { targets: [], spellSlot: false },
      target: { template: { type: "", size: "", units: "ft" }, affects: { type: "creature" } },
      range: { units: "" },
    };
    lead([
      feature("Breath Weapons", "<p><strong>Breath Weapons (Recharge 5-6).</strong> The drake uses one of the following breath weapons.</p>", { uses: "1", type: "utility", consumption: [own] }),
      feature("Fire Breath", "<p><strong>Fire Breath.</strong> The drake exhales fire.</p>"),
      sleep,
    ]);
    expect(sleep.data.system.activities.abc.consumption.targets).toEqual([{ ...own, target: "feat:breath-weapons" }]);
    expect(sleep.data.system.activities.rep.consumption.targets).toEqual([]);
  });

  it("gives options with no area the lead's, and reads 'as detailed below'", () => {
    const [, first, second] = lead([
      feature("Roar", "<p><strong>Roar (3/Day).</strong> The test sphinx roars, and the effect is different, as detailed below. Each creature within 30 feet must make a saving throw.</p>", { uses: "3", type: "utility", consumption: [own], template: "radius" }),
      feature("First Roar", "<p><strong>First Roar.</strong> Each creature that fails a DC 12 Wisdom saving throw is frightened.</p>"),
      feature("Second Roar", "<p><strong>Second Roar.</strong> Each creature that fails a DC 12 Wisdom saving throw is deafened.</p>"),
    ]);
    for (const option of [first, second]) {
      expect(option.data.system.activities.abc.target.template).toMatchObject({ type: "radius", size: "30" });
      expect(option.data.system.activities.abc.target.affects.type).toBe("creature");
      expect(option.data.system.activities.abc.range.units).toBe("self");
    }
  });

  it("takes any heading after a lead ending on a colon until an action in its own right", () => {
    const [, a, b, spellcasting] = lead([
      feature("Songs of Old", "<p><strong>Songs of Old (Recharge 5-6).</strong> The test bard sings one of the following songs:</p>", { uses: "1", type: "utility", consumption: [own] }),
      feature("Harvest Hymn", "<p><strong>Harvest Hymn.</strong> Allies regain hit points.</p>", { type: "heal" }),
      feature("Wicker Chant", "<p><strong>Wicker Chant.</strong> Each creature must make a DC 12 Dexterity saving throw.</p>"),
      feature("Spellcasting", "<p><strong>Spellcasting.</strong> The test bard casts one of the following spells:</p>", { type: "utility" }),
    ]);
    expect([a, b].map((option) => option.data.system.activities.abc.consumption.targets[0]?.target)).toEqual(["feat:songs-of-old", "feat:songs-of-old"]);
    expect(spellcasting.data.system.activities.abc.consumption.targets).toEqual([]);
  });

  it("leaves a choice listed in place, and a lone follower, alone", () => {
    const [healing, teleport] = lead([
      feature("Corrupted Mending", "<p><strong>Corrupted Mending (Recharge 6).</strong> The test fiend can remove one of the following conditions from it: blinded or deafened. The target then gains 1 level of exhaustion.</p>", { uses: "1", type: "utility", consumption: [own] }),
      feature("Teleport", "<p><strong>Teleport.</strong> The test fiend teleports.</p>", { type: "utility" }),
    ]);
    expect(healing.data.system.activities.abc.consumption.targets).toEqual([own]);
    expect(teleport.data.system.activities.abc.consumption.targets).toEqual([]);
    const [roar] = lead([
      feature("Roar", "<p><strong>Roar (1/Day).</strong> The test lion uses one of the following roars.</p>", { uses: "1", type: "utility", consumption: [own] }),
      feature("Fear Roar", "<p><strong>Fear Roar.</strong> Each creature must make a DC 12 Wisdom saving throw.</p>"),
    ]);
    expect(roar.data.system.activities.abc.consumption.targets).toEqual([own]);
  });

  it("spends what each option of a point pool names, scaling one paid per spell level", () => {
    const pool = feature("Glimmer Points", "<p><strong>Glimmer Points.</strong> The test mage has 5 glimmer points. It can spend its glimmer points on the following options:</p>", { uses: "5", type: "utility" });
    const hasten = feature("Hasten Casting", "<p><strong>Hasten Casting.</strong> When the test mage casts a spell, it can spend 2 glimmer points to cast it as a bonus action.</p>", { type: "utility" });
    const echo = feature("Echo Casting", "<p><strong>Echo Casting.</strong> When the test mage casts a spell at one creature, it can spend a number of glimmer points equal to the spell's level to target a second creature.</p>", { type: "utility" });
    for (const option of [hasten, echo]) option.data.system.description.value = option.html;
    lead([pool, hasten, echo]);
    expect(hasten.data.system.activities.abc.consumption.targets).toEqual([{ ...own, target: "feat:glimmer-points", value: "2" }]);
    expect(echo.data.system.activities.abc.consumption.targets).toEqual([{ ...own, target: "feat:glimmer-points", scaling: { mode: "amount", formula: "1" } }]);
    expect(echo.data.system.activities.abc.consumption.scaling).toEqual({ allowed: true, max: "9" });
  });

  it("charges a pool only from options the monster spends it on, and only what it spends", () => {
    const option = (name: string, text: string) => {
      const built = feature(name, `<p><strong>${name}.</strong> ${text}</p>`, { type: "utility" });
      built.data.system.description.value = built.html;
      return built;
    };
    // a heading that does not spend the pool ends the run, so each is checked straight after spenders
    const run = (last: ReturnType<typeof option>) => {
      const pool = feature("Glimmer Points", "<p><strong>Glimmer Points.</strong> The test mage has 5 glimmer points. It can spend these points in the following ways:</p>", { uses: "5", type: "utility" });
      const ward = option("Shared Ward", "When the test mage casts a spell, it can spend 1 glimmer point so that the target can spend 2 glimmer points of its own.");
      const flare = option("Flare Casting", "When the test mage casts a spell, the test mage can spend 3 glimmer points to brighten it.");
      lead([pool, ward, flare, last]);
      return { ward, flare, last };
    };
    const { ward, flare, last: boost } = run(option("Bright Casting", "When the test mage casts a spell, the target can spend 2 glimmer points to resist it."));
    expect(ward.data.system.activities.abc.consumption.targets).toEqual([{ ...own, target: "feat:glimmer-points" }]);
    expect(flare.data.system.activities.abc.consumption.targets).toEqual([{ ...own, target: "feat:glimmer-points", value: "3" }]);
    expect(boost.data.system.activities.abc.consumption.targets).toEqual([]);
    const { last: phase } = run(option("Phase Shift", "The test mage teleports 30 feet."));
    expect(phase.data.system.activities.abc.consumption.targets).toEqual([]);
  });

  it("makes each option the action the pool is spent as, keeping its trigger", () => {
    const pool = feature("Glimmer Points", "<p><strong>Glimmer Points.</strong> The test mage has 3 glimmer points. It can spend 1 or more glimmer points as a bonus action to gain one of the following benefits:</p>", { uses: "3", type: "utility" });
    const flare = feature("Flare Casting", "<p><strong>Flare Casting.</strong> When the test mage casts a spell, it can spend 3 glimmer points to brighten it.</p>", { type: "utility" });
    const dim = feature("Dim Casting", "<p><strong>Dim Casting.</strong> When the test mage casts a spell, it can spend 1 glimmer point to dim it.</p>", { type: "utility" });
    for (const option of [pool, flare, dim]) option.data.system.description.value = option.html;
    for (const option of [flare, dim]) option.data.system.activities.abc.activation = { type: "special", condition: "When the test mage casts a spell" };
    lead([pool, flare, dim]);
    for (const option of [flare, dim]) {
      expect(option.data.system.activities.abc.activation).toEqual({ type: "bonus", condition: "When the test mage casts a spell" });
    }
  });

  it.each([
    ["it", "When it casts a spell, it can spend 2 glimmer points to hasten it.", { amount: "2", byLevel: false }],
    ["the monster", "When the test mage casts a spell, the test mage can spend 3 glimmer points.", { amount: "3", byLevel: false }],
    ["a name", "When Brannoc casts a spell, Brannoc can spend 4 Glimmer Points to hasten it.", { amount: "4", byLevel: false }],
    ["a pronoun", "When she casts a spell, she can spend a number of glimmer points equal to the spell's level.", { amount: "1", byLevel: true }],
  ])("reads %s spending the pool", (_label, text, cost) => {
    expect(DDBMonsterFeatureFactory.poolCost("glimmer point", text)).toEqual(cost);
  });

  it.each([
    "When the test mage casts a spell, the target can spend 2 glimmer points to resist it.",
    "When the test mage casts a spell, the affected target can spend 2 glimmer points to resist it.",
    "When an ally is attacked, it can spend 2 glimmer points to shield itself.",
    "Each creature can spend 1 glimmer point to resist it.",
    "Any ally can spend 1 glimmer point to resist it.",
    "Creatures can spend 1 glimmer point to resist it.",
    "Targets can spend 2 glimmer points to resist it.",
    "Allies can spend 1 glimmer point to resist it.",
    "Each creature within 30 feet of the test mage can spend 1 glimmer point to resist it.",
    "Each ally the test mage can see can spend 1 glimmer point to resist it.",
  ])("reads no spend by another creature: %s", (text) => {
    expect(DDBMonsterFeatureFactory.poolCost("glimmer point", text)).toBeNull();
  });

  it("scales only the monster's own spend", () => {
    expect(DDBMonsterFeatureFactory.poolCost("glimmer point", "The test mage can spend 2 glimmer points. A target can spend a number of glimmer points equal to the spell's level."))
      .toEqual({ amount: "2", byLevel: false });
  });

  it("takes the options' activation from the sentence that spends the pool", () => {
    const pool = feature("Glimmer Points", "<p><strong>Glimmer Points.</strong> The test mage has 3 glimmer points. As an action, the test mage can recover 2 glimmer points. It can spend 2 glimmer points as a reaction to gain one of the following benefits:</p>", { uses: "3", type: "utility" });
    const flare = feature("Flare Casting", "<p><strong>Flare Casting.</strong> When the test mage is hit, it can spend 2 glimmer points to flare.</p>", { type: "utility" });
    const dim = feature("Dim Casting", "<p><strong>Dim Casting.</strong> When the test mage is hit, it can spend 2 glimmer points to dim.</p>", { type: "utility" });
    for (const option of [pool, flare, dim]) option.data.system.description.value = option.html;
    for (const option of [flare, dim]) option.data.system.activities.abc.activation = { type: "special", condition: "When the test mage is hit" };
    lead([pool, flare, dim]);
    expect(flare.data.system.activities.abc.activation.type).toBe("reaction");
  });

  it("reads a pool spent to gain one of the following benefits", () => {
    expect(DDBMonsterFeatureFactory.optionLead("Glimmer Points", "The test mage has 3 glimmer points. It can spend 1 or more glimmer points as a bonus action to gain one of the following benefits:")?.pool)
      .toBe("glimmer point");
  });

  it("leaves the lead's own spend when its options have nothing to use", () => {
    const pool = feature("Glimmer Points", "<p><strong>Glimmer Points.</strong> The test mage has 5 glimmer points. It can spend its glimmer points on the following options:</p>", { uses: "5", type: "utility", consumption: [own] });
    const flare = feature("Flare Casting", "<p><strong>Flare Casting.</strong> When the test mage casts a spell, it can spend 3 glimmer points to brighten it.</p>");
    const dim = feature("Dim Casting", "<p><strong>Dim Casting.</strong> When the test mage casts a spell, it can spend 1 glimmer point to dim it.</p>");
    for (const option of [flare, dim]) {
      option.data.system.description.value = option.html;
      option.data.system.activities = {};
    }
    lead([pool, flare, dim]);
    expect(pool.data.system.activities.abc.consumption.targets).toEqual([own]);
  });

  it("keeps an option's own daily use alongside the pool's", () => {
    const pool = feature("Glimmer Points", "<p><strong>Glimmer Points.</strong> The test mage has 5 glimmer points. It can spend its glimmer points on the following options:</p>", { uses: "5", type: "utility" });
    const flare = feature("Flare Casting", "<p><strong>Flare Casting (1/Day).</strong> When the test mage casts a spell, it can spend 3 glimmer points to brighten it.</p>", { uses: "1", type: "utility", consumption: [own] });
    const dim = feature("Dim Casting", "<p><strong>Dim Casting.</strong> When the test mage casts a spell, it can spend 1 glimmer point to dim it.</p>", { type: "utility", consumption: [own] });
    for (const option of [flare, dim]) option.data.system.description.value = option.html;
    lead([pool, flare, dim]);
    expect(flare.data.system.activities.abc.consumption.targets).toEqual([own, { ...own, target: "feat:glimmer-points", value: "3" }]);
    expect(dim.data.system.activities.abc.consumption.targets).toEqual([{ ...own, target: "feat:glimmer-points" }]);
  });
});
