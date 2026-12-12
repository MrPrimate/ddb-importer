import { ACTOR } from "../../../../config/dictionary/actor/actor";
import DDBEnricherData from "../../data/DDBEnricherData";
import type DDBMonsterFeature from "../../../monster/features/DDBMonsterFeature";
import { activityCheck, activitySave, activityTarget, activityTemplate, rangePatch, specialActivation, targetPatch, templatePatch } from "../../data/ActivityShapes";

/**
 * Source-text helpers for monster families whose numbers and rules vary between stat blocks.
 * Parser-built activities are named after the stat block's section labels, so an effect meant for
 * one of them should select it with `activityTypesMatch` (and `activityIdsExclude` for an
 * enricher-built sibling of the same type) rather than a guessed `activityMatch` name. Do not link
 * effects by hand in cleanup: the shared linking pass is what assigns effect ids and applies
 * onSave, level and rider data.
 */
export default abstract class _MonsterFeatureSupport extends DDBEnricherData {
  get parser(): DDBMonsterFeature {
    return this.ddbParser as DDBMonsterFeature;
  }

  get text(): string {
    return (this.parser.strippedHtml ?? "").replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();
  }

  get key(): string {
    return this.name.split("(")[0].trim();
  }

  get activities(): IActivityData[] {
    return Object.values(this.document.system.activities ?? {});
  }

  /**
   * Retain the parser's part when the source damage token already has one: the hit's own part, with
   * its `@mod`, or the later-turn part the parser split off the hit. A `recurring` token (one rolled
   * by the Ongoing Damage activity, which has no ability for `@mod` to read) looks for the later-turn
   * part, with its printed bonus, first, and never takes the hit's `@mod` part.
   */
  damage(formula: string, type: string, { recurring = false }: { recurring?: boolean } = {}): I5eDamagePart {
    const normalize = (value: string) => value.replace(/\s/g, "");
    const hitParts = this.parser.actionData?.damageParts ?? [];
    const laterParts = this.parser.ddbMonsterDamage?.recurringParts ?? [];
    const exact = (parts: typeof hitParts) => parts.find(
      (p) => normalize(p.damageString) === normalize(formula) && p.damageTypes.includes(type as I5eDamageType),
    );
    const ability = this.parser.actionData?.baseAbility;
    const score = ability ? this.parser.ddbMonster?.npc.system.abilities?.[ability]?.value : undefined;
    const withMod = (parts: typeof hitParts) => {
      if (score === undefined) return undefined;
      const mod = Math.floor((score - 10) / 2);
      return parts.find(
        (p) =>
          p.damageHasMod &&
          normalize(p.damageString.replace("@mod", String(mod))) === normalize(formula) &&
          p.damageTypes.includes(type as I5eDamageType),
      );
    };
    const existing = recurring
      ? exact(laterParts) ?? exact(hitParts)
      : exact(hitParts) ?? withMod(hitParts) ?? exact(laterParts);
    if (existing) return foundry.utils.deepClone(existing.part);
    const dice = formula.match(/^(\d+)d(\d+)(?:\s*([+-])\s*(\d+))?$/i);
    return _MonsterFeatureSupport.basicDamagePart(
      dice
        ? {
          number: Number(dice[1]),
          denomination: Number(dice[2]),
          bonus: dice[3] ? `${dice[3] === "-" ? "-" : ""}${dice[4]}` : "",
          type,
          scalingMode: "none",
          scalingNumber: null,
        }
        : { bonus: formula, type, scalingMode: "none", scalingNumber: null },
    );
  }

  /** Damage clauses use a fixed average optionally followed by a dice formula. */
  damageTokens(text: string): { index: number; end: number; formula: string; type: string; part: I5eDamagePart }[] {
    return [
      ...text.matchAll(
        /\b(\d+)(?:\s*\((\d+d\d+(?:\s*[+-]\s*\d+)?)\))?\s+(acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder) damage/gi,
      ),
    ].map((m) => ({
      index: m.index,
      end: m.index + m[0].length,
      formula: m[2] ?? m[1],
      type: m[3].toLowerCase(),
      part: this.damage(m[2] ?? m[1], m[3].toLowerCase()),
    }));
  }

  check(text = this.text): I5eActivityCheck | null {
    const m = text.match(
      /DC\s*(\d+)\s+(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)(?:\s*\(([^)]+)\))?\s+check/i,
    );
    if (!m) return null;
    const skill = ACTOR.skills.find((s) => s.label.toLowerCase() === m[3]?.trim().toLowerCase());
    return activityCheck({
      ability: m[2].slice(0, 3).toLowerCase(),
      associated: skill ? [skill.name] : [],
      dc: m[1],
    });
  }

  save(text = this.text): I5eActivitySave | null {
    const modern = text.match(
      /(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) Saving Throw:\s*DC\s*(\d+)/i,
    );
    const legacy = text.match(
      /DC\s*(\d+)\s+(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) saving throw/i,
    );
    if (!modern && !legacy) return null;
    return activitySave({
      ability: [(modern?.[1] ?? legacy![2]).slice(0, 3).toLowerCase()],
      dc: modern?.[2] ?? legacy![1],
    });
  }

  seconds(text: string): number | null {
    const m = text.match(/for (\d+|a|an|one) (minute|hour|day)s?/i);
    return m ? (Number(m[1]) || 1) * ({ minute: 60, hour: 3600, day: 86400 }[m[2].toLowerCase()] ?? 1) : null;
  }

  /**
   * The words of one labelled option, from just after "<label>." to the next of `labels` or the
   * end of the text. Null when the label is not in the text.
   */
  optionText(label: string, labels: string[]): string | null {
    const start = this.text.indexOf(`${label}.`);
    if (start < 0) return null;
    const from = start + label.length + 1;
    const ends = labels.map((other) => this.text.indexOf(`${other}.`, from)).filter((index) => index >= 0);
    return this.text.slice(from, ends.length > 0 ? Math.min(...ends) : undefined).trim();
  }

  sentences(text: string): string[] {
    return text.split(/(?<=[.!?])\s+/).map((sentence) => sentence.trim()).filter(Boolean);
  }

  /** A full target block, which a partial targetOverride would otherwise leave half filled. */
  static targetWith(
    affects: { type?: TTarget; count?: string; choice?: boolean },
    area: { type: TTemplate; size: string } | null = null,
  ): I5eActivityTarget {
    return activityTarget({
      type: affects.type ?? "creature",
      count: affects.count ?? "",
      choice: affects.choice ?? false,
      template: activityTemplate(area ? { count: "1", type: area.type, size: area.size } : {}),
      override: false,
      prompt: true,
    });
  }

  /**
   * A save read from one sentence: its roll, its DC, the damage it names and whether a success
   * halves it. `save` supplies the roll where the sentence leaves the DC to an earlier one. Null
   * when the sentence names no save.
   */
  saveExtra(
    name: string, id: string, sentence: string, build: IDDBActivityBuild = {}, save: I5eActivitySave | null = this.save(sentence),
  ): IDDBAdditionalActivity | null {
    if (!save) return null;
    const damageParts = this.damageTokens(sentence).map((token) => token.part);
    return this.extra(name, id, "save", {
      generateSave: true,
      saveOverride: save,
      generateDamage: damageParts.length > 0,
      damageParts,
      onSave: (/\bhalf as much\b|\bhalf damage\b/i).test(sentence) ? "half" : "none",
      ...build,
    });
  }

  /** Secondary rolls do not reuse the primary activity's resource, area, damage, or effects. */
  extra(name: string, id: string, type: IDDBActivityType, build: IDDBActivityBuild = {}): IDDBAdditionalActivity {
    return {
      init: { name, id, type },
      build: {
        generateActivation: true,
        generateConsumption: false,
        generateDamage: false,
        generateTarget: true,
        generateRange: true,
        includeBaseDamage: false,
        activationOverride: specialActivation(),
        targetOverride: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          template: templatePatch({ type: "" }),
        }),
        rangeOverride: rangePatch({ units: "any" }),
        ...build,
      },
      overrides: { noConsumeTargets: true, noeffect: true },
    };
  }
}
