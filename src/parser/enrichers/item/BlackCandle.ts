import DDBEnricherData from "../data/DDBEnricherData";
import { escalatingCurseSave, itemFeature } from "./_ItemActivities";
import { consumptionPatch, instantDuration } from "../data/ActivityShapes";

/**
 * Black Candle (The Crooked Moon Part One).
 *
 * - Word of Flame and Darkness: a Bonus Action lighting or snuffing the candle, Dim Light in a
 *   30-foot radius (a light effect on the bearer's token).
 * - Witchlight and Cursed Candle: casting a level 1 or 2 spell without a slot is by hand; the
 *   Constitution save that follows deals 2d6 Fire times the spell level (the scaling picks the level).
 *   Its DC starts at 0 and rises by 2 after each save, at most once per Long Rest: each save spends
 *   a use of the activity, which can be left unspent when the DC has already risen since the rest.
 *   A disabled effect gives the Necrotic Vulnerability from DC 10, to enable by hand.
 */
export default class BlackCandle extends DDBEnricherData {

  static LIGHT = "Word of Flame and Darkness";

  static WITCHLIGHT = "Witchlight";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(BlackCandle.LIGHT, {
        activationType: "bonus",
        condition: "Speak the command word within 60 feet of the candle to light or extinguish it",
        effects: true,
      }),
      escalatingCurseSave(BlackCandle.WITCHLIGHT, {
        ability: "con",
        step: 2,
        spendOnSave: true,
        condition: "You cast a level 1 or 2 spell without expending a spell slot while in the candle's light (not that spell again this way for 24 hours): pick the spell's level as the scaling. The DC rises at most once per Long Rest",
        // one 2d6 roll multiplied by the spell's level, not more dice
        damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "(2d6) * @scaling", types: ["fire"], scalingMode: "none" })],
        noeffect: true,
        data: {
          duration: instantDuration(),
          consumption: consumptionPatch({ scaling: "2" }),
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Black Candle: Light",
        activityMatch: BlackCandle.LIGHT,
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "The candle's pale gray flame sheds Dim Light in a 30-foot radius.",
        },
        changes: [
          helper.upgradeChange("30", 20, "token.light.dim"),
          helper.overrideChange("#b8b8b8", 20, "token.light.color"),
          helper.overrideChange("0.3", 20, "token.light.alpha"),
          helper.overrideChange("torch", 20, "token.light.animation.type"),
          helper.overrideChange("1", 20, "token.light.animation.speed"),
        ],
      },
      {
        name: "Cursed Candle: Necrotic Vulnerability",
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "Vulnerability to Necrotic damage once the Witchlight save DC is 10 or higher. Enable this effect then.",
        },
        changes: [helper.damageVulnerabilityChange("necrotic")],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
