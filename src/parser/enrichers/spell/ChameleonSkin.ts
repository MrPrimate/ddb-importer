import DDBEnricherData from "../data/DDBEnricherData";

/**
 * One touched creature, plus one per slot level above 1st. The marker carries the bonus action
 * Hide and the Perception disadvantage after a turn without moving, which depends on the observer
 * (creatures that rely on sight) and on movement, so neither is automated.
 */
export default class ChameleonSkin extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: {
          override: true,
          affects: { count: "@item.level", type: "creature", choice: false, special: "One creature you touch, plus one per slot level above 1st" },
          template: {},
        },
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Chameleon Skin",
        options: {
          description: "You can take the Hide action as a bonus action on each of your turns, even when only lightly obscured. If you did not move during your last turn, creatures that rely on sight have disadvantage on Wisdom (Perception) checks to see you.",
        },
      },
    ];
  }

}
