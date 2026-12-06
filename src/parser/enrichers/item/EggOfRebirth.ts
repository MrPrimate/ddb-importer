import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { itemHeal, itemProperty } from "./_ItemActivities";

/**
 * Egg of Rebirth (Humblewood Tales): once per dawn (DDB's use) a Reaction gives you Advantage on a
 * saving throw against an effect or condition affecting you. When you die with the egg within 20
 * feet, it shatters and you return to life with full Hit Points, and each hostile creature within 60
 * feet makes DDB's DC 17 Constitution save (12d6 radiant, half on a success, Blinded for 1 minute on a
 * failure). DDB's parse merged the two into a Reaction save in a 20-foot area spending the use.
 */
export default class EggOfRebirth extends DDBEnricherData {

  static STEEL = "Life Force";
  static REBIRTH = "Rebirth";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: EggOfRebirth.STEEL,
      activationType: "reaction",
      activationCondition: "You make a saving throw against an effect or condition currently affecting you",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      removeDamageParts: true,
      data: {
        duration: { value: "", units: "spec", special: "The saving throw", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const condition = "You die with the egg within 20 feet of you: it shatters and is destroyed";
    return [
      itemProperty(EggOfRebirth.REBIRTH, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: `${condition}, and each hostile creature within 60 feet of you makes the save`,
        save: { ability: ["con"], formula: "17", calculation: "" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 12, denomination: 6, types: ["radiant"] })],
        onSave: "half",
        template: { type: "radius", size: "60", units: "ft" },
        range: { value: null, units: "self" },
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
      itemHeal(`${EggOfRebirth.REBIRTH}: Restored to Life`, DDBEnricherData.basicDamagePart({ customFormula: "@attributes.hp.max", types: ["healing"] }), {
        condition: `${condition}: you are restored to life with full Hit Points, and a reduced Hit Point maximum is restored`,
        selfTarget: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Egg of Rebirth: Life Force",
        activityMatch: EggOfRebirth.STEEL,
        changes: DICTIONARY.actor.abilities.map((ability) => helper.abilitySaveRollModeChange(ability.value, helper.ADVANTAGE)),
        daeSpecialDurations: ["isSave"],
        options: { transfer: false, durationSeconds: null, expiry: null, description: "Advantage on the saving throw against an effect or condition currently affecting you. Remove this effect after the save." },
      },
      {
        name: "Egg of Rebirth: Blinded",
        activityMatch: EggOfRebirth.REBIRTH,
        statuses: ["Blinded"],
        options: { transfer: false, durationSeconds: 60 },
      },
    ];
  }

}
