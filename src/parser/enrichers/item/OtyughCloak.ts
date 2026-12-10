import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Otyugh Cloak (The Griffon's Saddlebag: Book One): a Magic action sends simple messages or images to a
 * creature within 60 feet that understands a language (Telepathic Message), another has the 3-foot
 * tendril do a simple task within 5 feet (Tendril Task), and a Bonus Action lets you see through its
 * eyes with Darkvision 60 feet (Tendril Sight).
 */
export default class OtyughCloak extends DDBEnricherData {

  static SIGHT = "Tendril Sight";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Telepathic Message",
      activationType: "action",
      activationCondition: "A creature you can see that can understand a language receives simple messages or images. It can't respond",
      overrideActivation: true,
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      overrideTarget: true,
      data: {
        range: { value: "60", units: "ft", special: "", override: true },
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Tendril Task", {
        activationType: "action",
        condition: "The tendril performs a simple task, such as manipulating an object, opening an unlocked door or container, stowing or retrieving an item, or pouring out a vial. It can't attack, activate magic items or carry more than 10 pounds",
        range: { value: "5", units: "ft" },
      }),
      itemFeature(OtyughCloak.SIGHT, {
        activationType: "bonus",
        condition: "Close your eyes while wearing the hood and see through the tendril's eyes, controlling it as you do",
        duration: { value: "", units: "spec", special: "Until you reopen your eyes or lower the hood" },
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Otyugh Cloak: Tendril Sight",
      activityMatch: OtyughCloak.SIGHT,
      changes: [DDBEnricherData.ChangeHelper.upgradeChange(60, 20, "system.attributes.senses.ranges.darkvision")],
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "Seeing through the tendril's eyes: Darkvision with a range of 60 feet.",
      },
    }];
  }

}
