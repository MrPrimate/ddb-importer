import { optinSkillAdvantage, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import CrookedMoonPotion from "./_CrookedMoonPotion";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Sight of Sin (The Crooked Moon Part One): for 10 minutes the effect of Detect Magic (DDB's cast,
 * no Concentration) and Advantage on Wisdom (Insight) checks to discern hidden motives or
 * deception: an AC5e opt-in, or without AC5e a plain Advantage applied with the drink. With
 * Heightened Potency, DDB's See Invisibility cast too. The casts spend nothing once the potion is
 * drunk (DDB's each spent a potion).
 */
export default class SightOfSin extends CrookedMoonPotion {

  get drinkDuration(): { value: string; units: string } {
    return { value: "10", units: "minute" };
  }

  override get effects(): IDDBEffectHint[] {
    return optinSkillAdvantage(
      "Sight of Sin",
      "ins",
      "Insight check to discern hidden motives or deception",
      "For 10 minutes, Advantage on Wisdom (Insight) checks to discern hidden motives or deception.",
    ).map((effect) => ({
      ...effect,
      activityMatch: "Drink",
      options: { ...effect.options, transfer: false, disabled: false, durationSeconds: 600, expiry: null },
    }));
  }

  override async cleanup(): Promise<void> {
    await super.cleanup();
    setItemCastUses(this.data, { unlimited: ["Detect Magic", "See Invisibility"] });
    setItemCastDetails(this.data, {
      "Detect Magic": {
        ignoreProperties: ["concentration"],
        activation: { type: "special", value: null, condition: "Part of drinking the potion" },
        duration: durationPatch({ units: "minute", value: "10", special: "" }),
      },
      "See Invisibility": {
        activation: { type: "special", value: null, condition: "Heightened Potency only: part of drinking the potion, for its 10 minutes" },
        duration: durationPatch({ units: "minute", value: "10", special: "" }),
      },
    });
  }

}
