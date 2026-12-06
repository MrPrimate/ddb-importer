import DDBEnricherData from "../data/DDBEnricherData";
import IgnoreDamageReduction from "./IgnoreDamageReduction";
import { itemActivity, itemFeature } from "./_ItemActivities";

/**
 * Gauntlets of Eldritch Ferocity (The Griffon's Saddlebag: Book Two): eldritch blast damage dice
 * treat a 1 as a 2 (AC5e's min2 on the spell's damage; by hand without it). Casting it, you can
 * create an extra beam and make one more attack; a 1 or 2 on that beam's attack roll deals you 3d12
 * necrotic damage that ignores resistance and immunity (the backlash, on yourself; the ignore rules
 * are Ignore Damage Reduction's, which this extends), and your hit point maximum drops by the
 * necrotic damage taken until you finish a short or long rest (a "maximum" damage part: enter the
 * necrotic damage as its situational bonus; dnd5e restores it on a long rest, a short rest by hand).
 */
export default class GauntletsOfEldritchFerocity extends IgnoreDamageReduction {

  static BACKLASH = "Extra Beam Backlash";
  static MAXIMUM = "Backlash: Hit Point Maximum";

  override get activity(): IDDBActivityData {
    return {
      name: GauntletsOfEldritchFerocity.BACKLASH,
      activationType: "special",
      activationCondition: "You roll a 1 or 2 on the extra beam's attack roll: this damage ignores resistance and immunity, and if it reduces you to 0 hit points, you die. Then reduce your hit point maximum by the necrotic damage taken",
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "self",
      data: {
        range: { value: null, units: "self", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Extra Beam", {
        condition: "Whenever you cast eldritch blast: create one additional beam and make one extra attack with it. On a 1 or 2 on its attack roll, roll the Extra Beam Backlash",
      }),
      itemActivity(GauntletsOfEldritchFerocity.MAXIMUM, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        data: {
          damage: { parts: [DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["maximum"] })] },
          duration: { value: "", units: "spec", special: "Until you finish a short or long rest", override: true },
        },
      }, {
        activationOverride: { type: "special", value: null, condition: "After the backlash: enter the necrotic damage you took as the situational bonus. A long rest restores it; restore it by hand after a short rest" },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      ...super.effects,
      {
        name: "Gauntlets of Eldritch Ferocity",
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("modifier=min2; item.identifier === 'eldritch-blast'", 20, "flags.automated-conditions-5e.damage.modifier"),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "When you hit with eldritch blast and roll damage, you can treat any 1 on a damage die as a 2.",
        },
      },
    ];
  }

}
