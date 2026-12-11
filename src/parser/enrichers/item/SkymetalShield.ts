import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { activityTemplate, instantDuration, limitedUses, selfRange } from "../data/ActivityShapes";

/**
 * Skymetal Shield (Dungeons of Drakkenheim): when hit by a melee or ranged attack while wielding
 * it, a reaction absorbs the attack's residual energy (the attack still lands) and gives the shield
 * a charge, up to 5 (the regain stops at a full shield), all lost at dawn. It starts empty, and a
 * re-import keeps the count. An action spends every charge in a forceful blast: creatures within
 * 10 feet make a DC 15 Constitution save or take 1d6 force per charge, are flung 10 feet back (by
 * hand) and knocked Prone. dnd5e starts the scaling at its lowest step and a chat card's damage
 * roll reads the item after the spend, so a forced full spend would roll 1d6 for five charges; the
 * blast spends one charge per die picked instead, and the condition says to pick them all.
 */
export default class SkymetalShield extends DDBEnricherData {

  static BLAST = "Forceful Blast";

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Absorb Energy",
      activationType: "reaction",
      activationCondition: "When you are hit by a melee or ranged attack while wielding the shield; you still suffer the attack's damage and effects",
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      removeDamageParts: true,
      noConsumeTargets: false,
      addItemConsume: true,
      itemConsumeValue: "-min(1, @item.uses.spent)",
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(SkymetalShield.BLAST, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], dc: "15" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["force"], scalingMode: "whole", scalingNumber: 1 })],
        onSave: "none",
        activationType: "action",
        condition: "Expends all the shield's charges: set the scaling to the charges held (each level spends one and adds 1d6); a failed save also flings the creature 10 feet away from you",
        template: activityTemplate({ type: "radius", size: "10" }),
        range: selfRange(),
        charges: "1",
        scalingMax: "@item.uses.value",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Forceful Blast: Prone",
        activityMatch: SkymetalShield.BLAST,
        statuses: ["Prone"],
        options: { transfer: false },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      retainUseSpent: true,
      uses: limitedUses({ max: "5", spent: 5, period: "dawn", type: "loseAll" }),
    };
  }

}
