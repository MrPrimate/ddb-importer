import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Demonskin (Obojima: Tales from the Tall Grass): for 1 minute, +2 AC, Resistance to Cold, Fire and
 * Lightning damage and to Bludgeoning, Piercing and Slashing damage from nonmagical attacks, and your
 * creature type is Fiend (Demon). The parse had no effect.
 */
export default class Demonskin extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "minute", value: "1" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Demonskin",
        changes: [
          helper.unsignedAddChange("+2", 20, "system.attributes.ac.bonus"),
          ...["cold", "fire", "lightning", "bludgeoning", "piercing", "slashing"].map((type) => helper.damageResistanceChange(type)),
          // dnd5e applies the bypass to the physical types only
          helper.unsignedAddChange("mgc", 20, "system.traits.dr.bypasses"),
          helper.overrideChange("fiend", 20, "system.details.type.value"),
          helper.overrideChange("Demon", 20, "system.details.type.subtype"),
        ],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "+2 AC; Resistance to Cold, Fire and Lightning damage and to Bludgeoning, Piercing and Slashing damage from nonmagical attacks; your creature type is Fiend (Demon).",
        },
      },
    ];
  }

}
