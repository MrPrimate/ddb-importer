import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import JarlpactRing from "./_JarlpactRing";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Ring of the Cragtop Jarl (Northlands Worldbook): weapon attacks that deal Bludgeoning damage score
 * a Critical Hit on a 19 or 20 (AC5e lowers the threshold, never raising a lower one). Bones of the
 * Mountain is DDB's False Life cast (1 charge); Mountain Strike (1 charge) pushes a creature you deal
 * Bludgeoning damage to 10 feet, by hand.
 */
export default class RingOfTheCragtopJarl extends JarlpactRing {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Mountain Strike", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        charges: "1",
        condition: "You deal Bludgeoning damage to a creature with a melee or ranged attack: push it 10 feet",
        range: { value: null, units: "spec", special: "The creature you damaged" },
        noeffect: true,
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      }),
    ];
  }

  override get ringEffects(): IDDBEffectHint[] {
    return [{
      name: "Ring of the Cragtop Jarl",
      ac5eChanges: [
        DDBEnricherData.ChangeHelper.ac5eChange(
          // dnd5e classifies an Unarmed Strike as a weapon attack, which the ring does not cover
          "set=min(baseValue, 19); (actionType.mwak || actionType.rwak) && itemType === 'weapon' && item.identifier !== 'unarmed-strike' && damageTypes.bludgeoning",
          20,
          "flags.automated-conditions-5e.attack.criticalThreshold",
        ),
      ],
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: "When you attack with a weapon that deals Bludgeoning damage, you score a Critical Hit on a natural 19 or 20.",
      },
    }];
  }

}
