import DDBDescriptions from "../../../lib/DDBDescriptions";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Baba Yaga's horsemen's Temporal Strike ages its target: "must succeed on a DC 17 Constitution
 * saving throw or age 16 (3d10) years. A creature that ages this way has disadvantage on attack
 * rolls, ability checks, and saving throws that use Strength, Dexterity, and Constitution until the
 * aging is reversed". The parser reads only the attack disadvantage from that sentence, so the
 * aged effect is rebuilt here with each named ability's attack, check and save. Dying of old age and
 * the long rest that ends it are left to the GM. A Temporal Strike that does not age its target (the
 * githzerai's) keeps the parser's build.
 */
export default class TemporalStrike extends _MonsterFeatureSupport {

  /** The abilities the aging sentence names, or none when the feature ages nothing. */
  get agedAbilities(): string[] {
    if (!(/\bor age \d+\b/i).test(this.text)) return [];
    const names = (/\bdisadvantage on attack rolls, ability checks, and saving throws that use ([A-Za-z, ]+?)(?: until\b|\.)/i).exec(this.text)?.[1];
    if (!names) return [];
    return DDBDescriptions.saveAbilityKeys(...names.split(/,\s*(?:and\s+)?|\s+and\s+/));
  }

  override get clearAutoEffects(): boolean {
    return this.agedAbilities.length > 0;
  }

  override get effects(): IDDBEffectHint[] {
    const abilities = this.agedAbilities;
    if (abilities.length === 0) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    const sentence = this.sentences(this.text).find((part) => (/\bdisadvantage on attack rolls, ability checks, and saving throws that use\b/i).test(part)) ?? "";
    return [
      {
        name: `${this.key}: Aged`,
        activityTypesMatch: ["save"],
        changes: abilities.flatMap((ability) => [
          C.disadvantageAbilityAttackChange(ability),
          C.abilityCheckRollModeChange(ability, C.DISADVANTAGE),
          C.abilitySaveRollModeChange(ability, C.DISADVANTAGE),
        ]),
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: `<p>${sentence}</p><p>Delete this effect when the creature finishes a long rest or the aging is reversed.</p>`,
        },
      },
    ];
  }

}
