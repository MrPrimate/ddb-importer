import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { activitySave, limitedUses } from "../../data/ActivityShapes";

/**
 * The 2014 cleric Turn Undead: a Wisdom save against a Wisdom save DC for each undead within
 * 30 feet, once per short or long rest. A failed save turns the creature for 1 minute; the effect
 * stops its reactions through midi-qol or AC5e, and its end on taking damage is the GM's.
 */
export default class ChannelDivinityTurnUndead extends _MonsterFeatureSupport {

  get radius(): string | null {
    return (/\beach undead\b[^.]*?\bwithin (\d+) feet\b[^.]*?\bWisdom saving throw\b/i).exec(this.text)?.[1] ?? null;
  }

  get applies(): boolean {
    return this.radius !== null;
  }

  get oncePerRest(): boolean {
    return (/\bonce after each short or long rest\b/i).test(this.text);
  }

  override get type(): IDDBActivityType | null {
    return this.applies ? _MonsterFeatureSupport.ACTIVITY_TYPES.SAVE : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.applies) return null;
    return {
      addItemConsume: this.oncePerRest,
      rangeSelf: true,
      overrideTarget: true,
      data: {
        save: activitySave({ ability: ["wis"], calculation: "wis" }),
        target: {
          ..._MonsterFeatureSupport.targetWith({ type: "creature" }, { type: "radius", size: this.radius ?? "30" }),
          affects: { type: "creature", count: "", choice: true, special: "Undead" },
        },
      },
    };
  }

  override get override(): IDDBOverrideData | null {
    if (!this.oncePerRest) return null;
    return { uses: limitedUses({ max: "1", period: "sr" }) };
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.applies) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Turned",
        midiChanges: [C.midiNoReactionsChange()],
        ac5eChanges: [C.ac5eNoReactionsChange()],
        options: {
          durationSeconds: 60,
          description: "The turned creature must spend its turns moving as far from the caster as it can and can't willingly move within 30 feet of the caster. It can't take reactions, and for its action it can use only the Dash action or try to escape an effect that prevents it from moving (Dodge if there is nowhere to move). Ends after 1 minute or when the creature takes any damage.",
        },
      },
    ];
  }

}
