import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Base for a Soulbinder's sentient item (Flee, Mortals!): the item's curse is the DC 18 Wisdom save
 * the parser builds from the curse text, which it gives the activation, charge spend and range of
 * the item's other features. It is fixed to a save on the wearer seven days after attuning and
 * every 24 hours after, spending nothing; each failure applies a stacking -1 to Wisdom while
 * attuned, and the third lets the item possess the wearer (by hand). Subclasses add the item's own
 * features through `soulbinderActivities` and `soulbinderEffects`.
 */
export default abstract class SoulbinderItem extends DDBEnricherData {

  static CURSE = "Soulbinder Curse";

  override get activity(): IDDBActivityData {
    return {
      name: SoulbinderItem.CURSE,
      primaryOnly: true,
      activationType: "special",
      activationCondition: "Seven days after you attune to the item, then every 24 hours while attuned; on a failure apply only the Wisdom Drain for that failure (1st, 2nd or 3rd), and on the third the item possesses your body",
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      noConsumeTargets: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  /** The item's own features, beside the curse. */
  get soulbinderActivities(): IDDBAdditionalActivity[] {
    return [];
  }

  /** The item's own effects, beside the curse's. */
  get soulbinderEffects(): IDDBEffectHint[] {
    return [];
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return this.soulbinderActivities;
  }

  /**
   * One Wisdom drain per failed save. dnd5e refreshes an effect already applied from the same source
   * rather than adding it again, so each failure is its own effect.
   */
  override get effects(): IDDBEffectHint[] {
    const failures = [
      { label: "1st Failure", note: "" },
      { label: "2nd Failure", note: "" },
      { label: "3rd Failure", note: " The item now possesses your body." },
    ];
    return [
      ...failures.map(({ label, note }) => ({
        name: `Soulbinder Curse: Wisdom Drain (${label})`,
        activityMatch: SoulbinderItem.CURSE,
        options: {
          transfer: false,
          description: `Your Wisdom score is reduced by 1 for as long as you remain attuned to the item; remove this effect when the attunement ends.${note}`,
        },
        changes: [
          DDBEnricherData.ChangeHelper.addChange("-1", 1, "system.abilities.wis.value"),
        ],
      })),
      ...this.soulbinderEffects,
    ];
  }

}
