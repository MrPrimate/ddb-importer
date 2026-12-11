import { activityDuration } from "../../data/ActivityShapes";
import Invisibility from "../Generic/Invisibility";

/**
 * The star lancer turns invisible until it attacks or casts a spell, or its concentration ends
 * "as if concentrating on a spell". The activity carries that concentration natively, so a single
 * Invisible effect serves with or without midi-qol (the generic splits on midi-qol being installed
 * and its effect automation being on, which can leave neither), and taking an action that is not an
 * attack or spell does not end it. The rider it also hides is given the effect by hand.
 */
export default class InvisibilityCloak extends Invisibility {

  override get activity(): IDDBActivityData {
    return {
      ...super.activity,
      data: {
        duration: activityDuration({ units: "spec", special: "Until it attacks or casts a spell", concentration: true }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Invisibility",
        statuses: ["Invisible"],
        daeStackable: "noneName",
        daeSpecialDurations: ["1Attack", "1Spell"],
      },
    ];
  }

}
