import FeyStep from "../../../src/parser/enrichers/trait/eladrin/FeyStep";
import BlessingOfTheRavenQueen from "../../../src/parser/enrichers/trait/shadar-kai/BlessingOfTheRavenQueen";
import GhostlyFlesh from "../../../src/parser/enrichers/trait/stygian-shade/GhostlyFlesh";
import HornedRepose from "../../../src/parser/enrichers/trait/the-manyhorn/HornedRepose";
import HungryJaws from "../../../src/parser/enrichers/trait/lizardfolk/HungryJaws";
import EerieToken from "../../../src/parser/enrichers/trait/hexblood/EerieToken";
import FelineAgility from "../../../src/parser/enrichers/trait/tabaxi/FelineAgility";
import BurstOfSpeed from "../../../src/parser/enrichers/trait/generic/BurstOfSpeed";
import HoldBreath from "../../../src/parser/enrichers/trait/generic/HoldBreath";
import ChangelingShapeShift from "../../../src/parser/enrichers/trait/changeling/ShapeShift";
import Shifting from "../../../src/parser/enrichers/trait/shifter/Shifting";
import SaveAdvantageVsCondition from "../../../src/parser/enrichers/trait/generic/SaveAdvantageVsCondition";
import KnowledgeFromAPastLife from "../../../src/parser/enrichers/trait/reborn/KnowledgeFromAPastLife";
import { makeEnricherData } from "../../_fixtures/ddb/factories";
import { installActivityConfigStubs } from "../../_fixtures/ddb/stubs";

beforeAll(() => {
  installActivityConfigStubs();
});

type TEnricher = new (options: any) => any;

function build(Enricher: TEnricher): any {
  return makeEnricherData(Enricher);
}

describe("native teleport trait activities", () => {
  it("converts Fey Step while preserving every seasonal rider", () => {
    const e = build(FeyStep);
    expect(e.type).toBe("teleport");
    expect(e.activity).toMatchObject({
      name: "Fey Step (Teleport)",
      activationType: "bonus",
      data: {
        range: { override: true, value: "30", units: "ft" },
        target: { override: true, prompt: false, affects: { count: "1", type: "self" } },
      },
    });
    expect(e.additionalActivities.map((a: any) => a.init.name)).toEqual([
      "Autumn (Save)",
      "Winter (Save)",
      "Spring (Teleport)",
      "Summer (Damage)",
    ]);
    // Spring teleports the touched creature, not the eladrin. Range and teleport distance are
    // different things here: the eladrin must touch a creature within 5 ft, and that creature
    // then travels 30 ft, so the distance needs teleport.override rather than the range the
    // system would otherwise derive it from.
    const spring = e.additionalActivities[2];
    expect(spring.init.type).toBe("teleport");
    expect(spring.overrides).toMatchObject({
      noConsumeTargets: true,
      activationType: "special",
      data: {
        teleport: { override: true, value: "30" },
        range: { override: true, value: "5", units: "ft" },
        target: { affects: { count: "1", type: "creature" } },
      },
    });
    expect(e.effects.map((effect: any) => effect.activityMatch)).toEqual(["Autumn (Save)", "Winter (Save)"]);
  });

  it("deals Summer's fire damage with a floor of 1, or the proficiency bonus for the reprint", () => {
    const summerFormula = (enricher: any) =>
      enricher.additionalActivities[3].overrides.data.damage.parts[0].custom.formula;

    // the original eladrin: Charisma modifier (minimum of 1 damage)
    expect(summerFormula(build(FeyStep))).toBe("max(1, @abilities.cha.mod)");

    const reprint = makeEnricherData(FeyStep, {
      ddbParser: {
        ddbDefinition: {
          name: "Fey Step",
          description: "<p><strong>Summer.</strong> Each creature takes fire damage equal to your proficiency bonus.</p>",
        },
      },
    });
    expect(summerFormula(reprint)).toBe("@prof");
  });

  it("uses Blessing of the Raven Queen's 30 ft range and keeps resistance on the teleport", () => {
    const e = build(BlessingOfTheRavenQueen);
    expect(e.type).toBe("teleport");
    expect(e.activity).toMatchObject({
      name: "Teleport",
      activationType: "bonus",
      data: {
        range: { override: true, value: "30", units: "ft" },
        target: { override: true, prompt: false, affects: { count: "1", type: "self" } },
      },
    });
    expect(e.effects[0]).toMatchObject({
      name: "Blessing of the Raven Queen: Resistance",
      activityMatch: "Teleport",
      // "The resistance lasts until the start of your next turn" - the pseudo expiry nulls
      // duration.value, so no counted duration is carried alongside it
      options: { expiry: "sourceStart" },
    });
  });
});

describe("action-specific trait snippets", () => {
  it("turns Ghostly Flesh's activation into its bonus action deactivation while active", () => {
    const e = build(GhostlyFlesh);
    expect(e.type).toBe("enchant");
    // no separate deactivate activity
    expect(e.additionalActivities ?? []).toEqual([]);
    const [form, profile] = e.effects;
    expect(form.options.transfer).toBe(true);
    expect(profile.data.flags.ddbimporter.effectRiders).toEqual([form.data._id]);
    const changes = Object.fromEntries(profile.changes.map((c: any) => [c.key, c.value]));
    expect(changes).toMatchObject({
      "activities[enchant].name": "Ghostly Flesh (Deactivate)",
      "activities[enchant].activation.type": "bonus",
    });
  });

  it("selects the ability-specific action snippet for each Horned Repose attack", () => {
    const e = build(HornedRepose);

    expect(e.activity.useActivitySnippet).toBe(true);
    expect(e.activity.name).toBe("Horned Repose (Str.)");
    expect(e.additionalActivities[0].overrides.useActivitySnippet).toBe(true);
    expect(e.additionalActivities[0].overrides.name).toBe("Horned Repose (Dex.)");
  });

  it("keeps Hungry Jaws' complete parent snippet instead of the generic Bite action snippet", () => {
    expect(build(HungryJaws).activity.useActivitySnippet).toBeUndefined();
  });
});

describe("hexblood Eerie Token uses", () => {
  it("reads the 2024 action from the race bucket", () => {
    const e: any = makeEnricherData(EerieToken, {
      actions: { race: [{ name: "Eerie Token", limitedUse: { maxUses: 1, numberUsed: 1, resetType: 2 } }] },
    });
    expect(e.override.uses).toMatchObject({ max: "1", spent: 1 });
  });

  it("states one use per long rest on 2014, where DDB ships no limited use", () => {
    const e: any = makeEnricherData(EerieToken, {
      is2014: true,
      actions: { race: [{ name: "Eerie Token - Create", limitedUse: null }] },
    });
    expect(e.override.uses).toEqual({ max: "1", recovery: [{ period: "lr", type: "recoverAll", formula: undefined }] });
  });
});

describe("seconds-canonical effect durations (dnd5e #7434)", () => {
  // "until the end of the turn" is core's turnEnd: the turn the effect was applied in, with
  // no counted duration (dnd5e's sourceEnd would skip the creation turn and last a turn longer)
  it("Feline Agility and Burst of Speed end with the turn they are used on", () => {
    for (const Enricher of [FelineAgility, BurstOfSpeed]) {
      const [effect] = build(Enricher).effects;
      expect(effect.options.expiry).toBe("turnEnd");
      expect(effect.options.durationSeconds).toBeUndefined();
    }
  });
});

/** Hold Breath is shared by species with different limits, so the span comes from the trait text. */
describe("HoldBreath", () => {
  const withText = (description: string): any => makeEnricherData(HoldBreath, { ddbParser: { ddbDefinition: { description } } } as any);

  it("reads a 15 minute limit", () => {
    const e = withText("<p>You can hold your breath for up to 15 minutes at a time.</p>");
    expect(e.activity.data.duration).toEqual({ value: "15", units: "minute" });
    expect(e.effects[0].options.durationSeconds).toBe(900);
  });

  it("reads a 1 hour limit", () => {
    const e = withText("<p>You can hold your breath for up to 1 hour.</p>");
    expect(e.activity.data.duration).toEqual({ value: "1", units: "hour" });
    expect(e.effects[0].options.durationSeconds).toBe(3600);
  });

  it("falls back to 15 minutes when the text names no span", () => {
    expect(withText("").effects[0].options.durationSeconds).toBe(900);
  });
});

describe("changeling Shape-Shift", () => {
  it("is a single-form transform whose No Form choice reverts the changeling", () => {
    const e = build(ChangelingShapeShift);
    expect(e.type).toBe("transform");
    expect(e.activity).toMatchObject({
      name: "Change Form",
      targetType: "self",
      activationType: "action",
      data: {
        duration: { units: "inst" },
        profiles: [],
        settings: null,
        transform: { mode: "form", formless: true, customize: false, preset: "" },
      },
    });
    expect(e.effects).toHaveLength(1);
    expect(e.effects[0]).toMatchObject({
      name: "Shape Shifted",
      activityMatch: "Change Form",
      options: { transfer: false, durationSeconds: null },
    });
  });
});

describe("shifter Shifting", () => {
  // DDB only ships the Swiftstride reaction when Swiftstride is the chosen shifter type
  const swiftstride = (actions: { name: string }[]) =>
    (makeEnricherData(Shifting as any, { actions: { race: actions } }) as any).additionalActivitiesSwiftstride;

  it("asks for the Swiftstride reaction only when DDB ships it", () => {
    expect(swiftstride([{ name: "Shift" }, { name: "Beasthide: Temporary Hit Points" }])).toEqual([]);
    expect(swiftstride([{ name: "Shift" }, { name: "Swiftstride" }]).map((a: any) => a.action.name)).toEqual(["Swiftstride"]);
  });
  const shiftAction = { name: "Shift", limitedUse: { maxUses: 0, useProficiencyBonus: true, numberUsed: 0, resetType: 2 } };
  const superior = { feats: [{ definition: { name: "Superior Shifting" } }] };
  const shifting = (options: Record<string, any>) => makeEnricherData(Shifting as any, options) as any;

  it("keeps Proficiency Bonus uses for a legacy Shifter whose DDB action is the newer Shift", () => {
    const legacy = shifting({ actions: { race: [shiftAction] }, ddbParser: { ddbCharacter: { _ddbRace: { isLegacy: true } } } });
    expect(legacy.override.uses).toMatchObject({ max: "@prof", recovery: [{ period: "lr", type: "recoverAll" }] });
    // the legacy "Shifting" action brings its own Short Rest use
    const oldAction = shifting({ actions: { race: [{ name: "Shifting", limitedUse: { maxUses: 1, numberUsed: 0, resetType: 1 } }] }, ddbParser: { ddbCharacter: { _ddbRace: { isLegacy: true } } } });
    expect(oldAction.override.uses).toEqual({});
  });

  it("leaves the shift's length to the Shift activity, which Superior Shifting's enchantment changes", () => {
    const shifter = shifting({ actions: { race: [shiftAction] }, character: superior });
    expect(shifter.override.uses.max).toBe("@prof");
    expect(shifter.activity.data.duration).toEqual({ value: "1", units: "minute" });
    expect(shifter.activity.activationCondition).toBeUndefined();
    // the enchantments take the activity's duration and the riders end with them
    expect(shifter.effects.length).toBeGreaterThan(0);
    expect(shifter.effects.every((e: any) => e.options.durationSeconds === null && e.options.expiry === null)).toBe(true);
  });
});

describe("SaveAdvantageVsCondition", () => {
  const traitText = "<p>You have advantage on saving throws against being charmed or frightened.</p>";

  it("gives AC5e save advantage against the conditions the trait names", () => {
    const e = makeEnricherData(SaveAdvantageVsCondition, { data: { system: { description: { value: traitText } }, effects: [] } }) as any;
    expect(e.effects).toEqual([expect.objectContaining({
      noCreate: false,
      ac5eOnly: true,
      options: expect.objectContaining({ transfer: true }),
      ac5eChanges: [expect.objectContaining({
        key: "flags.automated-conditions-5e.save.advantage",
        type: "ac5e",
        value: "riderStatuses.charmed || riderStatuses.frightened",
      })],
    })]);
  });

  it("joins the trait's passive effect and tests poison damage for 2014 poison", () => {
    const e = makeEnricherData(SaveAdvantageVsCondition, {
      data: {
        system: { description: { value: "<p>You have advantage on saving throws against poison, and you have resistance against poison damage.</p>" } },
        effects: [{ name: "Dwarven Resilience", transfer: true }],
      },
    }) as any;
    expect(e.effects).toEqual([expect.objectContaining({
      noCreate: true,
      options: {},
      ac5eChanges: [expect.objectContaining({ value: "riderStatuses.poisoned || damageTypes.poison" })],
    })]);
  });

  it("adds nothing to a trait without condition saves", () => {
    const e = makeEnricherData(SaveAdvantageVsCondition, { data: { system: { description: { value: "<p>You have resistance to necrotic damage.</p>" } }, effects: [] } }) as any;
    expect(e.effects).toEqual([]);
    expect(e.useDefaultAdditionalActivities).toBe(true);
  });
});

describe("KnowledgeFromAPastLife", () => {
  it.each([
    [false, "When you fail an ability check"],
    [true, "After seeing the d20 on an ability check that uses a skill"],
  ])("triggers off the check (is2014 %s)", (is2014, condition) => {
    const e = makeEnricherData(KnowledgeFromAPastLife, { is2014 }) as any;
    expect(e.activity).toMatchObject({ activationType: "special", activationCondition: condition, addItemConsume: true });
  });
});
