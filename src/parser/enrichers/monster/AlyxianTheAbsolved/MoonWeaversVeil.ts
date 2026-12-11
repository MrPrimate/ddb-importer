import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/** Alyxian is invisible until the end of his next turn. */
export default class MoonWeaversVeil extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData {
    return { targetSelf: true, noTemplate: true };
  }

  override get effects(): IDDBEffectHint[] {
    if (!(/\bbecomes invisible until the end of (?:his|her|its|their) next turn\b/i).test(this.text)) return [];
    return [
      {
        name: "Moon Weaver's Veil: Invisible",
        statuses: ["Invisible"],
        options: { expiry: "targetEnd" },
      },
    ];
  }

}
