import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Xanathar's Guide Second Chance: a reaction forcing a creature that hit you to reroll its attack.
 * It comes back when you roll Initiative as well as on a Short or Long Rest; dnd5e restores
 * Initiative-period uses when initiative is rolled in a combat.
 */
export default class SecondChance extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      // the id DDB's matching action gave the activity before this enricher, kept for re-imports
      id: "utilitySecChfNe0",
      name: "Second Chance",
      activationType: "reaction",
      activationCondition: "A creature you can see hits you with an attack roll; it must reroll",
    };
  }

  override get override(): IDDBOverrideData {
    return {
      uses: {
        spent: null,
        max: "1",
        recovery: [
          { period: "initiative", type: "recoverAll" },
          { period: "sr", type: "recoverAll" },
        ],
      },
      retainUseSpent: true,
    };
  }

}
