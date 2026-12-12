import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { attackPatch, damagePatch, instantDuration, specialActivation, specialRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Keg of Alchemist's Fire (Spelljammer: Adventures in Space): lobbed at a creature or object (an
 * improvised ranged attack, as Alchemist's Doom), 6d6 fire on a hit, and the target is ablaze, taking
 * the damage again every round (a creature at the start of each of its turns) until the fire is out:
 * each action to smother it reduces the damage by 2d6, three put it out. The throw spends the keg (its
 * quantity) and applies Ablaze; the repeats are a second damage activity with no cost (the smothered
 * dice are taken off by hand).
 */
export default class KegOfAlchemistsFire extends DDBEnricherData {

  static get FIRE(): I5eDamagePart {
    return DDBEnricherData.basicDamagePart({ number: 6, denomination: 6, type: "fire" });
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
      name: "Throw Keg",
      activationType: "action",
      activationCondition: "Lob the keg at a creature or object as an improvised weapon: on a hit it is ablaze",
      addItemConsume: true,
      targetType: "creatureOrObject",
      targetCount: 1,
      noTemplate: true,
      data: {
        range: specialRange("Lobbed"),
        duration: instantDuration(),
        attack: attackPatch({ ability: "dex", type: "ranged", classification: "weapon" }),
        damage: damagePatch({ includeBase: false, parts: [KegOfAlchemistsFire.FIRE] }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const condition = "Every round the target is ablaze (a creature at the start of each of its turns), 2d6 less for each smothering action taken";
    return [
      itemActivity("Ablaze (Start of Turn)", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationCondition: condition,
        noeffect: true,
        data: {
          duration: instantDuration(),
          damage: damagePatch({ includeBase: false, parts: [KegOfAlchemistsFire.FIRE] }),
        },
      }, {
        activationOverride: specialActivation(condition),
        rangeOverride: specialRange("The burning target"),
        targetOverride: targetPatch({
          type: "creatureOrObject",
          count: "1",
          choice: false,
          template: templatePatch(),
          override: true,
        }),
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Keg of Alchemist's Fire: Ablaze",
      activityMatch: "Throw Keg",
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "Ablaze: [[/damage 6d6 fire]] every round (a creature at the start of each of its turns). A creature within reach can use an action to smother the flames, reducing the damage by 2d6; three such actions put the fire out.",
      },
    }];
  }

}
