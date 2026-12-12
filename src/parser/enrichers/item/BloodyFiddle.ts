import DDBEnricherData from "../data/DDBEnricherData";
import { itemHeal, itemProperty } from "./_ItemActivities";
import { damagePatch, feetRange, instantDuration } from "../data/ActivityShapes";

/**
 * Bloody Fiddle: the Sanguine Curse deals 1 Slashing damage the first time you play the fiddle
 * after a Long Rest, 2 once you have used Song of Stirred Blood, and that damage ignores
 * Resistance. DDB carries both amounts as one activity's damage parts, so each is its own activity.
 * Song of Stirred Blood (The Crooked Moon Part One) spends the fiddle's use, regained at dusk: up to
 * six creatures within 30 feet gain 1d10 + your Proficiency Bonus Temporary Hit Points, plus a
 * Bardic Inspiration die added by hand.
 */
export default class BloodyFiddle extends DDBEnricherData {

  static FIRST_PLAY = "The first time you play the fiddle after a Long Rest";

  static curseDamage(amount: number): I5eDamagePart[] {
    return [DDBEnricherData.basicDamagePart({ customFormula: `${amount}`, types: ["slashing"] })];
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Sanguine Curse",
      targetType: "self",
      rangeSelf: true,
      activationType: "special",
      activationCondition: BloodyFiddle.FIRST_PLAY,
      noConsumeTargets: true,
      noTemplate: true,
      data: {
        damage: damagePatch({ parts: BloodyFiddle.curseDamage(1) }),
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemHeal("Song of Stirred Blood", DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, bonus: "@prof", types: ["temphp"] }), {
        activationType: "action",
        condition: "Up to six creatures of your choice within 30 feet of you; you can expend and roll a Bardic Inspiration die to add it to the total",
        targetCount: "6",
        range: feetRange("30"),
        charges: "1",
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      }),
      itemProperty("Sanguine Curse (After Song)", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        selfTarget: true,
        condition: `${BloodyFiddle.FIRST_PLAY}, once you have used Song of Stirred Blood`,
        damageParts: BloodyFiddle.curseDamage(2),
        noeffect: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return DDBEnricherData.ignoreDamageReductionEffect("Bloody Fiddle: Sanguine Curse", "slashing", {
      immunity: false,
      conditions: this.selfIdentifierFilter,
    });
  }

}
