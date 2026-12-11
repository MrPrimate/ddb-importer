import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration, instantDuration } from "../data/ActivityShapes";

/**
 * Mug of Friendship (Northlands Worldbook), once per dawn: enchant a drink in the flagon (Enchant
 * Drink, the charge). A creature that drinks it is Friendly to you, and you have Advantage on Charisma
 * (Persuasion) checks against it for 1 hour from then (Drunk, which applies an AC5e opt-in, as it
 * covers only that creature; without AC5e a disabled effect on the mug to enable for such a check).
 */
export default class MugOfFriendship extends DDBEnricherData {

  static ENCHANT = "Enchant Drink";

  static DRUNK = "Drunk";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: MugOfFriendship.ENCHANT,
      activationType: "action",
      activationCondition: "Enchant any potable liquid in the flagon. When a creature drinks it, use Drunk",
      overrideActivation: true,
      addItemConsume: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: { duration: instantDuration() } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(MugOfFriendship.DRUNK, {
        condition: "A creature drinks the enchanted liquid: it is Friendly to you, and stays so after the hour unless your behavior changes its attitude",
        duration: activityDuration({ units: "hour", value: "1" }),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const description = "For 1 hour, Advantage on Charisma (Persuasion) checks against the creature that drank from the Mug of Friendship.";
    return [
      {
        name: "Mug of Friendship",
        activityMatch: MugOfFriendship.DRUNK,
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange("optin; skill.per; name=Mug of Friendship; description=A Persuasion check against the creature that drank", 20, "flags.automated-conditions-5e.skill.advantage"),
        ],
        options: { transfer: false, durationSeconds: 3600, description },
      },
      {
        // dnd5e applies an activity's effects enabled, so the drinker-only fallback is a toggle on the item
        name: "Mug of Friendship",
        ac5eNever: true,
        changes: [helper.advantageSkillChange("per")],
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect for a check against that creature.` },
      },
    ];
  }

}
