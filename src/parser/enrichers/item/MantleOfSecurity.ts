import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Mantle of Security (The Griffon's Saddlebag: Book Two): worn as a cloak you can't be frightened
 * (DDB's) or put to sleep by magic. Used as a blanket while sleeping or resting, you gain +3 to
 * passive Perception (a disabled effect to enable while it is used so), can't be unwillingly
 * targeted by dream and can't be surprised for being unconscious.
 */
export default class MantleOfSecurity extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Mantle of Security: Blanket",
        changes: [DDBEnricherData.ChangeHelper.unsignedAddChange("3", 20, "system.skills.prc.bonuses.passive")],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "Used as a blanket while sleeping or over a short or long rest: +3 to your passive Wisdom (Perception), you can't be unwillingly targeted by the dream spell, and you can't be surprised as a result of being unconscious. Keep the mantle equipped and enable this effect while you use it this way; it is not worn as a cloak then, so disable the Mantle of Security effect (its frightened immunity) and enable it again when you wear the cloak.",
        },
      },
    ];
  }

}
