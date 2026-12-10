/**
 * Item reprints whose names carry a book suffix only reach the base item's enricher through an
 * explicit name hint. Synthetic definitions and paraphrased text: no licensed item text.
 */
import * as ItemEnrichers from "../../../src/parser/enrichers/item/_module";
import DDBItemEnricher from "../../../src/parser/enrichers/DDBItemEnricher";

function resolve(name: string): string | null {
  const enricher = new DDBItemEnricher({ activityGenerator: null as any }) as any;
  enricher.name = name;
  enricher.is2014 = false;
  enricher.isCustomAction = false;
  enricher.ddbParser = { ddbDefinition: { isHomebrew: false } };
  enricher._getNameHint();
  return enricher._loadEnricherData()?.constructor?.name ?? null;
}

describe("book-suffixed item reprints reach the base enricher", () => {
  it.each([
    ["Tarnished Idol of Good Fortunes", "TarnishedIdolOfGoodFortunes"],
    ["Tarnished Idol of Good Fortunes (DMLS)", "TarnishedIdolOfGoodFortunes"],
    ["Revolver", "Revolver"],
    ["Revolver (TGC)", "Revolver"],
    ["Assassin’s Blood", "AssassinsBlood"],
    ["Assassin's Blood (Ingested)", "AssassinsBlood"],
    ["Burnt Othur Fumes (Inhaled)", "BurntOthurFumes"],
    ["Potion of Dragon’s Breath", "PotionOfDragonsBreath"],
    ["Potion of Dragon’s Breath (Rare)", "PotionOfDragonsBreath"],
    ["Potion of Dragon's Breath (Very Rare)", "PotionOfDragonsBreath"],
  ])("%s -> %s", (name, expected) => {
    expect(resolve(name)).toBe(expected);
  });

  it("routes each Sword of Vengeance weapon to its enricher and leaves other vengeful items alone", () => {
    for (const name of ["Glaive of Vengeance", "Greatsword of Vengeance", "Longsword of Vengeance", "Rapier of Vengeance", "Scimitar of Vengeance", "Shortsword of Vengeance", "Sword of Vengeance"]) {
      expect(resolve(name)).toBe("SwordOfVengeance");
    }
    expect(resolve("Ashen Band of Vengeance")).not.toBe("SwordOfVengeance");
    expect(resolve("Light's Vengeance")).not.toBe("SwordOfVengeance");
  });

  it("leaves other revolvers alone", () => {
    expect(resolve("Revolver of Warning")).not.toBe("Revolver");
    expect(resolve("Revolver, +1")).not.toBe("Revolver");
  });
});

describe("enrichers kept to their book", () => {
  function resolveFrom(name: string, sourceId: number | null): string | null {
    const enricher = new DDBItemEnricher({ activityGenerator: null as any }) as any;
    enricher.name = name;
    enricher.is2014 = false;
    enricher.isCustomAction = false;
    enricher.ddbParser = { ddbDefinition: { isHomebrew: false, sources: sourceId ? [{ sourceId, sourceType: 1 }] : [] } };
    enricher._getNameHint();
    return enricher._loadEnricherData()?.constructor?.name ?? null;
  }

  it.each([["Fan", "Fan"], ["Heroism", "Heroism"], ["Fire Shield", "FireShield"], ["Invulnerability", "Invulnerability"]])(
    "resolves %s only on an Obojima item", (name, expected) => {
      expect(resolveFrom(name, 160)).toBe(expected);
      expect(resolveFrom(name, 1)).toBeNull();
      expect(resolveFrom(name, null)).toBeNull();
    },
  );

  it("gates a name that reaches the enricher by the name convention", () => {
    expect(resolveFrom("heroism", 160)).toBe("Heroism");
    expect(resolveFrom("heroism", 1)).toBeNull();
    expect(resolveFrom("Cat’s Eye", 160)).toBe("CatsEye");
    expect(resolveFrom("Cat’s Eye", 1)).toBeNull();
  });

  // a subclass of the shared Lunar Weapon enricher is matched by its own constructor, so it is gated by name
  it("gates the Lunar Fan to Obojima as well", () => {
    expect(resolveFrom("Lunar Fan", 160)).toBe("LunarFan");
    expect(resolveFrom("Lunar Fan", 1)).toBeNull();
  });
});

describe("The Gunslinger Class revolver magazine", () => {
  it("takes the six-shot magazine and both reload activities from source 197", () => {
    const enricher = Object.assign(Object.create(ItemEnrichers.Revolver.prototype), {
      capacity: 6,
      ddbParser: {
        ddbDefinition: {
          sources: [{ sourceId: 197, sourceType: 1 }],
          description: "",
          properties: [{ name: "Reload", description: "Reload" }],
        },
        ddbItem: { chargesUsed: 0 },
        data: { system: { uses: { spent: 0 } } },
      },
    });
    expect(enricher.supported).toBe(true);
    expect(enricher.override).toMatchObject({ uses: { max: "6" } });
    expect(enricher.additionalActivities.map((a: any) => a.init?.name)).toEqual([
      "Reload (Action)",
      "Reload (Bonus Action)",
    ]);
  });
});

describe("Potion of Dragon's Breath printings", () => {
  function potion(rarity: string, description: string): any {
    return Object.assign(Object.create(ItemEnrichers.PotionOfDragonsBreath.prototype), {
      ddbParser: { ddbDefinition: { rarity, description, properties: [] } },
    });
  }

  it.each([
    ["Uncommon", 2, "13"],
    ["Rare", 3, "15"],
    ["Very Rare", 4, "16"],
  ])("scales the Breath Weapon printing by rarity (%s)", (rarity, number, dc) => {
    const enricher = potion(rarity, "<p>An exhalation with the same effects as the Dragonborn's Breath Weapon trait.</p>");
    const activity = enricher.activity;
    expect(activity.name).toBe("Exhale (Cone)");
    expect(activity.data.save.dc.formula).toBe(dc);
    expect(activity.data.damage.parts[0]).toMatchObject({ number, denomination: 10 });
    expect(activity.data.duration).toBeUndefined();
    expect(enricher.additionalActivities).toEqual([
      expect.objectContaining({ duplicate: true, overrides: expect.objectContaining({ name: "Exhale (Line)" }) }),
    ]);
  });

  it("gives the Varies parent the Uncommon row and says so", () => {
    const activity = potion("Varies", "<p>Dragonborn's Breath Weapon trait.</p>").activity;
    expect(activity.data.save.dc.formula).toBe("13");
    expect(activity.activationCondition).toContain("Uncommon shown");
  });

  it("keeps the Dragon's Breath spell printing at 3d6, DC 13, one minute", () => {
    const enricher = potion("Uncommon", "<p>You gain the effect of the Dragon's Breath spell for 1 minute.</p>");
    expect(enricher.activity).toMatchObject({ name: "Exhale Breath", activationType: "bonus" });
    expect(enricher.activity.data.damage.parts[0]).toMatchObject({ number: 3, denomination: 6 });
    expect(enricher.additionalActivities).toEqual([]);
  });
});

describe("magic firearm copies take their base firearm's enricher", () => {
  function load(name: string, definition: Record<string, any>): { name: string | null; fallback: boolean } {
    const enricher = new DDBItemEnricher({ activityGenerator: null as any }) as any;
    enricher.name = name;
    enricher.is2014 = false;
    enricher.isCustomAction = false;
    enricher.ddbParser = { ddbDefinition: { isHomebrew: false, ...definition } };
    enricher._getNameHint();
    enricher._getEnricherMatches();
    return { name: enricher.loadedEnricher?.constructor?.name ?? null, fallback: enricher.firearmFallback };
  }

  it.each([
    ["Laser Pistol, +1", "Laser Pistol", "LaserPistol"],
    ["Vicious Revolver", "Revolver", "Revolver"],
    ["Shotgun of Warning", "Shotgun", "Shotgun"],
    ["Pistol, Automatic, +2", "Pistol, Automatic", "SemiautomaticPistol"],
    ["Rifle, Hunting, +3", "Rifle, Hunting", "HuntingRifle"],
  ])("%s (%s) -> %s", (name, type, expected) => {
    expect(load(name, { filterType: "Weapon", type })).toEqual({ name: expected, fallback: true });
  });

  it("keeps a copy's own enricher, and skips homebrew and non-weapons", () => {
    expect(load("Nine Lives Stealer Laser Pistol", { filterType: "Weapon", type: "Laser Pistol" }))
      .toEqual({ name: "NineLivesStealer", fallback: false });
    expect(load("Homebrew Blaster", { filterType: "Weapon", type: "Laser Pistol", isHomebrew: true }).name).toBeNull();
    expect(load("Laser Pistol Holster", { filterType: "Wondrous item", type: "Laser Pistol" }).name).toBeNull();
  });

  it("gives a fallback copy the magazine whichever book prints it", () => {
    const definition = {
      filterType: "Weapon",
      type: "Laser Pistol",
      sources: [{ sourceId: 123, sourceType: 1 }],
      description: "",
      properties: [{ name: "Reload", description: "Reload" }],
    };
    const factory = new DDBItemEnricher({ activityGenerator: null as any }) as any;
    factory.name = "Test Laser Pistol";
    factory.is2014 = false;
    factory.isCustomAction = false;
    factory.ddbParser = {
      ddbDefinition: { isHomebrew: false, ...definition },
      ddbItem: { chargesUsed: 0 },
      data: { system: { uses: { spent: 0 } } },
    };
    factory._getNameHint();
    factory._getEnricherMatches();
    const enricher = factory.loadedEnricher;
    expect(enricher.supported).toBe(true);
    expect(enricher.override).toMatchObject({ uses: { max: "50" } });

    // the same record through its own name (no fallback) keeps the DMG-only source gate
    const direct = Object.assign(Object.create(ItemEnrichers.LaserPistol.prototype), {
      capacity: 50,
      ddbEnricher: {},
      ddbParser: factory.ddbParser,
    });
    expect(direct.supported).toBe(false);

    // a copy with charges or a daily property of its own keeps those uses and takes no magazine
    for (const text of ["<p>It holds 3 charges and regains them at dawn.</p>", "<p>Once it sings, it can't be used again until the next dawn.</p>"]) {
      factory.ddbParser.ddbDefinition = { ...factory.ddbParser.ddbDefinition, description: text };
      expect(factory.loadedEnricher.supported).toBe(false);
      expect(factory.loadedEnricher.override).toBeNull();
      expect(factory.loadedEnricher.additionalActivities).toEqual([]);
    }
  });

  it("gives an Oceanic firearm the magazine and water breathing a dawn use of its own", async () => {
    const attack = { _id: "attack", type: "attack", name: "", consumption: { targets: [{ type: "itemUses", target: "", value: "1" }] } };
    const cast: any = { _id: "cast", type: "cast", name: "Water Breathing (Oceanic Laser Pistol)", consumption: { targets: [] } };
    const data = { system: { uses: { spent: 0 }, activities: { attack, cast } } };
    const factory = new DDBItemEnricher({ activityGenerator: null as any }) as any;
    factory.name = "Oceanic Laser Pistol";
    factory.is2014 = false;
    factory.isCustomAction = false;
    factory.ddbParser = {
      ddbDefinition: {
        isHomebrew: false,
        filterType: "Weapon",
        type: "Laser Pistol",
        sources: [{ sourceId: 123, sourceType: 1 }],
        description: "<p>You can use an action to cast the water breathing spell. Once this property is used, it can't be used again until the next dawn.</p>",
        properties: [{ name: "Reload", description: "Reload" }],
      },
      ddbItem: { chargesUsed: 0 },
      data,
    };
    factory._getNameHint();
    factory._getEnricherMatches();
    const enricher = factory.loadedEnricher;
    expect(enricher.supported).toBe(true);
    expect(enricher.override).toMatchObject({ uses: { max: "50" }, retainActivityUseSpent: true });
    expect(enricher.additionalActivities.map((activity: any) => activity.init.name)).toEqual(["Reload (Action)", "Reload (Bonus Action)"]);
    await enricher.cleanup();
    expect(cast.uses).toEqual({ spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] });
    expect(cast.consumption.targets).toEqual([{ type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } }]);
    expect(cast.activation).toMatchObject({ type: "action", value: 1, override: true });
    // the shot still spends the magazine
    expect(attack.consumption.targets).toEqual([{ type: "itemUses", target: "", value: "1" }]);
  });
});

describe("Hellfire Weapon family routing", () => {
  function load(name: string, definition: Record<string, unknown>): any {
    const enricher = new DDBItemEnricher({ activityGenerator: null as any }) as any;
    enricher.name = name;
    enricher.is2014 = true;
    enricher.isCustomAction = false;
    enricher.ddbParser = { ddbDefinition: { isHomebrew: false, ...definition } };
    enricher._getNameHint();
    return { loaded: enricher._loadEnricherData(), enricher };
  }

  it("routes Hellfire weapons to the family, keeping the Pitchfork on its own enricher", () => {
    expect(load("Hellfire Longsword", { filterType: "Weapon", type: "Longsword" }).loaded.constructor.name).toBe("HellfireWeapon");
    expect(load("Hellfire Pitchfork", { filterType: "Weapon", type: "Trident" }).loaded.constructor.name).toBe("HellfirePitchfork");
  });

  it("composes a Hellfire firearm with its base firearm's enricher", () => {
    const { loaded, enricher } = load("Hellfire Revolver", { filterType: "Weapon", type: "Revolver" });
    expect(loaded.constructor.name).toBe("HellfireFirearm");
    expect(loaded).toBeInstanceOf(ItemEnrichers.Revolver);
    expect(enricher.firearmFallback).toBe(true);
  });

  it("leaves a homebrew Hellfire firearm unenriched", () => {
    const { loaded, enricher } = load("Hellfire Revolver", { filterType: "Weapon", type: "Revolver", isHomebrew: true });
    expect(loaded).toBeNull();
    expect(enricher.firearmFallback).toBe(false);
  });
});

describe("renamed character items resolve by DDB's own name", () => {
  function resolveRenamed(nickname: string, ddbName: string): string | null {
    const enricher = new DDBItemEnricher({ activityGenerator: null as any }) as any;
    enricher.name = nickname;
    enricher.is2014 = false;
    enricher.isCustomAction = false;
    enricher.ddbParser = { name: nickname, originalName: nickname, ddbName, ddbDefinition: { isHomebrew: false } };
    enricher._getNameHint();
    return enricher._loadEnricherData()?.constructor?.name ?? null;
  }

  it.each([
    // by class name, by an exact hint and by an include hint
    ["Melter", "Acid (vial)", "AcidVial"],
    ["Lucky Hat", "Hat of Many Spells", "HatOfManySpells"],
    ["Chopper", "Executioner's Greataxe", "ExecutionersWeapon"],
    ["Wet Coat", "Mariner's Leather Armor", "MarinersArmor"],
    // a nickname naming another item's enricher does not reach it
    ["Hat of Many Spells", "Bell", null],
  ])("%s (%s) -> %s", (nickname, ddbName, expected) => {
    expect(resolveRenamed(nickname, ddbName)).toBe(expected);
  });
});
