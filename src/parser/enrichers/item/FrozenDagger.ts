import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, offMidiHitPath } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Frozen Dagger (The Griffon's Saddlebag: Book One): a dagger dealing Cold damage (DDB's damage type).
 * Rolling a 20 on an attack roll with it forces a DC 12 Constitution save (Frozen in Place): Paralyzed
 * until the end of the target's next turn on a failure, otherwise its Speed is halved until then
 * unless it is immune to Paralyzed (Chilled, a utility of its own: dnd5e's onSave applies an effect
 * on a success as well as a failure).
 */
export default class FrozenDagger extends WeaponProperties {

  static FROZEN = "Frozen in Place";

  static CHILLED = "Chilled";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      offMidiHitPath(itemProperty(FrozenDagger.FROZEN, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "You roll a 20 on the d20 for an attack roll with the dagger. On a success, use Chilled unless the target is immune to Paralyzed",
        save: { ability: ["con"], formula: "12" },
        range: { value: null, units: "spec", special: "The creature hit" },
        data: { duration: instantDuration() },
      })),
      offMidiHitPath(itemProperty(FrozenDagger.CHILLED, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        condition: "The target succeeds on the save against Frozen in Place and isn't immune to Paralyzed: its Speed is halved until the end of its next turn",
        range: { value: null, units: "spec", special: "The creature hit" },
        data: { duration: { value: "", units: "spec", special: "Until the end of the target's next turn", override: true } },
      })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return [
      {
        name: "Frozen Dagger: Frozen",
        activityMatch: FrozenDagger.FROZEN,
        statuses: ["Paralyzed"],
        options: { transfer: false, expiry: "targetEnd", durationSeconds: 6, description: "Paralyzed until the end of your next turn." },
      },
      {
        name: "Frozen Dagger: Chilled",
        activityMatch: FrozenDagger.CHILLED,
        changes: [DDBEnricherData.ChangeHelper.movementMultiplierChange(0.5)],
        options: { transfer: false, expiry: "targetEnd", durationSeconds: 6, description: "Your Speed is halved until the end of your next turn." },
      },
    ];
  }

}
