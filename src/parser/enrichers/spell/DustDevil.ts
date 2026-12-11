import DDBEnricherData from "../data/DDBEnricherData";
import { area } from "./_SpellRegions";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activationPatch, activitySave, rangePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * A 5-foot cube of air that damages a creature ending its turn within 5 feet of it, so the area is
 * the cube plus 5 feet on every side: a fixed 15-foot cube. Moving the dust devil with a Bonus
 * Action means dragging the area by hand; its 10-foot debris cloud is not modelled.
 * Only a turn ending in the area fires the save, since entering does nothing in the rules, and
 * nothing branches on the printing. It fires for any creature, the caster included, as the spell
 * says ("Any creature"); the 10-foot push on a failed save is left to the table.
 */
export default class DustDevil extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: area("cube", "15"),
        behaviors: [
          DDBEnricherData.BehaviorHelper.activity({
            events: ["tokenTurnEnd"],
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
          condition: "Ends its turn within 5 feet of the dust devil",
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
            DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, type: "bludgeoning", scalingMode: "whole", scalingNumber: 1 }),
          ],
          onSave: "half",
        },
        overrides: {
          data: {
            range: rangePatch({ units: "spec", override: true }),
          },
        },
      }),
    ];
  }

}
