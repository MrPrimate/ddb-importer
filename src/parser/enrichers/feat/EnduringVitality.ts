import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Crooked Moon Death Defier, the "Enduring Vitality" DDB action: an effect that would kill you
 * outright without death saves, or drop you to 0 hit points without damage, instead leaves you at
 * hit points equal to your level. As for Relentless Endurance it is a heal from 0 on that trigger,
 * spending DDB's once per long rest use.
 */
export default class EnduringVitality extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      // the id DDB's matching action gave the activity before this enricher, kept for re-imports
      id: "utilityEndVifNe1",
      activationType: "special",
      activationCondition: "An effect would kill you outright without Death Saving Throws, or reduce you to 0 Hit Points without dealing damage; you are instead at Hit Points equal to your level",
      targetType: "self",
      rangeSelf: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({
          customFormula: "@details.level",
          types: ["healing"],
        }),
      },
    };
  }

}
