import Invisibility from "../Generic/Invisibility";
import { activityDuration } from "../../data/ActivityShapes";

/**
 * The Invisibility generic with the trick's "has the Invisible condition for 10 minutes" as the
 * activity's duration, which dnd5e stamps on the effect. It is not concentration, and it ends after
 * an attack roll or damage dealt (DAE with midi-qol), not after a spell or an action;
 * ending on Incapacitated or the hat removed is by hand.
 */
export default class VanishingTrick extends Invisibility {

  get minutes(): string | null {
    const text = (foundry.utils.getProperty(this, "ddbParser.strippedHtml") as string | undefined) ?? "";
    return text.match(/\bhas the Invisible condition for (\d+) minutes?\b/i)?.[1] ?? null;
  }

  override get activity(): IDDBActivityData {
    const minutes = this.minutes;
    if (!minutes) return super.activity;
    return {
      ...super.activity,
      data: { duration: activityDuration({ units: "minute", value: minutes }) },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return super.effects.map(({ midiProperties: _midiProperties, ...effect }) => ({
      ...effect,
      daeSpecialDurations: ["1Attack", "DamageDealt"],
    }));
  }

}
