import { CONDITIONS } from "../../../../config/dictionary/actor/conditions";
import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Displacement: "attack rolls against it have Disadvantage". The passive trait is a transfer
 * effect; the Illusionist's bonus action version ("The effect lasts for 1 minute") is applied to
 * the illusionist by its own activity. AC5e reads the conditions and a Speed of 0 named in the
 * suppression sentence ("This trait is suppressed while the polyp has the Incapacitated or Restrained
 * conditions or is otherwise unable to move") off the holder at roll time, and skips attackers whose
 * Truesight reaches it when the text says they ignore it. A hit or damage disrupting the trait
 * until a later turn, or the holder's own attack suppressing it ("If the devil makes an attack
 * roll, this trait is suppressed until the start of its next turn"), is left to the GM. midi-qol
 * gets the plain grant, gated only on a near attacker's distance ("unless the attacker is within 15
 * feet"), as the effect's description says.
 */
export default class Displacement extends _MonsterFeatureSupport {

  get grantsDisadvantage(): boolean {
    // "Attack rolls against the eidolon are made with disadvantage" (Blurred Form)
    return (/\battack rolls against (?:it|the [\w' -]+?|an? [\w' -]+?|him|her|them) (?:to )?(?:have|are made with) disadvantage\b|\bdisadvantage on attack rolls against\b/i).test(this.text);
  }

  /** "As a bonus action, the illusionist projects an illusion", "The effect lasts for 1 minute": a use, not a standing trait. */
  get isUse(): boolean {
    return (/\bAs a bonus action\b|\bThe effect (?:lasts|ends)\b/i).test(this.text);
  }

  /** "The effect lasts for 1 minute"; a use with no duration lasts until it is removed. */
  get lastingMinutes(): number | null {
    const minutes = this.text.match(/\bThe effect lasts for (\d+) minutes?\b/i)?.[1];
    return minutes ? Number(minutes) : null;
  }

  /** The sentences that switch the trait off. */
  get suppressingSentences(): string[] {
    return this.text.split(/(?<=\.)\s+/)
      .filter((sentence) => (/\b(?:suppressed|disrupted|does not apply|ceases to function|ends (?:early )?if)\b/i).test(sentence));
  }

  /** "If the devil makes an attack roll, this trait is suppressed until the start of its next turn" */
  get ownAttackSuppression(): boolean {
    return this.suppressingSentences.some((sentence) => (/\bmakes an attack roll\b/i).test(sentence));
  }

  /**
   * dnd5e status ids named in the sentences that switch the trait off. Incapacitated is assumed
   * unless the only switch is the holder's own attack.
   */
  get suppressingStatuses(): string[] {
    const statuses = new Set<string>(this.ownAttackSuppression ? [] : ["incapacitated"]);
    for (const sentence of this.suppressingSentences) {
      for (const condition of CONDITIONS) {
        if (condition.levelId !== null || condition.foundry === "exhaustion") continue;
        if (new RegExp(`\\b${condition.label}\\b`, "i").test(sentence)) statuses.add(condition.foundry);
      }
    }
    return [...statuses];
  }

  get ac5eValue(): string {
    const gates = this.suppressingStatuses.map((status) => `!opponentActor.statuses.${status}`);
    // "has a speed of 0", "its speed becomes 0", "is otherwise unable to move": AC5e's canMove is
    // the holder's largest speed after its conditions
    if (this.suppressingSentences.some((sentence) => (/\bspeed (?:of|is|becomes) 0\b|\bunable to move\b/i).test(sentence))) {
      gates.push("opponentActor.canMove");
    }
    // "unless the attacker is within 15 feet of the spectral cloud": a near attacker rolls normally
    const near = this.nearAttackerFeet;
    if (near) gates.push(`(distance || 0) > ${near}`);
    // truesight only helps an attacker within its range; with no measured distance it is assumed to
    // reach. AC5e's distance is in the scene's grid units and the sense in the actor's, which are
    // taken to be the same (feet, or metres throughout in a metric world)
    if ((/\bwith truesight ignore this trait\b/i).test(this.text)) {
      const truesight = "rollingActor.attributes.senses.ranges.truesight";
      gates.push(`!(${truesight} > 0 && ${truesight} >= (distance || 0))`);
    }
    return gates.length > 0 ? `${gates.join(" && ")}; name=${this.key}` : `name=${this.key}`;
  }

  /** "unless the attacker is within 15 feet of the spectral cloud" */
  get nearAttackerFeet(): string | undefined {
    return (/\bunless the attacker is within (\d+) feet\b/i).exec(this.text)?.[1];
  }

  /**
   * midi-qol's grant: plain, or past the near attacker's distance, in the form midi-qol's own
   * condition rules use on this flag
   */
  get midiValue(): string {
    const near = this.nearAttackerFeet;
    return near
      ? `getDistance(workflow.rangeDetails?.attackingToken ?? workflow.token, workflow.targets.tokens[0]) > ${near}`
      : "1";
  }

  get note(): string {
    // "it ends early if the mage takes damage" (MotM), "The effect ends if the illusionist takes damage" (MM 2014)
    if ((/\bends (?:early )?if\b/i).test(this.text)) return " Remove this effect by hand if it ends early.";
    if (this.ownAttackSuppression) {
      const until = this.text.match(/\bsuppressed (until [^.]+)\./i)?.[1] ?? "while the trait is suppressed";
      return ` Disable this effect by hand when this creature makes an attack roll, ${until}.`;
    }
    const timed = (/\b(?:hit by an attack|takes damage)\b[^.]*\b(?:disrupted|does not apply|ceases to function)\b/i).test(this.text);
    return timed ? " Disable this effect by hand while the text says the trait is disrupted." : "";
  }

  /** A standing trait applies nothing on a use, so a condition its text names ("unless the mephit has the Incapacitated condition") is not an effect. */
  override get clearAutoEffects(): boolean {
    return this.grantsDisadvantage && !this.isUse;
  }

  override get type(): IDDBActivityType | null {
    return this.grantsDisadvantage && this.isUse ? "utility" : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.grantsDisadvantage || !this.isUse) return null;
    return { name: this.key, targetSelf: true, noTemplate: true };
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.grantsDisadvantage) return [];
    const minutes = this.lastingMinutes;
    // AC5e only switches the trait off for the statuses it can read
    const ac5eNote = this.suppressingStatuses.length > 0
      ? " Without Automated Conditions 5e the Disadvantage is not switched off while the trait is suppressed."
      : "";
    const description = `Attack rolls against this creature have Disadvantage.${this.note}${ac5eNote}`;
    return [
      {
        name: this.key,
        options: this.isUse
          ? { transfer: false, ...(minutes ? { durationSeconds: minutes * 60 } : {}), description }
          : { transfer: true, durationSeconds: null, expiry: null, description },
        ...(this.isUse ? { activityMatch: this.key } : {}),
        midiChanges: [
          DDBEnricherData.ChangeHelper.customChange(this.midiValue, 20, "flags.midi-qol.grants.disadvantage.attack.all"),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(this.ac5eValue, 20, "flags.automated-conditions-5e.grants.attack.disadvantage"),
        ],
      },
    ];
  }

}
