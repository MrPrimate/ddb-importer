import DDBEnricherData from "../data/DDBEnricherData";
import { srdCreatureKey } from "../../companions/types/SRDItemSummonTable";

/**
 * The cast can animate up to four trees as grove guardians with the awakened tree's statistics,
 * which Awaken already summons from the SRD; the summon is optional at use. The fog, undergrowth
 * and extra spell effects are placed by hand.
 */
export default class DruidGrove extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SUMMON;
  }

  override get summonsFunction(): ((data: ICompanionData) => Promise<ICompanionResult>) | null {
    return DDBImporter.lib.DDBSummonsInterface.getAwaken;
  }

  override get generateSummons(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      type: DDBEnricherData.ACTIVITY_TYPES.SUMMON,
      noTemplate: true,
      profileKeys: [
        { count: "4", name: srdCreatureKey("Awakened Tree", this.is2014) },
      ],
      summons: {
        match: {
          proficiency: false,
          attacks: false,
          saves: false,
          disposition: true,
        },
        bonuses: {
          ac: "",
          hp: "",
          attackDamage: "",
          saveDamage: "",
          healing: "",
        },
      },
    };
  }

}
