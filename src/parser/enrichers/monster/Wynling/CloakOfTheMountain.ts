import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/** The wynling is invisible for 1 minute or until it makes an attack roll. */
export default class CloakOfTheMountain extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData {
    return { targetSelf: true, noTemplate: true };
  }

  override get effects(): IDDBEffectHint[] {
    if (!(/\bturns invisible\b/i).test(this.text)) return [];
    return [
      {
        name: "Cloak of the Mountain: Invisible",
        statuses: ["Invisible"],
        options: {
          durationSeconds: this.seconds(this.text),
          description: "Invisible, with its gear, until the duration ends or it makes an attack roll.",
        },
        daeSpecialDurations: ["1Attack"],
      },
    ];
  }

}
