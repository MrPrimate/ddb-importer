import DDBEnricherData from "../data/DDBEnricherData";
import { feetRange } from "../data/ActivityShapes";

/**
 * Sash of Sorcerous Synergy (The Griffon's Saddlebag: Book Two), for a sorcerer: 5 charges, 1d4 + 1
 * back at dawn (DDB's). When an ally you can see within 60 feet casts a spell, your reaction and
 * charges equal to a known Metamagic option's sorcery point cost apply that option to the spell
 * (Shared Metamagic, scaled to the charges spent). DDB's utility targeted a 60-foot area around you.
 */
export default class SashOfSorcerousSynergy extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Shared Metamagic",
      activationType: "reaction",
      activationCondition: "An ally you can see within 60 feet casts a spell: apply one of your known Metamagic options to it. Spend charges equal to its sorcery point cost; you choose any second target it adds",
      noTemplate: true,
      targetType: "ally",
      targetCount: "1",
      // the parsed item-use target ignores addScalingMode; a rebuilt one takes it
      addItemConsume: true,
      itemConsumeValue: "1",
      addScalingMode: "amount",
      addScalingFormula: "1",
      addConsumptionScalingMax: "5",
      data: {
        range: feetRange("60"),
      } as Partial<I5eActivity>,
    };
  }

}
