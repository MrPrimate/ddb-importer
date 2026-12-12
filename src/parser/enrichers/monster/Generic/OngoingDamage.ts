import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import { actionActivation, activityActivation, rangePatch, specialActivation, targetPatch, templatePatch } from "../../data/ActivityShapes";

/** Splits a recognised turn-bound damage sentence from the initial attack or saving throw. */
export default class OngoingDamage extends _MonsterFeatureSupport {
  /**
   * The text's damage tokens, or for a text that prints bare dice with no average ("or take 1d6
   * acid damage at the start of each of its turns") those dice.
   */
  get tokens(): ReturnType<_MonsterFeatureSupport["damageTokens"]> {
    const tokens = this.damageTokens(this.text);
    if (tokens.length) return tokens;
    const types = DDBEnricherData.allDamageTypes().join("|");
    return [...this.text.matchAll(new RegExp(`\\b(\\d+d\\d+(?:\\s*[+-]\\s*\\d+)?) (${types}) damage\\b`, "gi"))].map((m) => ({
      index: m.index,
      end: m.index + m[0].length,
      formula: m[1],
      type: m[2].toLowerCase(),
      part: this.damage(m[1], m[2].toLowerCase()),
    }));
  }

  get split(): { initial: I5eDamagePart[]; ongoing: I5eDamagePart[]; condition: string } | null {
    const tokens = this.tokens;
    const ongoing = tokens.filter((token) => {
      const start = this.text.lastIndexOf(".", token.index) + 1;
      const end = this.text.indexOf(".", token.end);
      const sentence = this.text.slice(start, end < 0 ? undefined : end);
      return (/at the (?:start|end) of .{0,100}turn/i).test(sentence);
    });
    if (!ongoing.length) return null;
    const token = ongoing[0];
    const start = this.text.lastIndexOf(".", token.index) + 1;
    const end = this.text.indexOf(".", token.end);
    const condition = this.text.slice(start, end < 0 ? undefined : end).trim();
    return {
      initial: tokens.filter((t) => !ongoing.includes(t)).map((t) => t.part),
      ongoing: ongoing.map((t) => this.damage(t.formula, t.type, { recurring: true })),
      condition,
    };
  }

  override get type(): IDDBActivityType | null {
    return this.split && !this.parser.isAttack && !this.parser.isSave ? "utility" : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.split) return null;
    if (this.key === "Create Whirlwind") {
      const cylinder = this.text.match(/(\d+)-foot-radius, (\d+)-foot-high Cylinder/i);
      if (cylinder) {
        return {
          data: {
            target: targetPatch({
              template: templatePatch({ type: "cylinder", size: cylinder[1], height: cylinder[2], units: "ft" }),
            }),
          },
        };
      }
    }
    return this.type === "utility" ? { targetType: "creature", targetCount: "1", noTemplate: true } : null;
  }

  get grappleInstead(): boolean {
    return this.key === "Smother" && (/instead of dealing damage/i).test(this.text);
  }

  override get clearAutoEffects(): boolean {
    return this.split !== null;
  }

  /**
   * The sentence holding the swallower's roll to keep its meal down ("If the worm takes 30 damage or
   * more ..., the worm must succeed on a DC 21 Constitution saving throw ... or regurgitate"), not
   * an earlier save its target makes.
   */
  get regurgitateClause(): string {
    // stripped markup can join paragraphs with no space ("each of its turns.If the kraken takes")
    return this.text.split(/(?<=[.!?])\s+|(?<=[a-z][.!?])(?=[A-Z])/).find((sentence) => (/\bDC\s*\d+[^.]*\bregurgitat/i).test(sentence)) ?? "";
  }

  /** The swallower's roll: a save in most printings, a Constitution check in some. */
  get regurgitateName(): string {
    const clause = this.regurgitateClause;
    return !this.save(clause) && this.check(clause) ? "Regurgitate Check" : "Regurgitate Save";
  }

  /** "... or regurgitate the creature, which falls in a space within 10 feet ... and has the Prone condition" */
  get regurgitatedProne(): boolean {
    return this.key === "Swallow"
      && (/\bregurgitat\w*\b[^.]*?\b(?:has the prone condition|(?:falls?|lands?|exiting) prone)\b/i).test(this.text);
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const split = this.split;
    if (!split) return [];
    const activities = [
      this.extra("Ongoing Damage", "ddbOngoingDmg001", "damage", {
        generateDamage: true,
        damageParts: split.ongoing,
        activationOverride: activityActivation({
          type: (/at the end of/i).test(split.condition) ? "turnEnd" : "turnStart",
          condition: `${split.condition}. Resolve only for affected creatures; end the conditions manually when released.`,
        }),
      }),
    ];
    if (this.grappleInstead) {
      const grapple = this.extra("Grapple Instead", "ddbGrappleAlt001", "utility", {
        activationOverride: specialActivation(
          "On a hit, apply the grapple instead of dealing the attack's damage. The ongoing damage begins on the turn specified in the description.",
        ),
      });
      grapple.overrides = { noConsumeTargets: true };
      activities.push(grapple);
    }
    if (this.key === "Swallow" && (/regurgitat/i).test(this.text)) {
      const clause = this.regurgitateClause;
      const save = clause ? this.save(clause) : null;
      // some printings make it a Constitution check instead ("must succeed on a DC 21 Constitution check")
      const check = !clause || save ? null : this.check(clause);
      const roll: IDDBActivityBuild | null = save?.ability?.[0] === "con"
        ? { generateSave: true, saveOverride: save }
        : check?.ability === "con" ? { generateCheck: true, checkOverride: check } : null;
      if (roll) {
        const regurgitate = this.extra(this.regurgitateName, "ddbRegurgitate01", save ? "save" : "check", {
          ...roll,
          targetOverride: targetPatch({ type: "self", count: "1" }),
          rangeOverride: rangePatch({ units: "self" }),
          activationOverride: activityActivation({ type: "turnEnd", condition: clause }),
        });
        // it carries the regurgitated creatures' Prone (see effects)
        if (this.regurgitatedProne) regurgitate.overrides = { noConsumeTargets: true };
        activities.push(regurgitate);
      }
    }
    if (this.key === "Whelm") {
      const check = this.check();
      if (check) {
        activities.push(
          this.extra("Pull Free", "ddbPullFree00001", "check", {
            generateCheck: true,
            checkOverride: check,
            activationOverride: actionActivation(
              "A creature within 5 feet uses its action to pull a trapped creature free. On success remove the engulfing conditions.",
            ),
          }),
        );
      }
    }
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.split) return [];
    const statuses: string[] = [];
    if (this.key !== "Swallow" && (/grappled|grapple ends/i).test(this.text)) statuses.push("Grappled");
    if ((/restrained/i).test(this.text)) statuses.push("Restrained");
    if ((/blinded/i).test(this.text)) statuses.push("Blinded");
    if ((/total cover/i).test(this.text)) statuses.push("coverTotal");
    if (this.key === "Spores" && (/poisoned/i).test(this.text)) statuses.push("Poisoned");
    // Water breathing exempts some Whelm targets; that condition must be applied individually.
    if ((/suffocat/i).test(this.text) && !(/unless|breathe water/i).test(this.text)) statuses.push("suffocation");
    const held: IDDBEffectHint[] = statuses.length
      ? [
        {
          name: "Held Conditions",
          statuses,
          // the parsed primary, or the alternative that grapples instead of dealing damage
          ...(this.grappleInstead
            ? { activityMatch: "Grapple Instead" }
            : { activityTypesMatch: ["attack", "save", "utility"] as IDDBActivityType[], activityIdsExclude: ["ddbRegurgitate01"] }),
          options: { expiry: null, durationSeconds: null, description: this.text },
        },
      ]
      : [];
    // the monster's failed roll puts the swallowed creatures out prone
    const regurgitated: IDDBEffectHint[] = this.regurgitatedProne
      ? [{ name: "Prone (regurgitated)", statuses: ["Prone"], activityMatch: this.regurgitateName, options: { expiry: null, durationSeconds: null } }]
      : [];
    return [...held, ...regurgitated];
  }

  override async cleanup(): Promise<void> {
    const split = this.split;
    if (!split) return;
    const primary = this.activities.find(
      (a) => a.type === "attack" || a.type === "save" || (a.type === "utility" && a._id !== "ddbGrappleAlt001"),
    );
    if (!primary) return;
    // Use complete source clauses, so identical initial and tick formulas remain separate occurrences.
    if (primary.type !== "utility") primary.damage = { ...primary.damage, includeBase: false, parts: split.initial };
    // An ongoing token mistaken for weapon base damage must not survive as an alternate attack.
    if (split.initial.length === 0 && this.document.system.damage?.base) {
      this.document.system.damage.base = _MonsterFeatureSupport.basicDamagePart();
    }
  }
}
