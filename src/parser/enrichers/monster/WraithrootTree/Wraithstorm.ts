import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * A failed save halves the creature's speed and gives it vulnerability to the named damage until
 * the end of the tree's next turn; the parser's effect carries only the speed.
 */
export default class Wraithstorm extends _MonsterFeatureSupport {

  get vulnerability(): string | null {
    const type = (/\bgain vulnerability to (\w+) damage until the end of the [\w ]+?'s next turn\b/i).exec(this.text)?.[1]?.toLowerCase();
    return type && _MonsterFeatureSupport.allDamageTypes().includes(type) ? type : null;
  }

  override get clearAutoEffects(): boolean {
    return this.vulnerability !== null;
  }

  override get effects(): IDDBEffectHint[] {
    const type = this.vulnerability;
    if (!type) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Wraithstorm: Frail",
        activityTypesMatch: ["save"],
        changes: [
          ...((/\bspeed halved\b/i).test(this.text) ? [C.movementMultiplierChange("0.5")] : []),
          C.damageVulnerabilityChange(type),
        ],
        options: {
          expiry: "sourceEnd",
          description: `Speed halved and vulnerability to ${type} damage until the end of the tree's next turn.`,
        },
      },
    ];
  }

}
