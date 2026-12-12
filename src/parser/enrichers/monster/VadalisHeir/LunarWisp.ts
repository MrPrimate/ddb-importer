import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "the target emits Dim Light in a 10-foot radius and can't benefit from the Invisible condition
 * until the end of the heir's next turn": the parser reads the radius as an area on the attack, so
 * the template is dropped and the hit applies a token light effect instead, with an Invisible
 * condition immunity for the lost benefit (as Buzzing Bee).
 */
export default class LunarWisp extends _MonsterFeatureSupport {

  get lightRadius(): string | null {
    return this.text.match(/\bthe target emits Dim Light in a (\d+)-foot radius\b/i)?.[1] ?? null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.lightRadius) return null;
    return { noTemplate: true };
  }

  get deniesInvisible(): boolean {
    return (/\bcan't benefit from the Invisible condition\b/i).test(this.text.replace(/’/g, "'"));
  }

  override get effects(): IDDBEffectHint[] {
    const radius = this.lightRadius;
    if (!radius) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: `${this.key}: Dim Light`,
        activityTypesMatch: ["attack"],
        options: {
          expiry: "sourceEnd",
          description: `Sheds Dim Light in a ${radius}-foot radius${this.deniesInvisible ? " and can't benefit from the Invisible condition" : ""}.`,
        },
        changes: [
          C.upgradeChange(radius, 20, "token.light.dim"),
          ...(this.deniesInvisible ? [C.conditionImmunityChange("invisible")] : []),
        ],
      },
    ];
  }

}
