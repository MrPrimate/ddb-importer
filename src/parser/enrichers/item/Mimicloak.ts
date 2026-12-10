import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty, optinSkillAdvantage } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Mimicloak (The Griffon's Saddlebag: Book Two): a bonus action and the command word change its
 * style, color and apparent quality. Advantage on checks to escape a grapple (Athletics or Acrobatics
 * opt-ins), and each check to escape a grapple or free yourself from restraints bites whatever
 * holds you for 1d10 piercing (Toothed Maw). DDB's damage activity, on a bonus action, is replaced.
 */
export default class Mimicloak extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const maw = itemProperty("Toothed Maw", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
      damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, types: ["piercing"] })],
      condition: "Whenever you make an ability check to escape a grapple or free yourself from restraints",
      range: { value: null, units: "spec", special: "The creature or object holding you" },
      noeffect: true,
      data: { duration: instantDuration() },
    });
    foundry.utils.setProperty(maw, "build.targetOverride.affects.type", "creatureOrObject");
    return [
      itemFeature("Change Style", {
        activationType: "bonus",
        condition: "Speak the command word: change the cloak's style, color and apparent quality. Its weight doesn't change and it is always a cloak",
      }),
      maw,
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const description = "While wearing the cloak, you have Advantage on ability checks made to escape from a grapple.";
    return [
      ...optinSkillAdvantage("Mimicloak: Slippery (Athletics)", "ath", "Check to escape a grapple", description),
      ...optinSkillAdvantage("Mimicloak: Slippery (Acrobatics)", "acr", "Check to escape a grapple", description),
    ];
  }

}
