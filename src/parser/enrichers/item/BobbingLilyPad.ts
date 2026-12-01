import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Bobbing Lily Pad (The Wild Beyond the Witchlight): a vehicle with walking, flying and swimming
 * speeds of 20 feet that can hover, carrying up to 300 pounds (half speed up to twice that). Like
 * DDB's Ornithopter of Flying, riding it is a transfer effect on the item, disabled until you ride,
 * setting your walking, flying and swimming speeds to its 20 feet (your speed bonuses and multipliers
 * neutralised), with hover; the parsed description utility stays.
 */
export default class BobbingLilyPad extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Bobbing Lily Pad: Riding",
        options: {
          transfer: true,
          // an imported pad is equipped and attuned; this is for while you ride it
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "Enable this effect while riding the lily pad: it moves at 20 feet walking, flying or swimming (not underwater), and it can hover, whatever your own speed bonuses. Over 300 pounds it moves at half speed.",
        },
        changes: [
          // the pad carries you: its speeds, not yours, after other speed effects
          helper.overrideChange("20", 50, "system.attributes.movement.speeds.walk"),
          helper.overrideChange("20", 50, "system.attributes.movement.speeds.fly"),
          helper.overrideChange("20", 50, "system.attributes.movement.speeds.swim"),
          // dnd5e adds the movement bonus and multiplier after these; the rider's own (Longstrider,
          // Haste) don't move the pad
          helper.overrideChange("0", 50, "system.attributes.movement.bonus"),
          helper.overrideChange("1", 50, "system.attributes.movement.multiplier"),
          helper.overrideChange("true", 20, "system.attributes.movement.hover"),
        ],
      },
    ];
  }

}
