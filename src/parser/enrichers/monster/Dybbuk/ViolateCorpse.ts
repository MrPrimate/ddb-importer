import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * A bonus action while the dybbuk possesses a corpse, saved against by the beasts and humanoids
 * that see what it makes the corpse do.
 */
export default class ViolateCorpse extends _MonsterFeatureSupport {

  get #kinds(): string | null {
    if (!(/\bcan use a bonus action while it is possessing a corpse\b/i).test(this.text)) return null;
    return (/\bAny ([^.]+?) that sees this behavior must\b/i).exec(this.text)?.[1] ?? null;
  }

  override get activity(): IDDBActivityData | null {
    const kinds = this.#kinds;
    if (!kinds) return null;
    const target = _MonsterFeatureSupport.targetWith({ type: "creature" });
    target.affects = { ...target.affects, special: `${kinds.charAt(0).toUpperCase()}${kinds.slice(1)} that sees the corpse's behavior` };
    return {
      activationType: "bonus",
      activationCondition: "While possessing a corpse",
      noTemplate: true,
      overrideTarget: true,
      data: { target },
    };
  }

}
