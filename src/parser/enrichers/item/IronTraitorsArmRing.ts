import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck } from "./_ItemActivities";
import { wornMeleeAttack } from "./_NorthlandsItems";

/**
 * Iron Traitor's Arm Ring (Northlands Worldbook), once per dawn: a Utilize action melee attack at a
 * Huge or smaller creature within 5 feet, with your Strength or Dexterity modifier plus your
 * Proficiency Bonus (one Coil activity per ability, as the wearer picks). On a hit the ring coils
 * around the target's arm and the magic items it holds or wears stop working (Coiled) until you
 * release it as a Bonus Action. A DC 20 Strength (Athletics) check removes it; a creature that fails
 * can't try again for 24 hours.
 */
export default class IronTraitorsArmRing extends DDBEnricherData {

  static COILS = ["Coil (Strength)", "Coil (Dexterity)"];

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const condition = "A Huge or smaller creature within 5 feet of you: on a hit the ring coils around its arm";
    const coil = (name: string, ability: T5eAbility) => {
      const attack = wornMeleeAttack(name, { ability, condition, activationType: "action", charges: "1" });
      // the coil applies the Coiled effect, unlike the helper's plain attacks
      if (attack.overrides) attack.overrides.noeffect = false;
      return attack;
    };
    return [
      coil(IronTraitorsArmRing.COILS[0], "str"),
      coil(IronTraitorsArmRing.COILS[1], "dex"),
      itemCheck("Remove the Arm Ring", {
        ability: "str",
        skill: "ath",
        dc: "20",
        condition: "A creature that can touch the arm ring, the wearer included: on a failure that creature's further attempts automatically fail for 24 hours",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Iron Traitor's Arm Ring: Coiled",
      activitiesMatch: IronTraitorsArmRing.COILS,
      options: {
        transfer: false,
        durationSeconds: null,
        description: "The arm ring coils around this creature's arm: the magical properties of magic items it holds or wears cease to function until the ring's owner releases it with a Bonus Action, or the ring is removed with a DC 20 Strength (Athletics) check.",
      },
    }];
  }

}
