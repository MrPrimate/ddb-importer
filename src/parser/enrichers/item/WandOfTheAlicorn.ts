import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemFeature, removeItemCasts, removeItemSpellListEntries, setItemCastDetails } from "./_ItemActivities";
import SRDSummonItem from "./SRDSummonItem";

/**
 * Wand of the Alicorn: sacred flame costs no charges and is cast at 5th level with the wand's save
 * DC 17. A cast cantrip scales with whoever holds the wand, so it is a fixed save instead: 2d8
 * radiant on a failed Dexterity save. Guiding Bolt takes the wand's +10 to hit, whether DDB ships it
 * or it is read from the description. Find steed always calls a pegasus, which the spell's own mounts
 * do not include, so it is a summon of the SRD Pegasus from the item summon table, for a charge and
 * with the wand's action rather than the spell's 10 minutes, and the cast goes. Create Wings spends a charge for an hour's 60 ft flying speed, or
 * lets another creature fly with its reaction. Healing Light spends 1 or more charges to heal a
 * creature 10 hit points per charge.
 */
export default class WandOfTheAlicorn extends SRDSummonItem {

  static FLAME = "Sacred Flame";

  static WINGS = "Create Wings";

  static STEED = "Find Steed";

  override get ignoredDescriptionSpells(): string[] {
    return [WandOfTheAlicorn.STEED];
  }

  /** The table's pegasus summon, for a charge, as find steed's celestial, fey or fiend. */
  get steedSummon(): IDDBAdditionalActivity[] {
    return (super.additionalActivities ?? []).map((summon) => ({
      ...summon,
      build: {
        ...summon.build,
        activationOverride: { type: "action", value: 1, condition: "Cast find steed: the steed is a pegasus, a celestial, fey or fiend (your choice)" },
      },
      overrides: {
        ...summon.overrides,
        addItemConsume: true,
        itemConsumeValue: "1",
        data: {
          ...summon.overrides?.data,
          creatureTypes: ["celestial", "fey", "fiend"],
          duration: { value: "", units: "spec", special: "Until it drops to 0 hit points or you dismiss it", override: true },
        },
      },
    }));
  }

  // the parse's heal is Healing Light: 10 hit points for each charge spent
  override get activity(): IDDBActivityData {
    return {
      name: "Healing Light",
      primaryOnly: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      addScalingMode: "amount",
      addScalingFormula: "1",
      addConsumptionScalingMax: "@item.uses.value",
      activationType: "action",
      activationCondition: "A creature you can see; it is also cured of one disease or of the blinded, deafened, paralyzed or poisoned condition. Healing above its hit point maximum becomes temporary hit points",
      noTemplate: true,
      overrideTarget: true,
      targetType: "creature",
      targetCount: 1,
      overrideRange: true,
      rangeType: "ft",
      rangeValue: 60,
      data: {
        healing: DDBEnricherData.basicDamagePart({ customFormula: "10", scalingMode: "whole", scalingFormula: "10", types: ["healing"] }),
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Create Wings: Pegasus Wings",
        activityMatch: WandOfTheAlicorn.WINGS,
        changes: [DDBEnricherData.ChangeHelper.upgradeChange("60", 20, "system.attributes.movement.speeds.fly")],
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "Magical pegasus wings give you a flying speed of 60 feet.",
        },
      },
    ];
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...this.steedSummon,
      itemFeature(WandOfTheAlicorn.WINGS, {
        activationType: "bonus",
        charges: "1",
        condition: "While holding the wand",
        duration: { value: "1", units: "hour" },
        effects: true,
      }),
      itemFeature(`${WandOfTheAlicorn.WINGS} (Another Creature)`, {
        activationType: "bonus",
        charges: "1",
        condition: "While holding the wand: the creature can immediately use its reaction to fly up to its speed without provoking opportunity attacks",
        range: { value: "60", units: "ft" },
        targetCreature: true,
        duration: { value: "", units: "spec", special: "Until the end of your turn" },
      }),
      itemActivity(WandOfTheAlicorn.FLAME, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        noConsumeTargets: true,
        data: {
          save: { ability: ["dex"], dc: { calculation: "", formula: "17" } },
          damage: {
            onSave: "none",
            parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, types: ["radiant"] })],
          },
          duration: { value: "", units: "inst", special: "", override: true },
          visibility: { requireMagic: true },
        },
      }, {
        activationOverride: { type: "action", value: 1, condition: "A creature you can see; it gains no benefit from cover" },
        rangeOverride: { override: true, value: "60", units: "ft", special: "" },
        targetOverride: { override: true, affects: { type: "creature", count: "1", choice: false }, template: {} } as IDDBActivityBuild["targetOverride"],
      }),
    ];
  }

  // the fixed save replaces the sacred flame cast, and the pegasus summon DDB's find steed cast
  override async cleanup(): Promise<void> {
    removeItemCasts(this.data, [WandOfTheAlicorn.FLAME, WandOfTheAlicorn.STEED]);
    removeItemSpellListEntries(this, [WandOfTheAlicorn.FLAME, WandOfTheAlicorn.STEED]);
    // the wand's printed level and DC stand over whatever DDB's item spells carry
    setItemCastDetails(this.data, {
      "Guiding Bolt": { attack: 10, level: 6 },
      "Dispel Evil and Good": { dc: 17 },
    });
  }

}
