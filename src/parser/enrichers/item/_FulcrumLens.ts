import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * A Fulcrum Lens's Infuse property (Abomination Vaults): a Magic action melee attack with the lens's
 * own bonus against a creature within 5 feet, which on a hit possesses the target with the splinter of
 * Nhimbaloth's essence and moves the Attunement to it (by hand).
 */
export function fulcrumInfuseAttack(name: string, bonus: string): IDDBAdditionalActivity {
  return itemActivity(name, DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
    flatAttack: bonus,
    noeffect: true,
    data: {
      attack: { ability: "none", type: { value: "melee", classification: "weapon" } },
      range: { value: "5", units: "ft", special: "", override: true },
      duration: instantDuration(),
    } as Partial<I5eActivity>,
  }, {
    activationOverride: {
      type: "action",
      value: 1,
      condition: "Present the lens in your hand: on a hit the splinter of Nhimbaloth's essence possesses the target, which becomes attuned to the lens in your place and can't end that Attunement (a possession effect, so Protection from Evil and Good or Dispel Evil and Good stops or ends it)",
    },
    rangeOverride: { override: true, value: "5", units: "ft", special: "" },
    targetOverride: { override: true, affects: { count: "1", type: "creature", choice: false }, template: {} } as IDDBActivityBuild["targetOverride"],
  });
}
