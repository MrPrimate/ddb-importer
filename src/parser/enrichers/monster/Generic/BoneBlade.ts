import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * The Unspeakable Horror's Bone Blade limb option: its Limbs attack "scores a critical hit on a roll
 * of 19 or 20 and rolls the damage dice of a crit three times, instead of twice". A trait with no
 * activity of its own, so the threshold and the extra crit dice go on the actor as a toggle. The
 * stat block lists every limb option and the horror has one of them, and dnd5e's flags reach every
 * weapon attack the actor makes, so the effect ships disabled for the GM to enable on a horror that
 * has bone blades. The extra dice are the attack's own dice count, read from the attack the text
 * names. Same-named attacks on other monsters keep what the parser made.
 */
export default class BoneBlade extends _MonsterFeatureSupport {

  /** "scores a critical hit on a roll of 19 or 20" */
  get threshold(): number | null {
    const match = this.text.match(/\bscores? a critical hit on a roll of (\d+) or 20\b/i);
    return match ? Number(match[1]) : null;
  }

  /** "rolls the damage dice of a crit three times": one more set of the attack's dice. */
  get tripleDice(): boolean {
    return (/\brolls? the damage dice of a crit(?:ical hit)? three times\b/i).test(this.text);
  }

  /** "Limbs. Melee Weapon Attack: +8 to hit ... Hit: 21 (3d10 + 5)": the dice count of the monster's Limbs attack. */
  get limbDice(): number | null {
    const actions = this.parser.ddbMonster?.source?.actionsDescription ?? "";
    const match = actions.replace(/<[^>]+>/g, "").match(/\bLimbs?\.\s*Melee Weapon Attack:[^]*?\bHit:\s*\d+ \((\d+)d\d+/i);
    return match ? Number(match[1]) : null;
  }

  get isTrait(): boolean {
    return this.threshold !== null && !this.parser.isAttack;
  }

  override get stopDefaultActivity(): boolean {
    return this.isTrait;
  }

  // the monster parser builds its default activity unless the type says there is none
  override get type(): IDDBActivityType | null {
    return this.isTrait ? "none" : null;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isTrait) return [];
    const C = DDBEnricherData.ChangeHelper;
    const dice = this.tripleDice ? this.limbDice : null;
    return [
      {
        name: this.key,
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          description: `Enable this effect when the creature's limbs are bone blades. The Limbs attack deals Slashing damage instead of Bludgeoning, and scores a critical hit on a roll of ${this.threshold} or 20${this.tripleDice ? ", rolling the damage dice of a critical hit three times" : ""}. Change the Limbs damage type by hand.`,
        },
        changes: [
          C.overrideChange(`${this.threshold}`, 20, "flags.dnd5e.weaponCriticalThreshold"),
          ...(dice ? [C.overrideChange(`${dice}`, 20, "flags.dnd5e.meleeCriticalDamageDice")] : []),
        ],
      },
    ];
  }

}
