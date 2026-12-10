import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The curse also leaves its target vulnerable to a damage type, which the parser's Cursed effect
 * (already blocking healing) does not carry.
 */
export default class InvokeCurse extends _MonsterFeatureSupport {

  get vulnerability(): string | null {
    const types = _MonsterFeatureSupport.allDamageTypes().join("|");
    const match = new RegExp(`\\bUntil the curse is ended, the target [^.]*?\\bhas vulnerability to (${types}) damage\\b`, "i").exec(this.text);
    return match ? match[1].toLowerCase() : null;
  }

  override async cleanup(): Promise<void> {
    const type = this.vulnerability;
    if (!type) return;
    const effects: I5eEffectData[] = this.document.effects ?? [];
    const curse = effects.find((effect) => (effect.statuses ?? []).includes("cursed"));
    if (!curse) return;
    curse.system ??= {};
    (curse.system.changes ??= []).push(_MonsterFeatureSupport.ChangeHelper.damageVulnerabilityChange(type));
  }

}
