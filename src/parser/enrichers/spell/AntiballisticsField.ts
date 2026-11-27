import DDBEnricherData from "../data/DDBEnricherData";
import { castPlacer, emanation } from "./_SpellRegions";

/**
 * The 40-foot emanation follows the caster. A creature inside it is a target that ranged weapon
 * projectiles must pass through, so its effect gives ranged weapon attacks against it Disadvantage
 * (AC5e). A ranged weapon used for an attack inside the emanation malfunctions and the attack is
 * lost, and hits that pass through deal half damage: neither has a key, so both are left to the
 * table, as are attacks whose projectiles cross the area between two creatures outside it.
 */
export default class AntiballisticsField extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return castPlacer([
      DDBEnricherData.BehaviorHelper.applyEffect({ effects: "Antiballistics Field" }),
    ], { target: emanation("40") });
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Antiballistics Field",
        standalone: true,
        // held only while inside: the region removes it on exit, so it carries no expiry of its own
        options: {
          expiry: null,
          durationSeconds: null,
          description: "Ranged weapon attacks against you have Disadvantage and deal only half damage on a hit. A Ranged weapon you use for an attack malfunctions and the attack is lost; it can't attack again until a creature takes the Utilize action to fix it.",
        },
        // AC5e reads dnd5e's getActionType, which reports a thrown melee weapon as rwak; midi reads
        // the activity's own actionType, so under midi a thrown melee weapon keeps its mwak
        midiChanges: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "flags.midi-qol.grants.disadvantage.attack.rwak"),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("actionType.rwak", 20, "flags.automated-conditions-5e.grants.attack.disadvantage"),
        ],
      },
    ];
  }

}
