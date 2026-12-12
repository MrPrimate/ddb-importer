import DDBEnricherData from "../data/DDBEnricherData";
import { area } from "./_SpellRegions";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activationPatch, activitySave, damagePatch, rangePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * A 30-foot-radius, 5-foot-deep swirl of water centred on a point within range: a fixed cylinder,
 * not an emanation, which would attach to the token that cast it.
 * The area is difficult terrain, and the region fires the save only on turn start, because the
 * spell harms a creature that starts its turn there and entering does nothing. It fires for any
 * creature, the caster included. Nothing branches on the printing. A failed save deals the damage,
 * which the spell never scales; the 10-foot pull toward the centre is left to the table.
 */
export default class Maelstrom extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: area("cylinder", "30", { height: "5" }),
        behaviors: [
          DDBEnricherData.BehaviorHelper.difficultTerrain(),
          DDBEnricherData.BehaviorHelper.activity({
            events: ["tokenTurnStart"],
            activityName: "Ongoing Save",
          }),
        ],
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Ongoing Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activationPatch({
          type: "special",
          condition: "Starts its turn in the area",
        }),
        target: targetPatch({
          type: "creature",
          count: "1",
          template: templatePatch(),
          override: true,
        }),
        build: {
          generateSave: true,
          saveOverride: activitySave({
            ability: ["str"],
            calculation: "spellcasting",
          }),
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 6, denomination: 6, type: "bludgeoning", scalingMode: "none" }),
          ],
        },
        overrides: {
          data: {
            range: rangePatch({ units: "spec", override: true }),
            damage: damagePatch({ onSave: "none" }),
          },
        },
      }),
    ];
  }

}
