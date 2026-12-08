import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemFeature, setItemCastUses } from "./_ItemActivities";

/**
 * Hearthfire Breastplate, by tier of attunement. Aspirant: the wearer casts shield a number of times
 * equal to their Proficiency Bonus, regaining them on a long rest, and has +2 to AC and saving throws
 * with Disadvantage on Dexterity saves (DDB's tier-restricted modifiers are dropped, so the passive
 * effect carries them). Adept: a Magic action gives up to six creatures within 30 feet 1d4 + 5
 * Temporary Hit Points, Proficiency Bonus times per long rest, and the others +2 AC while those last.
 * Master: once per long rest a Reaction wards a creature within 30 feet that takes damage with
 * Immunity to all damage until the start of your next turn. The Master curse: when an ally drops to
 * 0 Hit Points the wearer is Frightened (Paralyzed if the ally dies) for 1 minute with no save, which
 * "Dreadful Guilt" applies; the parser's DC 16 Wisdom save is the end-of-turn save that ends it.
 */
export default class HearthfireBreastplate extends DDBEnricherData {

  static TEMP_HP = "Temporary Hit Points";

  static WARD = "Ward";

  static CURSE = "Dreadful Guilt";

  static CURSE_SAVE = "Dreadful Guilt: Save";

  // the cast's and the properties' own uses keep their spent count across a re-import
  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  override get activity(): IDDBActivityData {
    return {
      name: HearthfireBreastplate.CURSE_SAVE,
      activationType: "special",
      activationCondition: "Master tier curse: at the end of each of your turns while Frightened or Paralyzed by Dreadful Guilt, ending it on a success",
      noeffect: true,
      noConsumeTargets: true,
      noTemplate: true,
      targetSelf: true,
      rangeSelf: true,
      overrideTarget: true,
      overrideRange: true,
      data: {
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(HearthfireBreastplate.CURSE, {
        activationType: "special",
        condition: "Master tier curse: when an ally you can see drops to 0 Hit Points (Paralyzed instead of Frightened if it dies)",
        duration: { value: "1", units: "minute" },
        effects: true,
      }),
      itemActivity(HearthfireBreastplate.TEMP_HP, DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        activationType: "action",
        activationCondition: "Adept tier: choose up to six creatures you can see",
        addActivityConsume: true,
        targetType: "creature",
        targetCount: "6",
        overrideTarget: true,
        rangeType: "ft",
        rangeValue: 30,
        overrideRange: true,
        noeffect: false,
        data: {
          uses: { spent: 0, max: "@prof", recovery: [{ period: "lr", type: "recoverAll", formula: "" }] },
          healing: DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, bonus: "5", types: ["temphp"] }),
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }),
      itemFeature(HearthfireBreastplate.WARD, {
        activationType: "reaction",
        condition: "Master tier: when a creature you can see within 30 feet takes damage, including against the triggering damage",
        period: "lr",
        range: { value: "30", units: "ft" },
        targetCreature: true,
        duration: { value: "", units: "spec", special: "Until the start of your next turn" },
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Aspirant",
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Aspirant tier: +2 bonus to Armor Class and saving throws; curse: Disadvantage on Dexterity saving throws.",
        },
        changes: [
          helper.unsignedAddChange("2", 20, "system.attributes.ac.bonus"),
          helper.unsignedAddChange("2", 20, "system.rolls.ability.save.bonus"),
          helper.abilitySaveRollModeChange("dex", -1),
        ],
      },
      {
        name: "Hearthfire Protection",
        activityMatch: HearthfireBreastplate.TEMP_HP,
        options: {
          transfer: false,
          durationSeconds: null,
          description: "A creature other than the wearer has a +2 bonus to Armor Class while it has the breastplate's Temporary Hit Points (delete this effect when they are gone).",
        },
        changes: [helper.unsignedAddChange("2", 20, "system.attributes.ac.bonus")],
      },
      {
        name: "Hearthfire Ward",
        activityMatch: HearthfireBreastplate.WARD,
        options: {
          transfer: false,
          expiry: "sourceStart",
          description: "Immunity to all damage until the start of the wearer's next turn, including the triggering damage.",
        },
        changes: [helper.addChange("ALL", 20, "system.traits.di.value")],
      },
      {
        name: "Dreadful Guilt: Frightened",
        activityMatch: HearthfireBreastplate.CURSE,
        statuses: ["Frightened"],
        options: { transfer: false, durationSeconds: 60 },
      },
      {
        name: "Dreadful Guilt: Paralyzed",
        activityMatch: HearthfireBreastplate.CURSE,
        statuses: ["Paralyzed"],
        options: { transfer: false, durationSeconds: 60, description: "The ally died: Paralyzed instead of Frightened." },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { limited: ["Shield"], max: "@prof", period: "lr" });
  }

}
