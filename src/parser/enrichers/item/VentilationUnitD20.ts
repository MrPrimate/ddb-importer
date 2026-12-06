import DDBEnricherData from "../data/DDBEnricherData";
import { optinSaveAdvantage } from "./_ItemActivities";

/**
 * Ventilation Unit D-20 (Heliana's Guide to Monster Hunting: Part 1): Breathe Easy's Advantage on saves
 * against inhaled gases and vapours is an AC5e opt-in on saves, or a disabled effect without AC5e
 * (breathing in any environment described). DDB's Biomantic Overload (a Bonus Action, a minute, once
 * a dawn) applies an Overload effect describing its shifting Resistance, to change by hand.
 */
export default class VentilationUnitD20 extends DDBEnricherData {

  static OVERLOAD = "Biomantic Overload";

  override get activity(): IDDBActivityData {
    return {
      name: VentilationUnitD20.OVERLOAD,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      ...optinSaveAdvantage(
        "Ventilation Unit D-20: Breathe Easy",
        "A save against a harmful gas or vapour you inhale",
        "You can breathe normally in any environment, and have Advantage on saving throws against harmful gases and vapours you inhale (not contact toxins).",
      ),
      {
        name: VentilationUnitD20.OVERLOAD,
        activityMatch: VentilationUnitD20.OVERLOAD,
        options: {
          transfer: false,
          description: "Immediately after you take damage, you gain Resistance to that damage type until you take damage of another type (the GM picks among types taken together) or this ends.",
        },
      },
    ];
  }

}
