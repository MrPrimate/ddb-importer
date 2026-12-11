import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activitySave, bonusActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * A creature that fails the Wisdom save is Charmed, Friendly and singing until the spell ends. As a
 * Bonus Action the song spreads to a new creature within 30 feet of the caster or a singer (two
 * from a 3rd-level slot), the slot-free Spread the Song with the same save and effect, joining the
 * spell's concentration; at most the caster's spellcasting modifier in creatures sing at once.
 */
export default class InfectiousSkal extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "A creature that can hear you",
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Spread the Song",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: bonusActivation("A new creature within 30 feet of you or another singer (two from a 3rd-level slot)"),
        target: targetPatch({
          type: "creature",
          count: "1 + min(1, @scaling.increase)",
          choice: false,
          special: "",
          template: templatePatch(),
          override: true,
        }),
        build: {
          generateSave: true,
          saveOverride: activitySave({ ability: ["wis"], calculation: "spellcasting" }),
          generateDamage: false,
        },
        overrides: { data: { sort: 2, flags: { ddbimporter: { joinConcentration: true } } } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Infectious Skal: Charmed",
        activitiesMatch: ["Cast", "Spread the Song"],
        statuses: ["Charmed"],
        options: {
          expiry: null,
          description: "You are Charmed by the caster and Friendly to them, and take no actions other than singing along. If any singer other than the caster is attacked, the song stops and the spell ends for everyone.",
        },
      },
    ];
  }

}
