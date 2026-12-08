import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * The tabaxi's Feline Agility: "When the tabaxi moves on its turn in combat, it can double its speed
 * until the end of the turn ... can't use it again until it moves 0 feet on one of its turns". A self
 * utility applying the doubled speed until the end of the turn; the recharge on a turn without
 * movement is left in the activation condition, as the species trait does. The 2024 cat's fall
 * trait of the same name is passive and keeps what the parser made.
 */
export default class FelineAgility extends _MonsterFeatureSupport {

  get doublesSpeed(): boolean {
    return (/\bcan double (?:its|his|her|their) speed until the end of the turn\b/i).test(this.text);
  }

  override get type(): IDDBActivityType | null {
    return this.doublesSpeed ? DDBEnricherData.ACTIVITY_TYPES.UTILITY : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.doublesSpeed) return null;
    return {
      targetSelf: true,
      noTemplate: true,
      activationType: "special",
      activationCondition: "When it moves on its turn in combat; usable again after a turn in which it moves 0 feet",
    };
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.doublesSpeed) return [];
    return [
      {
        name: this.key,
        options: {
          expiry: "turnEnd",
          description: "Speed is doubled until the end of the turn.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.movementMultiplierChange("2", 30),
        ],
      },
    ];
  }

}
