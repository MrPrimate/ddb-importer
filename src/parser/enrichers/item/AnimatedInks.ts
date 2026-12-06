import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";

/**
 * Animated Inks (The Pugilist Class; the rarity records by NAME_HINTS): drinking it puts a tattoo of a
 * creature type of your choice on your skin. A Magic action animates it for 10 minutes as a creature of
 * that type up to the rarity's Challenge Rating (Uncommon 1, Rare 3, Very Rare 7): a CR summon, Friendly
 * and acting right after you; the creature is fixed when you drink it, so the summon's picker says to
 * choose the same one each time. It can't be animated again for 3 days, restored by hand. The spent potion
 * stays at quantity 0 so the tattoo remains; losing Attunement ends it.
 */
export default class AnimatedInks extends DDBEnricherData {

  static RARITY_CR: Record<string, string> = { "Uncommon": "1", "Rare": "3", "Very Rare": "7" };

  get maxCR(): string {
    const rarity = (/\(([^)]+)\)\s*$/).exec(this.ddbParser?.originalName ?? this.data.name)?.[1] ?? "";
    return AnimatedInks.RARITY_CR[rarity] ?? "1";
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      activationCondition: `Think of a type of creature (Challenge Rating ${this.maxCR} or lower): it appears as a tattoo on your skin`,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: { value: "", units: "spec", special: "Until you end or lose Attunement to the potion", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Animate Tattoo", DDBEnricherData.ACTIVITY_TYPES.SUMMON, {
        noConsumeTargets: false,
        addActivityConsume: true,
        data: {
          uses: { spent: 0, max: "1", recovery: [] },
          duration: { value: "10", units: "minute", special: "", override: true },
          summon: { mode: "cr", prompt: true },
          match: { disposition: true },
          profiles: [{ name: "", count: "1", cr: this.maxCR }],
        } as Partial<I5eActivity>,
      }, {
        generateSummon: true,
        activationOverride: {
          type: "action",
          value: 1,
          condition: `Magic action: the tattoo moves off your body as a creature of the chosen type up to Challenge Rating ${this.maxCR}, returning as a tattoo after 10 minutes or at 0 Hit Points. Pick the creature you chose when you drank the potion each time. Usable again once 3 days have passed (restore the use by hand)`,
        },
        rangeOverride: { override: true, value: "60", units: "ft", special: "" },
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true, trackingEffect: false };
  }

}
