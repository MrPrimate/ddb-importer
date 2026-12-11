import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "It is blinded and deafened, giving it disadvantage on all its attack rolls": the golem carries
 * both conditions at all times. dnd5e's Blinded status does not set the attack roll mode itself, so
 * the effect also gives its attacks Disadvantage.
 */
export default class Headless extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    if (!(/\bis blinded and deafened\b/i).test(this.text)) return [];
    return [
      {
        name: this.key,
        statuses: ["Blinded", "Deafened"],
        changes: [_MonsterFeatureSupport.ChangeHelper.disadvantageAttackChange()],
        options: { transfer: true, description: `<p>${this.text}</p>` },
      },
    ];
  }

}
