import DDBEnricherData from "../data/DDBEnricherData";
import { selfRange } from "../data/ActivityShapes";

/**
 * Skyglider Shield (The Griffon's Saddlebag: Book Two): resistance to poison damage while holding it.
 * 3 charges back at dawn (DDB's): when you fall, your reaction and a charge spread wyvern wings (Wyvern
 * Wings): you fall 10 feet a round with a 30-foot flying speed to glide, take no falling damage, can't
 * Dash, and climb at 3 feet of movement per foot. The wings fold when you land, or at the end of a
 * turn in which you flew less than 15 feet.
 */
export default class SkygliderShield extends DDBEnricherData {

  static WINGS = "Wyvern Wings";

  override get activity(): IDDBActivityData {
    return {
      name: SkygliderShield.WINGS,
      activationType: "reaction",
      activationCondition: "You fall while holding the shield",
      targetType: "self",
      noTemplate: true,
      data: {
        range: selfRange(),
        duration: { value: "", units: "spec", special: "Until you land, or the end of a turn in which you didn't fly at least 15 feet", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Skyglider Shield",
        changes: [helper.addChange("poison", 20, "system.traits.dr.value")],
        options: { transfer: true, durationSeconds: null, expiry: null, description: "Resistance to poison damage while holding the shield." },
      },
      {
        name: "Skyglider Shield: Wyvern Wings",
        activityMatch: SkygliderShield.WINGS,
        // the speed "can't be increased in any way": a late override wins over other fly changes
        changes: [helper.overrideChange("30", 100, "system.attributes.movement.speeds.fly")],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "You fall at 10 feet per round and can glide with a flying speed of 30 feet, taking no falling damage when you land. You can't Dash while flying this way, the speed can't be increased, and climbing costs 3 feet of movement per foot. The wings fold when you land, or at the end of a turn in which you didn't fly at least 15 feet.",
        },
      },
    ];
  }

}
