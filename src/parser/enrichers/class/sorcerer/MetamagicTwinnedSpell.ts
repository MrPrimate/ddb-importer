import MetamagicGeneric from "./MetamagicGeneric";
import { consumptionPatch } from "../../data/ActivityShapes";

/**
 * 2014 Twinned Spell costs sorcery points equal to the spell's level (1 for a cantrip), which DDB
 * leaves out of its action. The activity spends 1 and scales a point at a time, up to a 9th level
 * spell. (The 2024 option costs a flat 1, which DDB does carry.)
 */
export default class MetamagicTwinnedSpell extends MetamagicGeneric {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "You cast a spell that targets only one creature and doesn't have a range of self",
      addItemConsume: true,
      itemConsumeTargetName: "sorcery-points",
      itemConsumeValue: 1,
      addScalingMode: "amount",
      addScalingFormula: "1",
      data: {
        consumption: consumptionPatch({ scaling: "9" }),
      },
    };
  }

}
