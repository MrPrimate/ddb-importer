import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Nightstalker's Mask (The Griffon's Saddlebag: Book Two): 3 charges, 1d3 back at dusk (DDB's). When
 * you take the Hide action, a charge makes you and what you carry invisible until the end of your
 * next turn, ending early if you attack or cast a spell (Shadow Veil). A hit while invisible this way
 * deals an extra 1d10 psychic (Nightmare Strike). DDB's primary damage, spending the charge on the
 * extra damage, is replaced.
 */
export default class NightstalkersMask extends DDBEnricherData {

  static VEIL = "Shadow Veil";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(NightstalkersMask.VEIL, {
        condition: "You take the Hide action while wearing the mask",
        charges: "1",
        duration: { value: "", units: "spec", special: "Until the end of your next turn, or until you attack or cast a spell" },
        effects: true,
      }),
      itemProperty("Nightmare Strike", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, types: ["psychic"] })],
        condition: "You hit a creature with an attack while invisible from the mask's Shadow Veil",
        range: { value: null, units: "spec", special: "The creature hit" },
        noeffect: true,
        data: { duration: instantDuration() },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Nightstalker's Mask: Shadow Veil",
        activityMatch: NightstalkersMask.VEIL,
        statuses: ["Invisible"],
        // with DAE and midi-qol it also ends after an attack or a spell (DAE alone leaves them to midi)
        daeSpecialDurations: ["1Attack", "1Spell"],
        options: {
          transfer: false,
          expiry: "sourceEnd",
          description: "Invisible, with anything you wear or carry, until the end of your next turn. It ends early after you attack or cast a spell (remove it by hand unless DAE and Midi-QOL are active); a hit while invisible this way deals an extra 1d10 psychic damage (Nightmare Strike).",
        },
      },
    ];
  }

}
