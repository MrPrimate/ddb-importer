import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave, damagePatch } from "../../data/ActivityShapes";

export default class DeflectAttackRedirectAttack extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Redirect Attack",
      targetType: "creature",
      addItemConsume: true,
      activationType: "special",
      type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
      data: {
        save: activitySave({
          ability: ["dex"],
          calculation: "wis",
        }),
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: `@scale.${this.classIdentifier("Monk")}.deflect-attacks + @abilities.dex.mod`,
              types: ["bludgeoning", "piercing", "slashing"],
            }),
          ],
        }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        flags: {
          ddbimporter: {
            skipScale: true,
          },
        },
      },
    };
  }
}
