import DDBEnricherData from "../data/DDBEnricherData";
import { renameRestrictedAttacks } from "./_RestrictedAttacks";

/**
 * Mage Mashers (The Pugilist Class): DDB's +2. Against a creature that can cast at least one spell a hit
 * deals an extra 1d6 force, so that attack keeps the weapon's damage. A Concentrating creature damaged
 * by the weapon has Disadvantage on the save to keep Concentration: an effect on both attacks.
 */
export default class MageMashers extends DDBEnricherData {

  static SPELLCASTERS = "Against Spellcasters";

  override get activity(): IDDBActivityData {
    return { additionalDamageIncludeBase: true };
  }

  // any hit can break Concentration, so the rider rides both attacks; AC5e removes it after one save
  override get effects(): IDDBEffectHint[] {
    const options = {
      transfer: false,
      durationSeconds: 6,
      expiry: "sourceEnd" as const,
    };
    return [
      {
        name: "Mage Mashers: Disrupted",
        activityTypesMatch: [DDBEnricherData.ACTIVITY_TYPES.ATTACK],
        ac5eOnly: true,
        ac5eChanges: [DDBEnricherData.ChangeHelper.ac5eChange("usesCount=1; 1", 20, "flags.automated-conditions-5e.concentration.disadvantage")],
        options: { ...options, description: "Disadvantage on the saving throw to maintain Concentration against the Mage Mashers' damage." },
      },
      {
        name: "Mage Mashers: Disrupted",
        activityTypesMatch: [DDBEnricherData.ACTIVITY_TYPES.ATTACK],
        ac5eNever: true,
        changes: [DDBEnricherData.ChangeHelper.concentrationRollModeChange(DDBEnricherData.ChangeHelper.DISADVANTAGE)],
        options: { ...options, description: "Disadvantage on the saving throw to maintain Concentration against the Mage Mashers' damage. Remove this effect after that save." },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => renameRestrictedAttacks(enricher.data, () => MageMashers.SPELLCASTERS),
    };
  }

}
