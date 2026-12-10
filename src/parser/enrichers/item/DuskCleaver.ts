import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity, itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Dusk Cleaver (The Griffon's Saddlebag: Book Two): a +1 weapon (DDB's). Once per dusk, an action
 * swings it at magical darkness within 5 feet: an attack against AC 10, plus the level of the spell
 * that made the darkness, dispelling it on a hit (only a 60-foot cube from you of a larger area).
 * Inside the darkness, you ignore the Disadvantage of not seeing it.
 */
export default class DuskCleaver extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Cleave the Darkness", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        noeffect: true,
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "1",
        data: {
          damage: { includeBase: false, parts: [] },
          range: { value: "5", units: "ft", special: "", override: true },
          target: {
            override: true,
            affects: { count: "1", type: "space", choice: false, special: "An area of magical darkness" },
            template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
          },
          duration: instantDuration(),
        } as Partial<I5eActivity>,
      }, {
        generateAttack: true,
        generateRange: false,
        generateTarget: false,
        activationOverride: {
          type: "action",
          value: 1,
          condition: "Swing at an area of magical darkness within 5 feet: its AC is 10, plus the spell's level if a spell created it. Inside the darkness you ignore the Disadvantage of not seeing it. On a hit the darkness is dispelled, or a 60-foot cube of it from you if it is larger than 60 feet on a side",
        },
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dusk", type: "recoverAll" }]);
  }

}
