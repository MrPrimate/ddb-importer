import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Noggenfogger Elixir (World of Warcraft): drinking it rolls a d6 for one of three effects, each an
 * effect on the drink's card to apply by the roll: a skeletal appearance without needing to breathe
 * (1d4 hours), the Reduce effect of Enlarge/Reduce without Concentration (1d4 hours; its size and
 * Strength penalties by hand), or a slowed fall with no falling damage (10 minutes).
 */
export default class NoggenfoggerElixir extends DDBEnricherData {

  static DRINK = "Drink";

  override get activity(): IDDBActivityData {
    return {
      name: NoggenfoggerElixir.DRINK,
      data: {
        roll: { prompt: false, visible: true, formula: "1d6", name: "Effect (1-2 Skeletal, 3-4 Reduce, 5-6 Slow Fall)" },
        duration: specialDuration("1d4 hours (1-4) or 10 minutes (5-6)"),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const effect = (name: string, durationSeconds: number | null, description: string): IDDBEffectHint => ({
      name: `Noggenfogger Elixir: ${name}`,
      activityMatch: NoggenfoggerElixir.DRINK,
      options: { transfer: false, durationSeconds, expiry: null, description },
    });
    return [
      effect("Skeletal (1-2)", null, "A skeletal appearance for 1d4 hours, during which you don't need to breathe (and gain no Exhaustion for not breathing)."),
      effect("Reduce (3-4)", null, "The Reduce effect of the Enlarge/Reduce spell for 1d4 hours, no Concentration required: one size smaller, Disadvantage on Strength checks and saves, and weapon attacks deal 1d4 less damage (minimum 1)."),
      effect("Slow Fall (5-6)", 600, "Your rate of descent while falling slows to 60 feet per round, and you take no damage from falling."),
    ];
  }

}
