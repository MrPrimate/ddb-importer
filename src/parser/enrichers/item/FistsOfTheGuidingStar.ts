import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { feetRange, instantDuration, specialDuration, specialRange, targetPatch } from "../data/ActivityShapes";

/**
 * Fists of the Guiding Star (The Griffon's Saddlebag: Book Two): a bonus action and 1 Focus Point
 * guide a creature you can see within 30 feet: Advantage on its next attack roll before the end of
 * your next turn (an applied effect; AC5e removes it after that roll), and if that attack hits it deals
 * extra radiant damage equal to your Martial Arts die + your Wisdom modifier (minimum of 1), rolled
 * from the wraps. An action casts the light cantrip (DDB's cast, at will).
 */
export default class FistsOfTheGuidingStar extends DDBEnricherData {

  static GUIDE = "Guiding Starlight";
  static DAMAGE = "Guiding Starlight: Radiant Damage";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: FistsOfTheGuidingStar.GUIDE,
      activationType: "bonus",
      activationCondition: "Spend 1 Focus Point: motes of starlight guide a creature you can see",
      overrideActivation: true,
      noConsumeTargets: true,
      additionalConsumptionTargets: [{ type: "itemUses", target: "feat:monks-focus", value: "1", scaling: { mode: "", formula: "" } }],
      noTemplate: true,
      data: {
        range: feetRange("30"),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "",
          template: { count: "", contiguous: false, type: "", size: "", units: "ft" },
          override: true,
        }),
        duration: specialDuration("Its next attack roll before the end of your next turn"),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(FistsOfTheGuidingStar.DAMAGE, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        data: {
          // extra damage on the guided attack, so it doubles when that attack is a critical hit
          damage: { critical: { allow: true }, parts: [DDBEnricherData.basicDamagePart({ customFormula: "@scale.monk.die + max(@abilities.wis.mod, 1)", types: ["radiant"] })] },
          duration: instantDuration(),
        },
      }, {
        activationOverride: { type: "special", value: null, condition: "The guided creature's next attack hits" },
        rangeOverride: specialRange("The creature its attack hits"),
        targetOverride: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          template: {},
          override: true,
        }) as IDDBActivityBuild["targetOverride"],
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const description = "Advantage on the next attack roll it makes before the end of the monk's next turn. If that attack hits, the monk rolls the extra radiant damage from the wraps.";
    const options: IDDBEffectOptions = { transfer: false, durationSeconds: 6, expiry: "sourceEnd", description };
    return [
      {
        name: "Guided by Starlight",
        activityMatch: FistsOfTheGuidingStar.GUIDE,
        ac5eOnly: true,
        // AC5e removes the effect after that one roll
        ac5eChanges: [helper.ac5eChange("usesCount=1; 1", 20, "flags.automated-conditions-5e.attack.advantage")],
        options,
      },
      {
        name: "Guided by Starlight",
        activityMatch: FistsOfTheGuidingStar.GUIDE,
        ac5eNever: true,
        changes: [helper.ruleAdvantageChange("attack")],
        options: { ...options, description: `${description} Remove this effect after that attack.` },
      },
    ];
  }

}
