import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * The wound ticks on the wounded target's turn, not the devil's, so the untyped damage roll uses a
 * special activation: a turnStart activation would post dnd5e's combat reminder on the owner's turn.
 * A failed wound save places a plain tracker effect on the target so the wound can be followed. A
 * "dire wound" (Chakuna's Barbed Spear) reads the same, and its "speed is reduced by 10 feet" rides
 * the tracker in place of the parser's own speed effect.
 */
export default class InfernalWound extends _MonsterFeatureSupport {
  /** "Infernal Wound", "Dire Wound" */
  get woundName(): string | null {
    const word = this.text.match(/\b(infernal|dire) wound\b/i)?.[1];
    return word ? `${word.charAt(0).toUpperCase()}${word.slice(1).toLowerCase()} Wound` : null;
  }

  /** "While the target is wounded, its speed is reduced by 10 feet" */
  get speedPenalty(): string | null {
    return this.text.match(/\bwounded, its speed is reduced by (\d+) feet\b/i)?.[1] ?? null;
  }

  override get clearAutoEffects(): boolean {
    return this.wound !== null && this.speedPenalty !== null;
  }

  get wound(): { formula: string; check: I5eActivityCheck; escalates: boolean; seconds: number | null } | null {
    const loss = this.text.match(
      /loses? (\d+)(?:\s*\((\d+d\d+(?:\s*[+-]\s*\d+)?)\))? Hit Points at the start of each of its turns/i,
    );
    const check = this.check();
    if (!this.woundName || !loss || !check) return null;
    const minutes = this.text.match(/closes after (\d+) minutes?/i);
    return {
      formula: loss[2] ?? loss[1],
      check,
      escalates: (/damage dealt by the wound increases/i).test(this.text),
      seconds: minutes ? Number(minutes[1]) * 60 : null,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const wound = this.wound;
    if (!wound) return [];
    const escalation = wound.escalates ? ` Each further hit adds another ${wound.formula}; add it manually.` : "";
    return [
      this.extra(this.woundName ?? "Infernal Wound", "ddbWoundDamage01", "damage", {
        generateDamage: true,
        damageParts: [this.damage(wound.formula, "")],
        activationOverride: {
          type: "special",
          value: null,
          condition:
            "At the start of each of the wounded target's turns. Hit Point loss: untyped, so only resistance or immunity to all damage applies. Wounds do not stack; closes per the description."
            + escalation,
        },
      }),
      this.extra("Stanch Wound", "ddbStanchWound01", "check", {
        generateCheck: true,
        checkOverride: wound.check,
        activationOverride: {
          type: "action",
          value: 1,
          condition: "The target or a creature within 5 feet uses its action. A successful check closes the wound.",
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const wound = this.wound;
    if (!wound) return [];
    const timer = wound.seconds ? ` or after ${wound.seconds / 60} minute${wound.seconds === 60 ? "" : "s"}` : "";
    const name = this.woundName ?? "Infernal Wound";
    const speed = this.speedPenalty;
    return [
      {
        name,
        // the wound save, whatever the stat block names it; the attack only when no save was parsed
        activityTypesMatch: ["save", "attack"],
        options: {
          expiry: null,
          durationSeconds: wound.seconds,
          description:
            `${speed ? `Speed reduced by ${speed} feet. ` : ""}Loses ${wound.formula} Hit Points at the start of each of its turns: roll the ${name} damage activity. `
            + `The wound closes on a successful Stanch Wound check, when the target regains Hit Points from magic${timer}. `
            + "Wounds do not stack; remove any duplicate tracker.",
        },
        ...(speed ? { changes: [_MonsterFeatureSupport.ChangeHelper.movementBonusChange(`-${speed}`)] } : {}),
      },
    ];
  }
}
