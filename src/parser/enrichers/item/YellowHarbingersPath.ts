import DDBEnricherData from "../data/DDBEnricherData";
import {
  castFallbacks,
  dropCastFallbacks,
  itemCast,
  itemCastId,
  itemFeature,
  itemProperty,
  itemUses,
} from "./_ItemActivities";

/**
 * Yellow Harbinger's Path (The Griffon's Saddlebag: Book Two), the root and one record per armor (the
 * name hint): +5 to Dexterity (Stealth) checks (DDB's effect). Spending 2 Hit Dice with more than half
 * left, an action extends it to creatures of your choice within 30 feet for an hour (Lead the Hunt:
 * the +5 for the others as its own effect, Advantage on initiative for all, and they can't be tracked
 * except by magic). Its 7 charges (all back at
 * dawn, the text's) fuel the properties: At Arrow's Length (a reaction, 1 charge: Disadvantage on an
 * opportunity attack within 60 feet), Slip Away (a reaction, 2 charges: move half your speed when a
 * hostile creature ends its turn within 5 feet), From Sky to Earth (an action, 4 charges: a 30-foot
 * radius, 60-foot-high cylinder within 120 feet, DC 16 Dexterity save, 6d8 force, half on a success)
 * and There Is No Escape (a bonus action casting hunter's mark: 1 charge, or 2 for the 3rd-level and
 * 3 for the 5th-level version, each its own cast as the levels do not follow the charges). The flaw
 * and the field commander compulsion are text.
 */
export default class YellowHarbingersPath extends DDBEnricherData {

  static MARK = "Hunter's Mark";

  static HUNT = "Lead the Hunt";

  static SKY = "From Sky to Earth!";

  /** A hunter's mark cast for `charges` charges at `level` (the spell's own level when absent). */
  static markCast(name: string, charges: number, level?: number): IDDBAdditionalActivity {
    const cast = itemCast(YellowHarbingersPath.MARK, { charges, level });
    cast.init = { ...cast.init!, name, id: itemCastId(name) };
    cast.overrides = {
      ...cast.overrides,
      data: {
        ...cast.overrides?.data,
        activation: {
          type: "bonus",
          value: 1,
          condition: `There Is No Escape! While wearing the armor: ${charges} charge${charges > 1 ? "s" : ""}`,
          override: true,
        },
      },
    };
    if (level) cast.build = { ...cast.build, spellOverride: { ...cast.build?.spellOverride, spellbook: false } };
    return cast;
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const hunt = itemFeature(YellowHarbingersPath.HUNT, {
      activationType: "action",
      condition: "While you have more than half your Hit Dice remaining, expend 2 of them: creatures of your choice within 30 feet, you included, have Advantage on initiative rolls and can't be tracked except by magical means, and the others gain the armor's +5 to Stealth (apply that effect to them only), while they stay within 30 feet of you",
      range: { value: "30", units: "ft" },
      targetCreature: true,
      targetCount: "",
      duration: { value: "1", units: "hour" },
      effects: true,
    });
    hunt.overrides = {
      ...hunt.overrides,
      noConsumeTargets: false,
      additionalConsumptionTargets: [{ type: "hitDice", target: "smallest", value: "2", scaling: { mode: "", formula: "" } }],
    };
    return [
      hunt,
      itemFeature("At Arrow's Length!", {
        activationType: "reaction",
        charges: "1",
        condition: "A creature you can see within 60 feet uses its reaction to make an opportunity attack: a spectral arrow distracts it, and the attack roll has Disadvantage (no effect on a creature with blindsight). Concentrating on hunter's mark, you can move your mark to it as part of this reaction",
        range: { value: "60", units: "ft" },
        targetCreature: true,
      }),
      itemFeature("Slip Away", {
        activationType: "reaction",
        charges: "2",
        condition: "A hostile creature ends its turn within 5 feet of you: move up to half your speed without provoking opportunity attacks",
      }),
      itemProperty(YellowHarbingersPath.SKY, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["dex"], formula: "16" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 6, denomination: 8, type: "force" })],
        onSave: "half",
        activationType: "action",
        charges: "4",
        condition: "Choose a point you can see: a volley of spectral arrows falls from the sky",
        template: { type: "cylinder", size: "30", height: "60", count: "1" },
        range: { value: "120", units: "ft" },
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
      YellowHarbingersPath.markCast(YellowHarbingersPath.MARK, 1),
      YellowHarbingersPath.markCast(`${YellowHarbingersPath.MARK} (3rd Level)`, 2, 3),
      YellowHarbingersPath.markCast(`${YellowHarbingersPath.MARK} (5th Level)`, 3, 5),
      // one charge per scaling step: 2 for the 3rd-level version, 3 for the 5th
      ...castFallbacks([{
        spell: YellowHarbingersPath.MARK,
        charges: 1,
        activationType: "bonus",
        condition: "There Is No Escape! While wearing the armor: 1 charge, 2 for the 3rd-level version or 3 for the 5th-level version (set the scaling to the charges)",
      }]).map((fallback) => ({
        ...fallback,
        overrides: { ...fallback.overrides, addScalingMode: "amount", addConsumptionScalingMax: "3" },
      })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Yellow Harbinger's Path: Lead the Hunt",
        activityMatch: YellowHarbingersPath.HUNT,
        changes: [DDBEnricherData.ChangeHelper.advantageInitiativeChange()],
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "Advantage on initiative rolls, and can't be tracked except by magical means, while within 30 feet of the armor's wearer.",
        },
      },
      // the armor's own +5 already covers the wearer, so this one is for the others only
      {
        name: "Yellow Harbinger's Path: Lead the Hunt (Stealth)",
        activityMatch: YellowHarbingersPath.HUNT,
        changes: [DDBEnricherData.ChangeHelper.addChange("5", 20, "system.skills.ste.roll.bonus")],
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "A +5 bonus to Dexterity (Stealth) checks while within 30 feet of the armor's wearer.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "7", [{ period: "dawn", type: "recoverAll" }]);
  }

  override async cleanup(): Promise<void> {
    dropCastFallbacks(this, [YellowHarbingersPath.MARK]);
  }

}
