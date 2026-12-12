import Generic from "../Generic";
import { consumptionPatch, damagePatch } from "../../data/ActivityShapes";

export default class SearingSunburst extends Generic {

  override get activity(): IDDBActivityData | null {
    if (!this.isAction) return null;
    return {
      activationType: "action",
      itemConsumeValue: 0,
      itemConsumeTargetName: this.ddbEnricher.isClass2014("Monk") ? "Ki" : "Monk's Focus",
      addItemConsume: true,
      addScalingMode: "amount",
      addScalingFormula: "1",
      data: {
        consumption: consumptionPatch({ scaling: "4", spellSlot: true }),
        damage: damagePatch({
          parts: [
            Generic.basicDamagePart({
              customFormula: "(1 + @scaling)d6",
              types: ["radiant"],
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
            replaceActivityUses: true,
          },
        },
      },
    };
  }

}
