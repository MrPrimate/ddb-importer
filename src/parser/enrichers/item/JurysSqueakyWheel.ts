import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Jury's Squeaky Wheel (Frontiers of Eberron: Quickstone): as a Bonus Action you give Temporary
 * Hit Points equal to your level to the Humanoid you can see within 60 feet with the fewest Hit
 * Points (your choice among ties). DDB's parse was an empty utility.
 */
export default class JurysSqueakyWheel extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Squeak",
      targetType: "creature",
      activationCondition: "The Humanoid you can see within range with the fewest Hit Points (your choice among ties)",
      overrideActivation: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({ customFormula: "@details.level", types: ["temphp"] }),
        target: {
          override: true,
          affects: { count: "1", type: "creature", choice: false, special: "The Humanoid with the fewest Hit Points" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
      } as Partial<I5eActivity>,
    };
  }

}
