import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * A reaction wrapping one creature within 30 feet that is targeted by an attack in mist, giving it
 * Half Cover until the start of the veil keeper's next turn.
 */
export default class ObscuringMist extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData {
    return { noTemplate: true, targetType: "creature", targetCount: "1" };
  }

  override get effects(): IDDBEffectHint[] {
    if (!(/\bhalf cover\b/i).test(this.text)) return [];
    return [
      {
        name: "Obscuring Mist: Half Cover",
        statuses: ["coverHalf"],
        options: {
          expiry: "sourceStart",
          description: "Half Cover from illusory mist until the start of the veil keeper's next turn.",
        },
      },
    ];
  }

}
