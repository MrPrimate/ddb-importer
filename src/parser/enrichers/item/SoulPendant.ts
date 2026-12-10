import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { feetRange } from "../data/ActivityShapes";

/**
 * Soul Pendant (The Griffon's Saddlebag: Book Two): 3 charges, 1d3 back at dawn (DDB's). When a
 * creature you can see within 60 feet dies, your reaction and a charge trap its soul for 24 hours
 * (Trap Soul; constructs, undead and the soulless are immune); its body is under gentle repose. While
 * a soul is held you have +2 to Wisdom checks and saves (an effect on you, in place of DDB's always-on
 * +2 to Wisdom checks), and an action asks it a question as speak with dead (Question the Soul),
 * three questions releasing it. A bonus action releases it early.
 */
export default class SoulPendant extends DDBEnricherData {

  static TRAP = "Trap Soul";

  override get activity(): IDDBActivityData {
    return {
      name: SoulPendant.TRAP,
      activationType: "reaction",
      activationCondition: "A creature you can see within 60 feet of you dies (not a construct, undead or other creature without a soul): speak the command word. The soul is held for 24 hours, until you trap another, or until you release it as a bonus action",
      targetType: "self",
      noTemplate: true,
      data: {
        range: feetRange("60"),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Question the Soul", {
        activationType: "action",
        condition: "Ask the trapped soul a question telepathically, as if by speak with dead, whatever its body's form; after its third question it is released",
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Soul Pendant: Trapped Soul",
      activityMatch: SoulPendant.TRAP,
      changes: [
        helper.unsignedAddChange("2", 20, "system.abilities.wis.check.roll.bonus"),
        helper.unsignedAddChange("2", 20, "system.abilities.wis.save.roll.bonus"),
      ],
      options: {
        transfer: false,
        durationSeconds: 86400,
        description: "While a soul is trapped in the pendant you wear, you have a +2 bonus to Wisdom checks and Wisdom saving throws. Delete it when the soul is released.",
      },
    }];
  }

}
