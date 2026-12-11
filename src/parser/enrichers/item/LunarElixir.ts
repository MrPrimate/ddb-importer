import DDBEnricherData from "../data/DDBEnricherData";
import SystemHelpers from "../../../lib/SystemHelpers";
import { activityDuration, feetRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Lunar Elixir (Obojima: Tales from the Tall Grass): poured out, it gives a 20-foot-radius,
 * 300-foot-high cylinder centred on the potion the moon's gravity for 8 hours: jump distances inside
 * are tripled and falling damage taken inside is halved. Pour places the cylinder (the parse targeted
 * a touched creature) as a region applying falling Resistance where dnd5e has the falling damage
 * type; the tripled jumps are by hand.
 */
export default class LunarElixir extends DDBEnricherData {

  static GRAVITY = "Lunar Elixir: Moon Gravity";

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Pour",
      overrideTarget: true,
      activationCondition: "Inside the cylinder, jump distances are tripled and falling damage is halved",
      data: {
        range: feetRange("5"),
        target: targetPatch({
          type: "",
          count: "",
          choice: false,
          special: "creature inside the cylinder",
          template: templatePatch({ count: "1", contiguous: false, stationary: true, type: "cylinder", size: "20", height: "300", units: "ft" }),
          override: true,
        }),
        duration: activityDuration({ units: "hour", value: "8" }),
        behaviors: [
          DDBEnricherData.BehaviorHelper.applyEffect({ effects: LunarElixir.GRAVITY }),
        ],
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: LunarElixir.GRAVITY,
        standalone: true,
        changes: SystemHelpers.dnd5eSupports("fallingResistance")
          ? [DDBEnricherData.ChangeHelper.damageResistanceChange("falling")]
          : [],
        options: {
          description: "Inside the cylinder, gravity is like the moon's: your jump distances are tripled and falling damage you take is halved.",
        },
      },
    ];
  }

}
