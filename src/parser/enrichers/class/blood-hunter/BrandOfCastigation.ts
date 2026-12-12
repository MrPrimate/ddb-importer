import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch } from "../../data/ActivityShapes";

export default class BrandOfCastigation extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Brand Damage",
      targetType: "creature",
      targetCount: 1,
      activationType: "special",
      activationCondition: "A creature branded by your Crimson Rite weapon damages you",
      allowCritical: false,
      addItemConsume: true,
      data: {
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: "@abilities.int.mod",
              types: ["psychic"],
            }),
          ],
        }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      uses: this._getUsesWithSpent({
        type: "class",
        name: "Brand of Castigation",
        max: "1",
        period: "sr",
      }),
    };
  }

}
