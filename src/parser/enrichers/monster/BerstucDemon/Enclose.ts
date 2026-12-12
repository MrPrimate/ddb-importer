import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { creatureTarget, selfRange, selfTarget, specialActivation, touchRange } from "../../data/ActivityShapes";

/**
 * Enclose: the action takes no save. It moves a creature the berstuc is grappling into its growth,
 * blinded and restrained until it is expelled, so the action is a utility applying Enclosed. The
 * parser read the poison dice and the berstuc's own Constitution save into that action; the dice
 * land at the start of each of the berstuc's turns, and the save is the berstuc's, made when it
 * takes 30 or more damage in a turn from the enclosed creature. Ending the grapple, total cover, the
 * expelled creature landing prone and escaping after the berstuc dies are by hand.
 */
export default class Enclose extends _MonsterFeatureSupport {

  get poisonParts(): I5eDamagePart[] {
    const sentence = this.sentences(this.text).find((text) => (/\bat the start of each of (?:its|the [\w -]+?['’]s) turns\b/i).test(text));
    return sentence ? this.damageTokens(sentence).map((token) => token.part) : [];
  }

  override get type(): IDDBActivityType | null {
    return _MonsterFeatureSupport.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Enclose",
      removeDamageParts: true,
      noTemplate: true,
      data: {
        target: creatureTarget("1"),
        range: touchRange(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const save = this.save();
    return [
      ...(this.poisonParts.length > 0
        ? [this.extra("Enclosed Damage", "ddbEncloseDamage", "damage", {
          generateDamage: true,
          damageParts: this.poisonParts,
          activationOverride: specialActivation("Start of each of the berstuc's turns, to the enclosed creature"),
        })]
        : []),
      ...(save
        ? [this.extra("Growth Bursts", "ddbEncloseBursts", "save", {
          generateSave: true,
          saveOverride: save,
          activationOverride: specialActivation(
            "End of a turn in which the berstuc took 30 or more damage from the enclosed creature. On a failure the creature is expelled, prone, within 5 feet of the berstuc",
          ),
          targetOverride: selfTarget(),
          rangeOverride: selfRange(),
        })]
        : []),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Enclosed",
        statuses: ["Blinded", "Restrained"],
        activityMatch: "Enclose",
        options: {
          description: "The grapple ends (remove Grappled). Enclosed in the berstuc's growth: total cover from attacks and other effects outside the berstuc, and poison damage at the start of each of the berstuc's turns, until expelled.",
        },
      },
    ];
  }

}
