import DDBEnricherData from "../data/DDBEnricherData";
import SRDSummonItem from "./SRDSummonItem";
import { summonBonuses } from "../data/ActivityShapes";

/**
 * Bracers of the Iron Octopus (The Griffon's Saddlebag: Book Two): +5 to ability checks and saving
 * throws to resist and escape being grappled (AC5e opt-ins; without AC5e a disabled effect on
 * Athletics and Acrobatics checks). An action turns them into a giant octopus under your control,
 * the SRD summon table's entry, which this extends: the octopus is a construct instead of a beast
 * and has +2 AC. A bonus action turns it back.
 */
export default class BracersOfTheIronOctopus extends SRDSummonItem {

  override get summons(): IDDBSummonsData {
    const summons = super.summons;
    return { ...summons, bonuses: summonBonuses({ ...summons.bonuses, ac: "2" }) };
  }

  override get activity(): IDDBActivityData | null {
    const activity = super.activity;
    if (!activity) return null;
    return {
      ...activity,
      data: { ...activity.data, creatureTypes: ["construct"] },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const description = "+5 bonus to ability checks and saving throws to resist and escape being grappled.";
    return [
      {
        name: "Bracers of the Iron Octopus: Grapple Escape",
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange("bonus=5; optin; name=Iron Octopus; description=Saving throw to resist being grappled", 20, "flags.automated-conditions-5e.save.bonus"),
          helper.ac5eChange("bonus=5; optin; name=Iron Octopus; description=Check to resist or escape a grapple; skill.acr || skill.ath", 20, "flags.automated-conditions-5e.check.bonus"),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      {
        name: "Bracers of the Iron Octopus: Grapple Escape",
        ac5eNever: true,
        changes: [
          helper.unsignedAddChange("5", 20, "system.skills.ath.roll.bonus"),
          helper.unsignedAddChange("5", 20, "system.skills.acr.roll.bonus"),
        ],
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect for a check to escape a grapple.` },
      },
    ];
  }

}
