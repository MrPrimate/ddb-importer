import DDBEnricherData from "../data/DDBEnricherData";
import { selfRange } from "../data/ActivityShapes";

/**
 * Ring of the Split Mind (The Griffon's Saddlebag: Book Two), for a spellcaster: Advantage on
 * Constitution saves to maintain concentration on a single spell. Once per dawn (DDB's use), while
 * concentrating on a spell of 3rd level or lower, you can cast a second such concentration spell
 * without losing the first (Split Concentration, DDB's utility renamed): each spell takes its own
 * concentration save when you take damage, rolled in casting order, without the ring's Advantage, and
 * you are vulnerable to psychic damage while you hold both.
 */
export default class RingOfTheSplitMind extends DDBEnricherData {

  static SPLIT = "Split Concentration";

  override get activity(): IDDBActivityData {
    return {
      name: RingOfTheSplitMind.SPLIT,
      activationType: "special",
      activationCondition: "While concentrating on a spell of 3rd level or lower, before casting the second spell: cast another spell of 3rd level or lower that requires concentration without losing concentration on the first. Delete the effect when you stop concentrating on either",
      overrideActivation: true,
      targetSelf: true,
      noTemplate: true,
      data: {
        range: selfRange(),
        duration: { value: "", units: "spec", special: "While concentrating on both spells", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Ring of the Split Mind: Focused Mind",
        changes: [helper.concentrationRollModeChange(helper.ADVANTAGE)],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Advantage on Constitution saving throws to maintain concentration on a spell, while concentrating on only one spell.",
        },
      },
      {
        name: "Ring of the Split Mind: Split Concentration",
        activityMatch: RingOfTheSplitMind.SPLIT,
        changes: [
          helper.addChange("psychic", 20, "system.traits.dv.value"),
          // dnd5e otherwise ends the first spell when the second starts concentration
          helper.upgradeChange("2", 20, "system.attributes.concentration.limit"),
          // removes only the ring's own Advantage source, leaving others (War Caster) in place
          helper.subtractChange("1", 20, "system.attributes.concentration.roll.mode"),
        ],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Concentrating on two spells: vulnerable to psychic damage, and each spell makes its own concentration save when you take damage, rolled in the order you cast them (dnd5e prompts once: roll a second save by hand), without the ring's Advantage.",
        },
      },
    ];
  }

}
