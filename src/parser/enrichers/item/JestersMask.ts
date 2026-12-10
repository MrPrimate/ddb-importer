import DDBEnricherData from "../data/DDBEnricherData";
import { dropAutoChanges, itemFeature } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Jester's Mask (The Book of Many Things): +3 to Charisma spell attacks (a rule bonus replacing DDB's
 * every-ability one) and DDB's +3 spell save DC (for every ability: dnd5e has no rule category to
 * scope a DC). Marvelous Escape, a reaction for the mask's use per dawn when
 * a creature hits you with an attack: you take no damage and teleport within 30 feet. Topsy-Turvy,
 * once per dawn on its own use: treat a 1 on a d20 as a 20.
 */
export default class JestersMask extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.TELEPORT;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
      name: "Marvelous Escape",
      activationCondition: "When a creature hits you with an attack roll: you take no damage and teleport to an unoccupied space you can see",
      targetType: "self",
      noTemplate: true,
      data: {
        range: { value: "30", units: "ft", special: "", override: true },
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [itemFeature("Topsy-Turvy", { condition: "When you roll a 1 on a d20: treat it as a 20", period: "dawn" })];
  }

  /** DDB's spell attack bonus applies to every spellcasting ability; it becomes a Charisma-only rule. */
  override get override(): IDDBOverrideData {
    return {
      retainActivityUseSpent: true,
      func: ({ enricher }) => dropAutoChanges(enricher.data, ["system.rolls.attack.msak.bonus", "system.rolls.attack.rsak.bonus"]),
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Charismatic Focus",
      options: { transfer: true, durationSeconds: null, expiry: null, description: "+3 to spell attack rolls that use Charisma as the spellcasting ability." },
      changes: [helper.ruleBonusChange("attack", "3", { conditions: [helper.SPELL_ATTACK_FILTER, { k: "roll.ability", o: "exact", v: "cha" }] })],
    }];
  }

}
