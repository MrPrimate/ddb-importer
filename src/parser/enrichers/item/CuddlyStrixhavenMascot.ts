import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";

/**
 * Cuddly Strixhaven Mascot (Strixhaven: A Curriculum of Chaos): pressed to you as an action it stays
 * attached for an hour. Fight Off Fear: Advantage on a save to avoid or end the frightened condition
 * while it is on your person, decided before the roll, not again until a long rest once a save so
 * helped succeeds (the item's long rest use; with AC5e, an opt-in on the save, offered only while
 * the mascot has its use left and spending nothing, since only a success spends it). DDB's
 * restricted modifier built nothing.
 */
export default class CuddlyStrixhavenMascot extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Attach",
      activationCondition: "Pressed to your arm, shoulder or leg, it stays until removed with an action",
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Fight Off Fear", {
        condition: "Before a save to avoid or end the frightened condition: Advantage; spend the use only if the save succeeds",
        charges: "1",
      }),
    ];
  }

  /** DDB's live record has the long rest use (the capture none); Fight Off Fear spends it. */
  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "lr", type: "recoverAll", formula: "" }]);
  }

  override get effects(): IDDBEffectHint[] {
    const name = "Fight Off Fear";
    const helper = DDBEnricherData.ChangeHelper;
    // this copy's own use: a second mascot with a use left must not offer a spent one's opt-in
    const hasUse = "rollingActor.items.some((i) => i.id === originItem.id && i.uses.value > 0)";
    return [{
      name,
      ac5eOnly: true,
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: "Advantage on a saving throw to avoid or end the frightened condition. Track the once-per-long-rest use with the Fight Off Fear activity.",
      },
      ac5eChanges: [
        helper.ac5eChange(
          // a save that would frighten you, or one to end it while you are frightened
          `optin; (riderStatuses.frightened || rollingActor.statuses.frightened) && ${hasUse}; name=${name}; description=A save to avoid or end the frightened condition`,
          20,
          "flags.automated-conditions-5e.save.advantage",
        ),
      ],
    }];
  }

}
