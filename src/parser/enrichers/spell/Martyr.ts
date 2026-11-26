import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The creature returns to life with Hit Points equal to the caster's current total, read from the
 * caster when the heal is rolled. The caster dropping to 0 Hit Points with two failed Death Saving
 * Throws, and the Death Save that follows, are done by hand.
 */
export default class Martyr extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Transfer Life",
      data: {
        target: {
          override: true,
          affects: { count: "1", type: "creature", choice: false, special: "A creature that died within the last minute" },
          template: {},
        },
        healing: DDBEnricherData.basicDamagePart({ customFormula: "@attributes.hp.value", types: ["healing"], scalingMode: "none" }),
        description: {
          chatFlavor: "You drop to 0 Hit Points with two failed Death Saving Throws and must immediately make a Death Saving Throw. You can't regain Hit Points until you make it.",
        },
      },
    };
  }

}
