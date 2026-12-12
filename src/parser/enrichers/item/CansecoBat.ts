import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { attackPatch, damagePatch, feetRange, instantDuration } from "../data/ActivityShapes";

/**
 * Canseco Bat (Obojima: Tales from the Tall Grass): a +1 warhammer. Once per dawn, when a hostile
 * creature misses you with a ranged spell attack while you wield it, your Reaction redirects the
 * attack at another creature you can see within 30 feet, rolling with the bat's attack bonus: an
 * attack activity with no damage of its own (the spell's effects follow a hit), spending the bat's
 * dawn use, which the parse gave no activity. A melee roll at 30 feet, so an AC5e reach of 30 feet
 * for that activity.
 */
export default class CansecoBat extends DDBEnricherData {

  static REDIRECT = "Redirect Spell";

  // the parse reads the redirected "ranged spell attack" as the bat's own attack type
  override get activity(): IDDBActivityData {
    return { data: { attack: attackPatch({ type: "melee", classification: "weapon" }) } as Partial<I5eActivity> };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(CansecoBat.REDIRECT, DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        activationType: "reaction",
        activationCondition: "A hostile creature misses you with a ranged spell attack while you wield the bat: the new attack roll uses the bat's attack bonus, and the spell's effects apply to the new target on a hit",
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "1",
        targetType: "creature",
        targetCount: "1",
        data: {
          // the bat's own melee roll (a ranged one would take ranged-only bonuses such as Archery),
          // with AC5e's reach check widened to 30 feet below
          attack: attackPatch({ type: "melee", classification: "weapon" }),
          damage: damagePatch({ includeBase: false, parts: [] }),
          range: feetRange("30"),
          duration: instantDuration(),
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Canseco Bat: Redirect Reach",
        ac5eOnly: true,
        options: {
          transfer: true,
          description: "Redirect Spell's attack reaches a creature within 30 feet.",
        },
        // only AC5e's melee out-of-range check reads a reach (dnd5e has none)
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(`reach=30; activity.name === '${CansecoBat.REDIRECT}'`, 20, "flags.automated-conditions-5e.range"),
        ],
      },
    ];
  }

}
