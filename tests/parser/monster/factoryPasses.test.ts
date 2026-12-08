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
});
