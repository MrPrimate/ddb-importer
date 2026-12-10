import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Pariah's Shield (Guildmasters' Guide to Ravnica): +1 AC for every two allies within 5 feet of
 * you, up to +3, on top of the shield's own bonus. When a creature you can see within 5 feet takes
 * damage, your reaction takes that damage instead, as force damage.
 *
 * AC5e counts the allies around the bearer when an attack is rolled against them (its modifyAC,
 * with the bearer as the attack's opponent): checkNearby skips incapacitated and hidden tokens by
 * default, so it counts them all and takes away the dead ones. Without AC5e the three steps ship as disabled
 * toggles, one per ally band, to enable one at a time. The reaction is a utility: the damage is moved by hand.
 */
export default class PariahsShield extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Take the Damage",
      activationType: "reaction",
      overrideActivation: true,
      activationCondition: "A creature you can see within 5 feet of you takes damage: you take it instead, and its type becomes force",
      data: {
        range: { value: "5", units: "ft", special: "", override: true },
        target: { override: true, affects: { type: "creature", count: "1", choice: false, special: "" }, template: {} },
        duration: instantDuration(),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const bands = ["2 or 3 allies", "4 or 5 allies", "6 or more allies"];
    const toggles: IDDBEffectHint[] = [1, 2, 3].map((bonus) => ({
      name: `Pariah's Shield: +${bonus} AC`,
      ac5eNever: true,
      changes: [helper.unsignedAddChange(`${bonus}`, 20, "system.attributes.ac.bonus")],
      options: {
        transfer: true,
        disabled: true,
        durationSeconds: null,
        expiry: null,
        description: `Enable while ${bands[bonus - 1]} are within 5 feet of you, with the other two Pariah's Shield toggles off.`,
      },
    }));
    return [
      {
        name: "Pariah's Shield: Allies",
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange(
            "bonus=Math.min(3, Math.floor((checkNearby(opponentId, 'ally', 5, {count: true, includeIncapacitated: true, includeHidden: true}) - checkNearby(opponentId, 'ally', 5, {count: true, includeIncapacitated: 'only', includeHidden: true, hasStatuses: ['dead']})) / 2))",
            20,
            "flags.automated-conditions-5e.modifyAC",
          ),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "+1 AC for every two allies within 5 feet of you, up to +3.",
        },
      },
      ...toggles,
    ];
  }

}
