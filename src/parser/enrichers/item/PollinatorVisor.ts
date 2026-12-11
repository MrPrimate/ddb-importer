import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, optinSkillAdvantage, setItemCastDetails } from "./_ItemActivities";
import { actionActivation, instantDuration, selfRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Pollinator Visor (The Griffon's Saddlebag: Book Two): an action raises or lowers the mask (DDB's
 * utility, renamed). Over your eyes it gives Advantage on Wisdom (Perception) checks that rely on
 * sight and smell (an opt-in), and a charge and an action cast animal messenger (DDB's cast) on a
 * Tiny insect. 3 charges, 1d3 back at dawn (DDB's).
 * Beekeeper's Commitment, while attuned to three items with that property: all charges return at
 * dawn (restore them by hand), and the insect can instead follow the recipient and bring you up to
 * 25 words after a trigger phrase (Bug).
 */
export default class PollinatorVisor extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Raise or Lower the Mask",
      activationType: "action",
      activationCondition: "Raise the mask to sit on top of your head, or lower it in front of your eyes. Its other properties work only while it is over your eyes",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      data: {
        range: selfRange(),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Bug", {
        activationType: "special",
        condition: "Beekeeper's Commitment (attuned to three items with it), when you cast animal messenger from the mask: the insect secretly follows the recipient instead. Give it a trigger word or phrase; once the recipient speaks it, the insect records up to 25 words (or 6 seconds of other sounds) and you hear the recording in your mind on the same plane. The spell then ends",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return optinSkillAdvantage(
      "Pollinator Visor: Insect Sight",
      "prc",
      "Perception check that relies on sight and smell",
      "While wearing the mask over your eyes, you have Advantage on Wisdom (Perception) checks that rely on sight and smell.",
    );
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Animal Messenger": {
        activation: actionActivation("While wearing the mask over your eyes: targeting a Tiny insect or similar creature within range. A flying insect covers about 25 miles per 24 hours, other insects about 12 miles"),
      },
    });
  }

}
