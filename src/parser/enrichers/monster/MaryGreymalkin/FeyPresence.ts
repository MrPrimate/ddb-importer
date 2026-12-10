import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * Each creature within 10 feet "succeeds on a DC 12 Wisdom saving throw or become charmed or
 * frightened by her (Mary's choice) until the end of her next turn". The parser builds the Charmed
 * effect; Frightened is the other choice, so the save offers both and the GM (or midi-qol's prompt)
 * applies one.
 */
export default class FeyPresence extends _MonsterFeatureSupport {

  get choice(): boolean {
    return (/\bbecome charmed or frightened by her\b/i).test(this.text);
  }

  // midi-qol applies every linked effect unless asked to prompt for one
  override get activity(): IDDBActivityData | null {
    return this.choice ? { data: { midiProperties: { chooseEffects: true } } } : null;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.choice) return [];
    return [
      {
        name: "Status: Frightened",
        statuses: ["frightened"],
        options: { expiry: "sourceEnd" },
      },
    ];
  }

}
