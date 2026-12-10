import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemCheck } from "./_ItemActivities";
import { staffSpellBonusEffect } from "./_SpellcastingStaff";
import { permanentDuration } from "../data/ActivityShapes";

/**
 * Staff of Unspared Expense (Dr Dhrolin's Dictionary of Dinosaurs): DDB's +3 quarterstaff and its
 * Charisma check and save Advantage stand. The +3 also applies to spell attacks and save DCs (a
 * transfer effect). Destroy the Staff is the DC 25 Strength check that breaks the curse; the
 * hostile Tyrannosaurus rex that then comes for the party (young, adult or ancient, the DM's choice)
 * is a free summon with a blank profile per age, keeping its own disposition: the young and ancient
 * are this book's stat blocks, and the adult is the SRD Tyrannosaurus Rex, to drop in by hand. The
 * vendor curse is described.
 */
export default class StaffOfUnsparedExpense extends DDBEnricherData {

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemCheck("Destroy the Staff", {
        ability: "str",
        dc: "25",
        self: true,
        condition: "Breaks the curse on a success: a blinding flash, then a hostile young, adult or ancient Tyrannosaurus rex (DM's choice) approaches and pursues the party",
      }),
      itemActivity("Tyrannosaurus Approaches", DDBEnricherData.ACTIVITY_TYPES.SUMMON, {
        activationType: "special",
        activationCondition: "The staff is destroyed: a Tyrannosaurus rex of the DM's choice of age appears, hostile, and pursues the party",
        overrideActivation: true,
        data: {
          summon: { mode: "", prompt: true },
          profiles: ["Young Tyrannosaurus Rex", "Adult Tyrannosaurus Rex", "Ancient Tyrannosaurus Rex"].map((name) => ({ name, count: "1" })),
          // hostile to the party, so it keeps its own disposition
          match: { proficiency: false, attacks: false, saves: false, disposition: false },
          bonuses: { ac: "", hp: "", attackDamage: "", saveDamage: "", healing: "" },
          range: { value: null, units: "spec", special: "Approaching the party", override: true },
          duration: permanentDuration(),
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [staffSpellBonusEffect("Staff of Unspared Expense", 3)];
  }

}
