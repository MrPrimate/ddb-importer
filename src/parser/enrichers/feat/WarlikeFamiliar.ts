import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch } from "../data/ActivityShapes";

/**
 * AU general feat, three ability variants collapse here. Intercept Attack is the familiar's
 * Reaction adding the proficiency bonus to a nearby creature's AC against one hit. Battle
 * Familiar's free daily cast arrives with DDB's granted spell, not here. Intercept Attack is the
 * familiar's Reaction but stays on the character: its bonus is the character's Proficiency Bonus,
 * which a familiar summoned by Find Familiar does not share.
 */
export default class WarlikeFamiliar extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return false;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Intercept Attack",
      targetType: "creature",
      activationType: "reaction",
      activationCondition: "A creature within 5 feet of your familiar is hit by an attack roll; your familiar takes the Reaction",
      noConsumeTargets: true,
      noTemplate: true,
      data: {
        range: rangePatch({ units: "spec", special: "5 feet of your familiar" }),
        roll: {
          prompt: false,
          visible: true,
          name: "Armor Class Bonus",
          formula: "@prof",
        },
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      descriptionSuffix: `
<section class="secret ddbSecret" id="secret-ddbWarlikeFamiliar">
<p><strong>Implementation Details</strong></p>
<p>Intercept Attack is your familiar's Reaction, but it is kept here because its bonus is your Proficiency Bonus. Use it when your familiar takes the Reaction.</p>
</section>`,
    };
  }

}
