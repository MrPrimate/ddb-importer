import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { actionActivation, activitySave, damagePatch, feetRange, instantDuration, selfRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Mizzium Mortar (Guildmasters' Guide to Ravnica): 4 charges, 1d4 back at dawn. Molten Spray
 * spends 1 as an action for a 30-foot cone (DC 15 Dexterity, 5d4 fire, half on a success); Mizzium
 * Bombard spends 3 for a 20-foot-radius, 40-foot-high cylinder on a point within 60 feet (DC 15
 * Dexterity, 5d8 fire, half on a success). The parse found both saves but no cone, no half damage
 * on the spray, and no range or charge cost on the bombard.
 */
export default class MizziumMortar extends DDBEnricherData {

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Molten Spray",
      primaryOnly: true,
      data: {
        damage: damagePatch({ onSave: "half" }),
        range: selfRange(),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "1", contiguous: false, type: "cone", size: "30", units: "ft" }),
          override: true,
        }),
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const parts = [DDBEnricherData.basicDamagePart({ number: 5, denomination: 8, types: ["fire"] })];
    return [
      itemActivity("Mizzium Bombard", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "3",
        noTemplate: false,
        data: {
          save: activitySave({ ability: ["dex"], dc: "15" }),
          damage: damagePatch({ onSave: "half", parts }),
          duration: instantDuration(),
          range: feetRange("60"),
          target: targetPatch({
            type: "creature",
            count: "",
            choice: false,
            special: "",
            template: templatePatch({ count: "1", contiguous: false, type: "cylinder", size: "20", height: "40", units: "ft" }),
            override: true,
          }),
        },
      }, {
        generateDamage: true,
        damageParts: parts,
        activationOverride: actionActivation(),
      }),
    ];
  }

}
