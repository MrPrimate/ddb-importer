import { ACTOR } from "../../../../config/dictionary/actor/actor";
import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Sunlight Sensitivity and its kin (Light Sensitivity, Sunlight Weakness, Sun Sickness...): a
 * disabled toggle carrying the Disadvantage the text names. The scope is read from the text, since
 * one name covers several printings: "attack rolls, as well as on Wisdom (Perception) checks that
 * rely on sight" (2014), "ability checks and attack rolls" (2024), "attack rolls, ability checks,
 * and saving throws" or "D20 Tests". Text naming no such roll gets no effect. Other situational
 * Disadvantage on the creature's own rolls (Aversion to Faith's consecrated ground) reads the same.
 */
export default class SunlightSensitivity extends DDBEnricherData {

  get text(): string {
    return (this.ddbParser?.strippedHtml ?? "").replace(/[’‘]/g, "'").replace(/\s+/g, " ");
  }

  /** The clause listing what has Disadvantage, up to the end of its sentence. */
  get disadvantageClause(): string {
    return this.text.match(/disadvantage on ([^.]*)/i)?.[1] ?? "";
  }

  override get effects(): IDDBEffectHint[] {
    const clause = this.disadvantageClause;
    const d20Tests = (/d20 tests?/i).test(clause);
    const attacks = d20Tests || (/attack rolls/i).test(clause);
    const allChecks = d20Tests || (/(?:ability checks|\bchecks\b)/i).test(clause.replace(/\([^)]*\) checks/gi, ""));
    const perception = !allChecks && (/perception\) checks/i).test(clause);
    const saves = d20Tests || (/saving throws/i).test(clause);

    const helper = DDBEnricherData.ChangeHelper;
    // Per ability rather than the actor-wide system.rolls.ability.check/save modes: dnd5e 6.1 drops
    // an effect's count on those when the actor stores no rolls.ability data, so the roll ignored
    // it. The ability check field also feeds skill, tool and initiative rolls.
    const changes: IActiveEffectChangeData[] = [];
    if (attacks) changes.push(helper.disadvantageAttackChange());
    if (allChecks) changes.push(...ACTOR.abilities.map((ability) => helper.disadvantageAbilityCheckChange(ability.value)));
    if (perception) changes.push(helper.disadvantageSkillChange("prc"));
    if (saves) {
      changes.push(
        // concentration rolls a Constitution save, so it follows that change; death saves read
        // their own roll field
        ...ACTOR.abilities.map((ability) => helper.disadvantageAbilitySaveChange(ability.value)),
        helper.disadvantageDeathSaveChange(),
      );
    }
    if (changes.length === 0) return [];

    const light = (/bright light/i).test(this.text) && !(/sunlight/i).test(this.text) ? "bright light" : "sunlight";
    // "while in a consecrated area or on attack rolls against a creature holding a Holy Symbol"
    const lit = (/\blight\b|sunlight/i).test(this.text);
    return [
      {
        options: {
          transfer: true,
          disabled: true,
          // the trait's own text keeps its qualifiers: a sight-only Perception check, an eye patch,
          // "until the end of its next turn" after radiant damage
          description: lit
            ? `<p>Enable this effect while the trait below applies (usually while the creature is in ${light}). No module can detect sunlight, only ambient light level.</p><p>${this.text}</p>`
            : `<p>Enable this effect while the trait below applies.</p><p>${this.text}</p>`,
        },
        name: this.name,
        changes,
      },
    ];
  }

}
