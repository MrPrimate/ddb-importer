import DDBEnricherData from "../data/DDBEnricherData";
import { artifactStage, itemCast, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Wreath of the Prism, a Vestige of Divergence (Explorer's Guide to Wildemount; Dormant, Awakened,
 * Exalted, the unsuffixed record carrying the exalted text). Darkvision (DDB's), and when you hit
 * or grapple a beast, dragon or monstrosity of challenge rating 5 or lower (10 awakened, 15
 * exalted), you can cast dominate monster on it (save DC 13, 15, 17); charming a second creature
 * ends the first spell, and a creature that saves is immune to the wreath for 24 hours.
 */
export default class WreathOfThePrism extends DDBEnricherData {

  static SPELL = "Dominate Monster";

  get stage(): number {
    return artifactStage(this.ddbParser?.originalName ?? this.name);
  }

  // the parser's utility took its 24 hours and one creature from the immunity sentence
  override get activity(): IDDBActivityData {
    return {
      activationCondition: "A creature that succeeds on the wreath's save is immune to its power for 24 hours",
      noTemplate: true,
      targetSelf: true,
      rangeSelf: true,
      data: {
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (shippedItemSpellNames(this).includes(WreathOfThePrism.SPELL)) return [];
    return [itemCast(WreathOfThePrism.SPELL, { dc: [13, 15, 17][this.stage] })];
  }

  override async cleanup(): Promise<void> {
    const cr = [5, 10, 15][this.stage];
    setItemCastDetails(this.data as { system?: { activities?: Record<string, I5eActivity> } }, {
      [WreathOfThePrism.SPELL]: {
        dc: [13, 15, 17][this.stage],
        activation: {
          type: "special",
          value: null,
          condition: `When you hit or grapple a beast, dragon, or monstrosity of challenge rating ${cr} or lower. Charming a second creature ends the first spell; a creature that succeeds is immune to the wreath for 24 hours`,
        },
      },
    });
  }

}
