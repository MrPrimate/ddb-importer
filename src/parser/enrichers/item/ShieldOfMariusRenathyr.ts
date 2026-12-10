import DDBEnricherData from "../data/DDBEnricherData";
import CrookedMoonRelic from "./_CrookedMoonRelic";
import { itemFeature, itemHeal, itemProperty, removeItemCasts, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Shield of Marius Renathyr (The Crooked Moon Part One), a relic Shield whose +1 to +3 is DDB's
 * magical AC bonus.
 *
 * - Valorous Guard (all): a Reaction adding 2 + the bonus to a creature within 5 feet's AC against
 *   a hit (an effect ending after that attack with DAE), or, as its own activity, to its failed
 *   Dexterity save's total (by hand: the save is already rolled).
 * - Honor of the Vanguard and Righteous Wrath (Very Rare+): on rolling Initiative, a teleport beside
 *   an ally and Temporary Hit Points of five times the bonus; 1d8 Radiant (3d8 Legendary) on your
 *   next hit against an attacker Valorous Guard made miss.
 * - As Terrible as the Dawn (Legendary): DDB's Flame Strike cast at DC 19, once per dusk, with 5d6
 *   healing instead of damage if you are in its area.
 */
export default class ShieldOfMariusRenathyr extends CrookedMoonRelic {

  static GUARD = "Valorous Guard";

  get relicKey(): string {
    return "ddbShieldOfMariusRenathyr";
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const instant = { duration: instantDuration() } as Partial<I5eActivity>;
    const activities: IDDBAdditionalActivity[] = [
      itemFeature(ShieldOfMariusRenathyr.GUARD, {
        activationType: "reaction",
        condition: "A creature within 5 feet of you is hit by an attack roll: the AC bonus may make the attack miss",
        targetCreature: true,
        range: { value: "5", units: "ft" },
        duration: { value: "", units: "spec", special: "Against the triggering attack" },
        effects: true,
      }),
      // its own activity, so the AC effect is never offered (or auto-applied by midi-qol) for a save
      itemFeature(`${ShieldOfMariusRenathyr.GUARD}: Dexterity Save`, {
        activationType: "reaction",
        condition: `A creature within 5 feet of you fails a Dexterity saving throw: add ${2 + this.bonus} to its total, which may make it succeed`,
        targetCreature: true,
        range: { value: "5", units: "ft" },
      }),
    ];
    if (this.veryRare) {
      activities.push(
        itemHeal("Honor of the Vanguard", DDBEnricherData.basicDamagePart({ customFormula: `${5 * this.bonus}`, types: ["temphp"] }), {
          condition: "When you roll Initiative and an ally you can see is within 30 feet of an enemy: teleport to an unoccupied space within 5 feet of that ally",
          selfTarget: true,
          data: instant,
        }),
        itemProperty("Righteous Wrath", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
          damageParts: [DDBEnricherData.basicDamagePart({ number: this.legendary ? 3 : 1, denomination: 8, types: ["radiant"] })],
          condition: "The next time you hit, before the end of your next turn, an attacker whose attack Valorous Guard made miss, with a weapon or an Unarmed Strike",
          range: { value: null, units: "spec", special: "The creature hit" },
          noeffect: true,
          data: instant,
        }),
      );
    }
    if (this.legendary) {
      activities.push(itemHeal("As Terrible as the Dawn: Healing", DDBEnricherData.basicDamagePart({ number: 5, denomination: 6, types: ["healing"] }), {
        condition: "You are in the area of the Flame Strike cast from the shield: you regain these Hit Points instead of taking damage",
        selfTarget: true,
        data: instant,
      }));
    }
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const bonus = `${2 + this.bonus}`;
    return [
      {
        name: ShieldOfMariusRenathyr.GUARD,
        activityMatch: ShieldOfMariusRenathyr.GUARD,
        daeSpecialDurations: ["isAttacked"],
        options: {
          transfer: false,
          expiry: "turnEnd",
          description: `+${bonus} to AC against the triggering attack; remove it once that attack resolves. For a failed Dexterity saving throw, add ${bonus} to its total instead of applying this effect.`,
        },
        changes: [helper.signedAddChange(bonus, 20, "system.attributes.ac.bonus")],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return { ...this.rootOverride, retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    // the root carries every rarity's casts but builds at Rare
    if (this.isRoot) removeItemCasts(this.data, ["Flame Strike"]);
    setItemCastUses(this.data, { limited: ["Flame Strike"], period: "dusk" });
    setItemCastDetails(this.data, { "Flame Strike": { dc: 19 } });
  }

}
