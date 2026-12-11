import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activationPatch, activitySave, rangePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Nothing is rolled as the spell is cast. "Cast" places DDB's 30-foot sphere, a fixed area, and
 * the region fires "Ongoing Save" when a creature moves into it or starts its turn there; the
 * default once-per-turn gate matches "for the first time on a turn". It fires for any creature,
 * the caster included, and nothing branches on the printing. DDB's Exhaustion effect rides the
 * save; the dim light that stops an affected creature benefiting from being Invisible is left to
 * the table.
 */
export default class SickeningRadiance extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      // the Exhaustion effect follows a failed Ongoing Save, not the casting that places the area
      noeffect: true,
      data: {
        behaviors: [
          DDBEnricherData.BehaviorHelper.activity({
            events: ["tokenEnter", "tokenTurnStart"],
            enterOn: "movement",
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
          condition: "Moves into the area for the first time on a turn or starts its turn there",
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
            ability: ["con"],
            calculation: "spellcasting",
          }),
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 4, denomination: 10, type: "radiant" }),
          ],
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
