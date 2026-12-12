import DDBEnricherData from "../data/DDBEnricherData";
import CrookedMoonRelic from "./_CrookedMoonRelic";
import { itemActivity, itemFeature, itemProperty, removeItemCasts, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { activityRange, feetRange, instantDuration, specialDuration, specialRange, targetPatch, templatePatch, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Idol of the Beast of Blight (The Crooked Moon Part One), a relic: a Spellcasting Focus whose spell
 * attack and save DC bonus DDB's records carry.
 *
 * - Rotting Touch (all): enchants your Unarmed Strike with an extra 1d6, 1d8 or 1d10 Necrotic by
 *   rarity; two more profiles also make it use Dexterity or Wisdom.
 * - Touch of Oblivion (all): a Bonus Action touch on a corpse under an hour dead makes the next
 *   Rotting Touch hit before the end of your next turn a Critical Hit (described).
 * - Hallucinatory Spores and Rot in the Flesh (Very Rare+): a Wisdom save at DC 16 + the bonus for
 *   2d6 Psychic and Disadvantage on attacks until the start of your next turn when you cast a spell;
 *   DDB's Barkskin cast on yourself once per dusk, with 1d8 Necrotic back at a melee attacker.
 * - Hollow with Rot (Legendary) is described.
 */
export default class IdolOfTheBeastOfBlight extends CrookedMoonRelic {

  static TOUCH = "Rotting Touch";

  static SPORES = "Hallucinatory Spores";

  get relicKey(): string {
    return "ddbIdolOfTheBeastOfBlight";
  }

  get rotDie(): number {
    return [6, 8, 10][this.bonus - 1] ?? 6;
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get clearAutoEffects(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const instant = { duration: instantDuration() } as Partial<I5eActivity>;
    const activities: IDDBAdditionalActivity[] = [
      itemActivity(IdolOfTheBeastOfBlight.TOUCH, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationCondition: "Enchant your Unarmed Strike while you hold the idol",
        data: {
          duration: specialDuration("While you hold the idol"),
          restrictions: weaponRestrictions({ allowMagical: true }),
        },
      }),
      itemFeature("Touch of Oblivion", {
        activationType: "bonus",
        condition: "Touch a creature dead for less than 1 hour (it rots to bone and can't be used again): your next Unarmed Strike hit with Rotting Touch before the end of your next turn is a Critical Hit",
        targetCreature: true,
        range: activityRange({ units: "touch", value: "" }),
      }),
    ];
    if (this.veryRare) {
      activities.push(
        itemProperty(IdolOfTheBeastOfBlight.SPORES, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
          save: { ability: ["wis"], dc: `${this.dc}` },
          damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["psychic"] })],
          condition: "When you cast a spell using a spell slot or from the idol: one creature you can see within 10 feet",
          range: feetRange("10"),
          data: instant,
        }),
        itemProperty("Rot in the Flesh: Retaliation", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
          damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["necrotic"] })],
          condition: "While Barkskin cast from the idol lasts, a creature hits you with a melee attack roll",
          range: specialRange("The creature that hit you"),
          noeffect: true,
          data: instant,
        }),
      );
    }
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const extraDamage = helper.unsignedAddChange(
      JSON.stringify({ number: 1, denomination: this.rotDie, bonus: "", types: ["necrotic"] }),
      20,
      "activities[attack].damage.parts",
    );
    // dnd5e's Unarmed Strike attack names Strength outright, so Dexterity and Wisdom are profiles
    // that set the attack's ability rather than extra choices dnd5e could weigh
    const effects: IDDBEffectHint[] = [
      {
        type: "enchant",
        name: IdolOfTheBeastOfBlight.TOUCH,
        activityMatch: IdolOfTheBeastOfBlight.TOUCH,
        changes: [
          helper.overrideChange(`{} (${IdolOfTheBeastOfBlight.TOUCH})`, 20, "name"),
          extraDamage,
        ],
        options: {
          durationSeconds: null,
          expiry: null,
          description: `Your Unarmed Strike deals an extra 1d${this.rotDie} Necrotic damage on a hit, using its usual ability.`,
        },
      },
      ...[["Dexterity", "dex"], ["Wisdom", "wis"]].map(([label, ability]) => ({
        type: "enchant",
        name: `${IdolOfTheBeastOfBlight.TOUCH} (${label})`,
        activityMatch: IdolOfTheBeastOfBlight.TOUCH,
        changes: [
          helper.overrideChange(`{} (${IdolOfTheBeastOfBlight.TOUCH})`, 20, "name"),
          helper.overrideChange(ability, 20, "activities[attack].attack.ability"),
          extraDamage,
        ],
        options: {
          durationSeconds: null,
          expiry: null,
          description: `Your Unarmed Strike uses your ${label} modifier for its attack and damage rolls, and deals an extra 1d${this.rotDie} Necrotic damage on a hit.`,
        },
      })),
    ];
    if (this.veryRare) {
      effects.push({
        name: IdolOfTheBeastOfBlight.SPORES,
        activityMatch: IdolOfTheBeastOfBlight.SPORES,
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: "sourceStart",
          description: "Disadvantage on attack rolls until the start of the idol holder's next turn.",
        },
        changes: [helper.ruleDisadvantageChange("attack")],
      });
    }
    return effects;
  }

  override get override(): IDDBOverrideData {
    return { ...this.rootOverride, retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    // the root carries every rarity's casts but builds at Rare
    if (this.isRoot) removeItemCasts(this.data, ["Barkskin"]);
    setItemCastUses(this.data, { limited: ["Barkskin"], period: "dusk" });
    setItemCastDetails(this.data, {
      Barkskin: {
        range: { value: "", units: "self" },
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }),
        }),
      },
    });
  }

}
