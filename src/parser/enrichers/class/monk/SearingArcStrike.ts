import DDBEnricherData from "../../data/DDBEnricherData";
import type DDBClassFeatureEnricher from "../../DDBClassFeatureEnricher";
import { castSpellPatch, consumptionPatch } from "../../data/ActivityShapes";

export default class SearingArcStrike extends DDBEnricherData<DDBClassFeatureEnricher> {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.CAST;
  }

  override get activity(): IDDBActivityData {
    return {
      addSpellUuid: "Burning Hands",
      addItemConsume: true,
      itemConsumeTargetName: this.ddbEnricher.isClass2014("Monk") ? "Ki" : "Monk's Focus",
      itemConsumeValue: 2,
      addScalingMode: "amount",
      addScalingFormula: "1",
      data: {
        spell: castSpellPatch({ spellbook: true }),
        consumption: consumptionPatch({ scaling: `@classes.${this.classIdentifier("Monk")}.levels`, spellSlot: true }),
      },
    };
  }
}
