import utils from "../../../../lib/Utils";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "Nintra causes her shadow to attack a creature within 10 feet of her. Her shadow makes two claw
 * attacks, each attack identical to Nintra's claw attack except that it deals psychic damage instead
 * of piercing damage." The legendary action keeps its cost on the primary; the shadow's claw is an
 * attack read from the monster's own Claw (its to-hit bonus as a flat bonus, its damage in the new
 * type), rolled once per claw at the action's range. The light it needs is checked by hand.
 */
export default class ShadowStrikes extends _MonsterFeatureSupport {

  /** "makes two claw attacks, each attack identical to Nintra's claw attack except that it deals psychic damage instead of piercing damage" */
  get swap(): { attack: string; count: string; type: string; from: string } | null {
    const match = (/\bmakes (\w+) (\w+) attacks, each attack identical to [\w' -]+?'s \2 attack except that it deals (\w+) damage instead of (\w+) damage\b/i).exec(this.text);
    return match ? { count: match[1], attack: match[2], type: match[3].toLowerCase(), from: match[4].toLowerCase() } : null;
  }

  /** "Claw. Melee Weapon Attack: +12 to hit, reach 5 ft., one target. Hit: 12 (2d4 + 7) piercing damage." */
  get source(): { bonus: string; formula: string } | null {
    const swap = this.swap;
    if (!swap) return null;
    const actions = utils.stripHtml(this.parser.ddbMonster?.source?.actionsDescription ?? "").replace(/\s+/g, " ");
    const match = new RegExp(`\\b${swap.attack}\\. Melee Weapon Attack: \\+(\\d+) to hit, reach \\d+ ft\\.[^.]*?\\. Hit: \\d+ \\((\\d+d\\d+(?: ?[+-] ?\\d+)?)\\) ${swap.from} damage\\b`, "i").exec(actions);
    return match ? { bonus: match[1], formula: match[2] } : null;
  }

  /** "attack a creature within 10 feet of her": the shadow reaches as far as the action does. */
  get range(): number | null {
    const match = (/\battack a creature within (\d+) feet of (?:her|him|it)\b/i).exec(this.text);
    return match ? Number(match[1]) : null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const swap = this.swap;
    const source = this.source;
    if (!swap || !source) return [];
    return [
      this.extra(`Shadow ${utils.capitalize(swap.attack.toLowerCase())}`, "ddbShadowStrikeC", "attack", {
        generateAttack: true,
        generateDamage: true,
        attackOverride: {
          ability: "",
          bonus: source.bonus,
          flat: true,
          type: { value: "melee", classification: "weapon" },
        } as I5eActivityAttack,
        damageParts: [this.damage(source.formula, swap.type)],
        activationOverride: { type: "special", value: null, condition: `The shadow makes ${swap.count} ${swap.attack.toLowerCase()} attacks: roll this once for each.` },
        ...(this.range ? { rangeOverride: { value: this.range, units: "ft" } as I5eActivityRange } : {}),
      }),
    ];
  }

}
