import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Fanfare Ammunition (The Griffon's Saddlebag: Book One, the root and each ammunition record): a hit
 * deals no damage and destroys the ammunition, and a noise of your choice erupts from the point of
 * impact (Illusory Noise). A creature hearing it sees through the illusion on a DC 10 Intelligence
 * (Investigation) check, no action required (See Through the Noise).
 */
export default class FanfareAmmunition extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Illusory Noise",
      activationType: "special",
      activationCondition: "You hit with a ranged attack using this ammunition: roll no damage. The ammunition is destroyed and a noise you chose when firing, as quiet as a whisper or as loud as a scream, erupts from the point of impact. Ignore the attack's damage roll (a magic weapon's bonus, and a firearm's damage, still roll)",
      overrideActivation: true,
      noTemplate: true,
      overrideTarget: true,
      targetType: "space",
      data: { duration: instantDuration() } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [itemCheck("See Through the Noise", {
      ability: "int",
      skill: "inv",
      dc: "10",
      activationType: "special",
      condition: "A creature that hears the noise determines it is an illusion on a success (no action required)",
    })];
  }

  // a creature hit takes no damage: the piece replaces the firing weapon's damage with 0 (dnd5e
  // still adds a magic weapon's bonus), as Climber's Ammunition does
  override get override(): IDDBOverrideData {
    if (this.data.type !== "consumable") return {};
    return {
      data: {
        system: {
          damage: {
            base: DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["piercing"] }),
            replace: true,
          },
        },
      },
    };
  }

}
