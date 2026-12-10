import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Extra damage on a weapon hit against one creature type: "When Rictavio hits an undead with a
 * weapon attack, the undead takes an extra 10 (3d6) damage of the weapon's type" (Undead Slayer),
 * "the target takes an extra 7 (2d6) force damage" (Soul Sentry), "any weapon attack that it makes
 * against a giant deals an extra 7 (2d6) damage on a hit" (Giant Slayer). The parser's damage activity
 * stays as the manual roll for tables without AC5e, with the trigger as its condition. Under AC5e
 * the dice are added to the monster's weapon attack damage against a creature of that type, typed
 * as the text names or else as the weapon's own damage, so the damage activity is not used as well.
 */
export default class CreatureTypeExtraDamage extends _MonsterFeatureSupport {

  get slayer(): { article: string; creatureType: string; dice: string; damageType: string | null } | null {
    const match = (/\bhits (an?) (\w+) with a weapon attack, the \w+ takes an extra \d+ \((\d+d\d+)\) (?:(\w+) damage|damage of the weapon's type)\b/i).exec(this.text)
      // "Any weapon attack that Ghelryn makes against a giant deals an extra 7 (2d6) damage on a hit"
      ?? (/\bweapon attack that [^.]+? makes against (an?) (\w+) deals an extra \d+ \((\d+d\d+)\) (?:(\w+) )?damage on a hit\b/i).exec(this.text);
    if (!match) return null;
    const creatureType = match[2].toLowerCase();
    if (!Object.keys(CONFIG.DND5E.creatureTypes ?? {}).includes(creatureType)) return null;
    const damageType = match[4]?.toLowerCase() ?? null;
    if (damageType && !DDBEnricherData.allDamageTypes().includes(damageType)) return null;
    return { article: match[1].toLowerCase(), creatureType, dice: match[3], damageType };
  }

  override get activity(): IDDBActivityData | null {
    const slayer = this.slayer;
    if (!slayer) return null;
    return { activationCondition: `Hits ${slayer.article} ${slayer.creatureType} with a weapon attack` };
  }

  override get effects(): IDDBEffectHint[] {
    const slayer = this.slayer;
    if (!slayer) return [];
    const flavor = slayer.damageType ? `[${slayer.damageType}]` : "";
    return [
      {
        name: this.name,
        ac5eOnly: true,
        options: {
          transfer: true,
          description: `Extra ${slayer.dice}${slayer.damageType ? ` ${slayer.damageType}` : ""} damage on a weapon attack hit against ${slayer.article} ${slayer.creatureType}, added to the attack's damage roll; the feature's damage activity is for tables without AC5e.`,
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            `bonus=${slayer.dice}${flavor}; hasAttack && (actionType.mwak || actionType.rwak) && opponentActor.creatureType.includes('${slayer.creatureType}')`,
            20,
            "flags.automated-conditions-5e.damage.bonus",
          ),
        ],
      },
    ];
  }

}
