import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * A floor on the creature's AC (a Barkskin trait setting the lowest AC it can have): the printed AC
 * already meets it, so it only matters when something lowers it.
 */
export default class MinimumArmorClass extends _MonsterFeatureSupport {

  get minimum(): string | null {
    return (/\bAC can't be lower than (\d+)\b/i).exec(this.text)?.[1] ?? null;
  }

  override get effects(): IDDBEffectHint[] {
    const minimum = this.minimum;
    if (!minimum) return [];
    return [
      {
        name: this.key,
        changes: [_MonsterFeatureSupport.ChangeHelper.upgradeChange(minimum, 100, "system.attributes.ac.min")],
        options: { transfer: true },
      },
    ];
  }

}
