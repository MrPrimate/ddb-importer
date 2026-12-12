import UpToTargets from "../Generic/UpToTargets";

/**
 * "Ez chooses up to six allies within 60 feet. Each target ... has Ez's choice of (A) Advantage on
 * the next attack roll it makes before the end of its next turn or (B) Resistance to Acid, Necrotic,
 * and Poison damage until the end of its next turn": the allies by count and range, and one effect
 * per choice. midi-qol prompts for the one granted (chooseEffects); without it the GM applies one.
 * The Advantage ends after one attack with DAE and midi-qol.
 */
export default class BolsterAllies extends UpToTargets {

  get nextAttack(): boolean {
    return (/\bAdvantage on the next attack roll it makes before the end of its next turn\b/i).test(this.text);
  }

  get resistances(): string[] {
    const listed = this.text.match(/\bResistance to ([\w, ]+?) damage until the end of its next turn\b/i)?.[1];
    if (!listed) return [];
    return UpToTargets.allDamageTypes().filter((type) => new RegExp(`\\b${type}\\b`, "i").test(listed));
  }

  override get activity(): IDDBActivityData | null {
    const activity = super.activity;
    if (!activity || !this.nextAttack || this.resistances.length === 0) return activity;
    return { ...activity, data: { midiProperties: { chooseEffects: true } } };
  }

  override get effects(): IDDBEffectHint[] {
    const C = UpToTargets.ChangeHelper;
    // midi-qol's effect choice is made once for every target of the use
    const split = this.nextAttack && this.resistances.length > 0
      ? " Each ally gets one benefit: with midi-qol the choice covers every target, so target only the allies taking it and apply the other effect to the rest by hand."
      : "";
    const resistances = this.resistances;
    return [
      ...(this.nextAttack
        ? [{
          name: `${this.key}: Advantage`,
          options: {
            expiry: "targetEnd" as const,
            description: `Advantage on the next attack roll before the end of its next turn. Without DAE and midi-qol, remove the effect after that attack.${split}`,
          },
          daeSpecialDurations: ["1Attack" as const],
          changes: [C.ruleAdvantageChange("attack")],
        }]
        : []),
      ...(resistances.length > 0
        ? [{
          name: `${this.key}: Resistance`,
          options: {
            expiry: "targetEnd" as const,
            description: `Resistance to ${resistances.join(", ")} damage until the end of its next turn.${split}`,
          },
          changes: resistances.map((type) => C.damageResistanceChange(type)),
        }]
        : []),
    ];
  }

}
