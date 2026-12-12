import DDBEnricherData from "../data/DDBEnricherData";
import { weaponRestrictions } from "../data/ActivityShapes";

/**
 * LotR Gleam of Wrath, the bonus action half: the melee weapon you are wielding sheds dim sunlight
 * and deals radiant damage instead of its own type until the start of your next turn. Only the
 * chosen weapon changes, so this enchants it, overriding its damage type; the light is left to the
 * table, as its radius is the weapon's reach. The critical hit extra die is DDB's other action,
 * kept as a description.
 */
export default class GleamOfWrathDimLight extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      // the id DDB's matching action gave the activity before this enricher, kept for re-imports
      id: "utilityGOWDLfNe0",
      name: "Gleam of Wrath (Dim Light)",
      activationType: "bonus",
      data: {
        restrictions: weaponRestrictions({ categories: ["simpleM", "martialM"], allowMagical: true }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        type: "enchant",
        name: "Gleam of Wrath",
        activityMatch: "Gleam of Wrath (Dim Light)",
        options: {
          expiry: "turnStart",
          description: "This weapon sheds dim sunlight to its reach and deals radiant damage instead of its normal type.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("{} [Gleam of Wrath]", 20, "name"),
          DDBEnricherData.ChangeHelper.overrideChange("radiant", 20, "system.damage.base.types"),
        ],
      },
    ];
  }

}
