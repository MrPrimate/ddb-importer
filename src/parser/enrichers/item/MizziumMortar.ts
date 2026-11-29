import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";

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
        damage: { onSave: "half" },
        range: { value: null, units: "self", special: "", override: true },
        target: {
          override: true,
          affects: { type: "creature", count: "", choice: false, special: "" },
          template: { type: "cone", size: "30", units: "ft", count: "1", contiguous: false },
        },
        duration: { value: "", units: "inst", special: "", override: true },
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
          save: { ability: ["dex"], dc: { calculation: "", formula: "15" } },
          damage: { onSave: "half", parts },
          duration: { value: "", units: "inst", special: "", override: true },
          range: { value: "60", units: "ft", special: "", override: true },
          target: {
            override: true,
            affects: { type: "creature", count: "", choice: false, special: "" },
            template: { type: "cylinder", size: "20", height: "40", units: "ft", count: "1", contiguous: false },
          },
        },
      }, {
        generateDamage: true,
        damageParts: parts,
        activationOverride: { type: "action", value: 1, condition: "" },
      }),
    ];
  }

}
