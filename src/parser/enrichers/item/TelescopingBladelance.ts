import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, offMidiHitPath } from "./_ItemActivities";
import { permanentDuration, selfEnchant } from "../data/ActivityShapes";

/**
 * Telescoping Bladelance (The Griffon's Saddlebag: Book One): a lance (DDB's record) that a Bonus Action
 * retracts into a greatsword dealing 1d10 Slashing (Retract into a Greatsword, a self-enchantment setting
 * the base item, damage type, mastery and reach, in place of DDB's Restriction attack; using it again
 * extends it). Right after a hit in greatsword form, extending it as a Bonus Action pushes a Large or
 * smaller target 5 feet (Extend and Push).
 */
export default class TelescopingBladelance extends WeaponProperties {

  static RETRACT = "Retract into a Greatsword";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      {
        init: { name: TelescopingBladelance.RETRACT, type: DDBEnricherData.ACTIVITY_TYPES.ENCHANT },
        build: { generateActivation: true, generateConsumption: false },
        overrides: {
          activationType: "bonus",
          activationCondition: "Twist the handle: the weapon is a greatsword until you extend it again (use this again)",
          noConsumeTargets: true,
          noTemplate: true,
          targetType: "self",
          allowMagical: true,
          data: {
            enchant: selfEnchant(),
            duration: permanentDuration(),
          },
        },
      },
      offMidiHitPath(itemFeature("Extend and Push", {
        activationType: "bonus",
        targetCreature: true,
        rangeSpecial: "The creature hit",
        condition: "Immediately after you hit a target with the weapon in greatsword form: extend it into a lance (end Retract into a Greatsword). A Large or smaller target is pushed 5 feet away from you",
      })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Telescoping Bladelance: Greatsword",
      type: "enchant",
      activityMatch: TelescopingBladelance.RETRACT,
      changes: [
        helper.overrideChange("{} (Greatsword)", 20, "name"),
        helper.overrideChange("Extend into a Lance", 20, "activities[enchant].name"),
        helper.overrideChange("greatsword", 20, "system.type.baseItem"),
        helper.overrideChange("graze", 20, "system.mastery"),
        helper.overrideChange("5", 20, "system.range.value"),
        helper.unsignedAddChange("-rch", 20, "system.properties"),
        helper.unsignedAddChange("-piercing", 20, "system.damage.base.types"),
        helper.unsignedAddChange("slashing", 20, "system.damage.base.types"),
      ],
      options: {
        durationSeconds: null,
        expiry: null,
        description: "Retracted, the weapon is a greatsword dealing 1d10 Slashing damage on a hit instead of 2d6.",
      },
      data: { _id: utils.namedIDStub("Telescoping Bladelance Greatsword", { prefix: "ench", postfix: "ef" }) },
    }];
  }

}
