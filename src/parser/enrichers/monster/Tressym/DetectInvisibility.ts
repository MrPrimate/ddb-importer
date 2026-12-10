import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/** Magical invisibility fails to hide anything from the tressym within the printed range. */
export default class DetectInvisibility extends _MonsterFeatureSupport {

  get feet(): number | null {
    const match = (/\bWithin (\d+) feet of [^.]+?, magical invisibility fails to conceal anything\b/i).exec(this.text);
    return match ? Number(match[1]) : null;
  }

  override get effects(): IDDBEffectHint[] {
    const feet = this.feet;
    if (!feet) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Detect Invisibility",
        options: {
          transfer: true,
          description: `Sees magically invisible creatures and objects within ${feet} feet.`,
        },
        changes: [
          C.unsignedAddChange(`;See Invisibility (${feet}ft)`, 1, "system.attributes.senses.special"),
        ],
        tokenChanges: C.detectionModeChanges("seeInvisibility", feet),
      },
    ];
  }

}
