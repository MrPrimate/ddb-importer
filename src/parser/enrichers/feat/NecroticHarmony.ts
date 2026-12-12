import DDBEnricherData from "../data/DDBEnricherData";
import { consumptionPatch, damagePatch, rangePatch } from "../data/ActivityShapes";

/**
 * Grim Hollow Shadowsteel Master, the "Necrotic Harmony" DDB action: 1d4 Necrotic per level of the
 * slot spent on the triggering spell. The feat cannot see that slot, so the activity scales with no
 * cost and the player picks the slot level in the usage dialog.
 */
export default class NecroticHarmony extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "Holding your Shadowsteel Focus, a spell you cast hits a target or it fails the save: one such target",
      targetType: "creature",
      data: {
        range: rangePatch({ units: "spec", value: null, special: "A target of your spell" }),
        consumption: consumptionPatch({ scaling: "9" }),
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              number: 1,
              denomination: 4,
              types: ["necrotic"],
              scalingMode: "whole",
              scalingNumber: 1,
            }),
          ],
        }),
      },
    };
  }

}
