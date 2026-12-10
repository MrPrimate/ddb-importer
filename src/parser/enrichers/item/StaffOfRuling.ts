import DDBEnricherData from "../data/DDBEnricherData";
import SRDSummonItem from "./SRDSummonItem";
import { itemFeature, itemProperty } from "./_ItemActivities";

/**
 * Staff of Ruling (Quests from the Infinite Staircase): a quarterstaff that, as an action while held,
 * produces one of three effects, each once per dawn on its own use, kept spent across a re-import
 * (rebuilt: additional activities replace a weapon's parsed saves). Orb of Lightning: a Small orb
 * within 60 feet, held by concentration and moved 20 feet as a bonus action; when concentration ends
 * or a creature enters or starts its turn in its space it detonates in a 20-foot sphere (Orb
 * Detonation, free, placed where it bursts), a DC 15 Dexterity save for 6d6 lightning (half on a
 * success), 2d6 more for each of your turns it survives, to 10d6 (added by hand).
 * Staff to Snake: the staff becomes a giant poisonous snake within 10 feet under your control (the SRD
 * summon table's entry, which this extends). Thunderclap: creatures of your choice within 30 feet make a
 * DC 15 Constitution save or are Deafened and Frightened until the end of your next turn.
 */
export default class StaffOfRuling extends SRDSummonItem {

  static ORB = "Orb of Lightning";

  static DETONATE = "Orb Detonation";

  static THUNDER = "Thunderclap";

  static dawnUse: { max: string; period: TLimitedUsePeriod } = { max: "1", period: "dawn" };

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  /** The parse gave the staff's attack the thunderclap's turn. */
  override get activity(): IDDBActivityData {
    return { primaryOnly: true, data: { duration: { value: "", units: "inst", special: "", override: true } } };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const summons = (super.additionalActivities ?? []).map((summon): IDDBAdditionalActivity => ({
      ...summon,
      overrides: {
        ...summon.overrides,
        addActivityConsume: true,
        activationCondition: "Throw the staff to an unoccupied space within 10 feet; it acts after you, and reverts when you speak the command word again as a bonus action or it drops to 0 hit points",
        data: {
          ...summon.overrides?.data,
          uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll", formula: "" }] },
          duration: { value: "", units: "spec", special: "Until it reverts to staff form", override: true },
        } as Partial<I5eActivity>,
      },
    }));
    const orb = itemFeature(StaffOfRuling.ORB, {
      activationType: "action",
      condition: "A Small orb in an unoccupied space you can see; move it up to 20 feet as a bonus action. It detonates when your concentration ends or a creature enters or starts its turn in its space",
      period: "dawn",
      range: { value: "60", units: "ft" },
      duration: { value: "", units: "spec", special: "Until it detonates (concentration)" },
    });
    // held by concentration "as if concentrating on a spell"
    foundry.utils.setProperty(orb, "overrides.data.duration.concentration", true);
    foundry.utils.setProperty(orb, "build.targetOverride", {
      override: true,
      affects: { count: "1", type: "space", choice: false },
      template: { type: "" },
    });
    return [
      // the orb moves before it detonates, so the blast is its own free activity aimed where it bursts
      orb,
      itemProperty(StaffOfRuling.DETONATE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["dex"], formula: "15" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 6, denomination: 6, type: "lightning" })],
        onSave: "half",
        condition: "The orb detonates: add 2d6 for each of your turns it lasted without detonating, to 10d6; end your concentration on the orb",
        template: { type: "sphere", size: "20", count: "1" },
        range: { value: null, units: "spec" },
        data: { duration: { value: "", units: "inst", special: "", override: true } as I5eActivity["duration"] },
      }),
      ...summons,
      itemProperty(StaffOfRuling.THUNDER, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], formula: "15" },
        activationType: "action",
        condition: "Each creature of your choice in the sphere centered on you",
        template: { type: "radius", size: "30" },
        range: { value: null, units: "self" },
        uses: StaffOfRuling.dawnUse,
        data: {
          target: { affects: { type: "creature", choice: true } },
          duration: { value: "", units: "spec", special: "Until the end of your next turn", override: true },
        } as Partial<I5eActivity>,
      }),
    ];
  }

  /** Each effect's dawn use is the only record of it: DDB tracks none for the staff. */
  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Staff of Ruling: Thunderclap",
      activityMatch: StaffOfRuling.THUNDER,
      statuses: ["Deafened", "Frightened"],
      options: { transfer: false, expiry: "sourceEnd" },
    }];
  }

}
