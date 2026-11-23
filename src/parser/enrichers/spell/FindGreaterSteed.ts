import DDBEnricherData from "../data/DDBEnricherData";
import { srdCreatureKey } from "../../companions/types/SRDItemSummonTable";

/**
 * As the 2014 Find Steed: the mount is one of the six named stat blocks (the Peryton from the
 * Monster Manual, the rest SRD) and becomes a celestial, fey or fiend. Raising an Intelligence of
 * 5 or lower to 6 is left to the table.
 */
export default class FindGreaterSteed extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SUMMON;
  }

  override get summonsFunction(): ((data: ICompanionData) => Promise<ICompanionResult>) | null {
    return DDBImporter.lib.DDBSummonsInterface.getFindGreaterSteed;
  }

  override get generateSummons(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Summon Steed",
      type: DDBEnricherData.ACTIVITY_TYPES.SUMMON,
      noTemplate: true,
      profileKeys: ["Griffon", "Pegasus", "Peryton", "Dire Wolf", "Rhinoceros", "Saber-Toothed Tiger"]
        .map((creature) => ({ count: "1", name: srdCreatureKey(creature, true) })),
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
      data: {
        creatureTypes: ["celestial", "fey", "fiend"],
      },
    };
  }

}
