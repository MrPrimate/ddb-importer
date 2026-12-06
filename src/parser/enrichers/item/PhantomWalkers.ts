import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck } from "./_ItemActivities";

/**
 * Phantom Walkers (The Griffon's Saddlebag: Book Two): checks to track you by your footprints have
 * their DC raised by 5. Once per dawn a bonus action leaves no footprints for 1 minute while false
 * ones lead off in random directions, lasting 8 hours and up to 300 feet (Phantom Trail, DDB's
 * utility); a DC 13 Intelligence (Arcana) check shows they are magical (Spot the False Trail).
 */
export default class PhantomWalkers extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Phantom Trail",
      activationCondition: "While wearing the boots: no footprints for 1 minute, while similar false footprints lead in random directions for up to 300 feet and last 8 hours",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemCheck("Spot the False Trail", {
        ability: "int",
        skill: "arc",
        dc: "13",
        condition: "A creature examining the false footprints learns they are magical on a success",
      }),
    ];
  }

}
