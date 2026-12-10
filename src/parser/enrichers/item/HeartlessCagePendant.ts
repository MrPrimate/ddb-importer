import DDBEnricherData from "../data/DDBEnricherData";
import SRDSummonItem from "./SRDSummonItem";
import { itemHeal, itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Heartless Cage Pendant (The Griffon's Saddlebag: Book Two): 1d4 + 8 charges when found (12 at
 * most, set at that), none regained. A reaction and a charge kill a hostile creature you can see
 * within 30 feet that drops to 0 hit points (not one with legendary actions), barring revival by
 * spells of 5th level or lower, and give you 2d6 + 25 temporary hit points. The last charge shatters
 * it into 12 skeletons for 24 hours: the SRD summon table's entry, which this extends.
 */
export default class HeartlessCagePendant extends SRDSummonItem {

  override get additionalActivities(): IDDBAdditionalActivity[] | null {
    return [
      ...(super.additionalActivities ?? []),
      itemHeal("Claim the Soul", DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, bonus: "25", types: ["temphp"] }), {
        activationType: "reaction",
        condition: "When a hostile creature you can see within 30 feet is reduced to 0 hit points: it dies before anything can restore it or keep it from falling to 0, and can't be restored to life by a spell of 5th level or lower. A creature with legendary actions is immune. You gain the temporary hit points",
        charges: "1",
        selfTarget: true,
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "12");
  }

}
