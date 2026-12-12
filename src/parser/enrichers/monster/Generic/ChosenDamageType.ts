import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Damage whose type the monster picks from a list ("takes 43 (8d8 + 7) damage of a type of the
 * giant's choosing: cold, lightning, or thunder", "an extra 7 (2d6) damage of a type determined by
 * the goliath's giant community: cold (frost giant), fire (fire giant), ...", "7 (2d6) fire or
 * radiant damage to it (her choice)", "plus 21 (6d6) acid, cold, fire, lightning, or poison damage
 * (Windfall's choice)"). The parser finds no type before "damage", or keeps only the
 * first, so the roll gets the named types to pick from when it is made.
 */
export default class ChosenDamageType extends _MonsterFeatureSupport {

  get chosenPart(): I5eDamagePart | null {
    // or the trait naming the dice alone: "an extra 2d8 damage of a type depending on the horseman:
    // cold (black night), fire (red sun), radiant (bright day)"
    const listed = (/\b(?:\d+ \((\d+d\d+(?:\s*[+-]\s*\d+)?)\)|extra (\d+d\d+(?:\s*[+-]\s*\d+)?)) damage of a type (?:of [^:.]+?'s choosing|determined by [^:.]+?|depending on [^:.]+?):\s*([^.]+)\./i).exec(this.text);
    // "7 (2d6) fire damage or radiant damage (her choice)", "49 (14d6) radiant or necrotic damage (his
    // choice)", "13 (3d8) cold damage or fire damage (the champion's choice)", and the trait naming the
    // dice alone: "an extra 3d8 cold damage or fire damage (included in the attack), the champion's
    // choice", or twice: "an extra 2d8 necrotic damage or 2d8 radiant damage (included in the attack)"
    const either = (/\b(?:\d+ \((\d+d\d+(?:\s*[+-]\s*\d+)?)\)|(\d+d\d+(?:\s*[+-]\s*\d+)?)) (\w+)(?: damage)? or (?:\d+d\d+(?:\s*[+-]\s*\d+)? )?(\w+) damage(?: to \w+)?(?: \(included in the attack\),)? \(?(?:his|her|its|their|the [\w -]+?['’]s) choice\b/i).exec(this.text);
    // "21 (6d6) acid, cold, fire, lightning, or poison damage (Windfall's choice)"
    const series = (/\b\d+ \((\d+d\d+(?:\s*[+-]\s*\d+)?)\) ((?:\w+, )+or \w+) damage \([^)]*\bchoice\)/i).exec(this.text);
    const formula = listed?.[1] ?? listed?.[2] ?? either?.[1] ?? either?.[2] ?? series?.[1];
    const named = listed ? listed[3] : either ? `${either[3]} ${either[4]}` : series?.[2] ?? "";
    if (!formula) return null;
    // in the text's order, so the first type named is the roll's default
    const types = DDBEnricherData.allDamageTypes()
      .map((type) => ({ type, at: named.search(new RegExp(`\\b${type}\\b`, "i")) }))
      .filter(({ at }) => at >= 0)
      .sort((a, b) => a.at - b.at)
      .map(({ type }) => type);
    if (types.length === 0) return null;
    return { ...this.damage(formula, types[0]), types };
  }

  override get activity(): IDDBActivityData | null {
    const part = this.chosenPart;
    if (!part) return null;
    // extra damage riding a weapon hit doubles on a critical hit like the hit's own dice
    const hitRider = (/\bwhen (?:he|she|it|they) hits\b[^.]*\bweapon attack\b|\bhits with (?:any|a) weapon\b|\bhits with an? [\w ]+? attack\b|\battacks each deal an extra\b|^(?:Melee|Ranged)(?: or Ranged)? Weapon Attack:/i).test(this.text);
    // a trait whose die "(included in the attack)" is already in each attack's damage is a reference roll
    const included = (/\(included in the attack\)/i).test(this.text);
    return {
      primaryOnly: true,
      removeDamageParts: true,
      damageParts: [part],
      ...(hitRider ? { allowCritical: true } : {}),
      ...(included ? { activationCondition: "Included in the weapon attacks' damage; for reference only." } : {}),
    };
  }

}
