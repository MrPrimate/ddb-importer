import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * A failed save leaves the creature weakened until it ends the effect with its repeated saves:
 * attack rolls against it have Advantage (an AC5e and midi grant, as dnd5e's attack roll data only
 * carries the attacker) and, for the older dragons, it is Poisoned. The ancient dragon's resistance
 * for other creatures against the weakened creature's damage, and the number of successes needed,
 * are left in the description.
 */
export default class TimeBreath extends _MonsterFeatureSupport {

  get weakenedSentences(): string[] {
    return this.sentences(this.text).filter((sentence) => (/\bWhile the creature is in this state\b|\bA weakened creature can repeat\b/i).test(sentence));
  }

  get applies(): boolean {
    return (/\battack rolls against it have advantage\b/i).test(this.text) && this.weakenedSentences.length > 0;
  }

  override get clearAutoEffects(): boolean {
    return this.applies;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.applies) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Weakened",
        activityTypesMatch: ["save"],
        statuses: (/\bit has the poisoned condition\b/i).test(this.text) ? ["Poisoned"] : [],
        ac5eChanges: [C.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.advantage")],
        midiChanges: [C.unsignedAddChange("1", 20, "flags.midi-qol.grants.advantage.attack.all")],
        options: {
          expiry: null,
          durationSeconds: null,
          description: this.weakenedSentences.map((sentence) => `<p>${sentence}</p>`).join(""),
        },
      },
    ];
  }

}
