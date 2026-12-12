import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { attackPatch, damagePatch, instantDuration } from "../data/ActivityShapes";

/**
 * Buckler (Grim Hollow): a +1 shield worn on the forearm that can also be used as a Martial Melee
 * weapon with the Light property, dealing 1d4 + Strength Bludgeoning damage (an equipment activity gets no automatic modifier); the strike is an attack of its
 * own on the shield. dnd5e takes the attack's proficiency from the shield (armor) proficiency, not
 * Martial weapons; its condition says so.
 */
export default class BucklerGrimHollow extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Buckler Strike", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        activationType: "action",
        activationCondition: "Used as a Martial Melee weapon with the Light property. Its attack takes the shield's proficiency, so adjust the roll by hand if your Martial weapon proficiency differs",
        targetType: "creature",
        targetCount: "1",
        rangeType: "ft",
        rangeValue: 5,
        overrideRange: true,
        data: {
          attack: attackPatch({ ability: "str", type: "melee", classification: "weapon" }),
          damage: damagePatch({
            includeBase: false,
            parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, bonus: "@mod", types: ["bludgeoning"] })],
          }),
          duration: instantDuration(),
        },
      }, { generateAttack: true }),
    ];
  }

}
