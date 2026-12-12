import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave, damagePatch } from "../data/ActivityShapes";

/**
 * Helm of Domination (Icecrown Citadel): attuning calls for a DC 18 Charisma save; a success deals
 * 10d6 Psychic and a failure hands the character to the Lich King. DDB's parse reads the damage as
 * 0d6 on an action save that spent a charge.
 */
export default class HelmOfDomination extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Attunement Save",
      activationType: "special",
      activationCondition: "When you attune to the helm: a success deals the damage, a failure gives the Lich King your body",
      targetType: "self",
      noConsumeTargets: true,
      // made as the creature attunes, so usable before the item is attuned
      requireMagic: false,
      data: {
        save: activitySave({ ability: ["cha"], dc: "18" }),
        damage: damagePatch({
          onSave: "full",
          parts: [DDBEnricherData.basicDamagePart({ number: 10, denomination: 6, types: ["psychic"] })],
        }),
      },
    };
  }

}
