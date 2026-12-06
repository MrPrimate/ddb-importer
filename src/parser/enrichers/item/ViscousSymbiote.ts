import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemFeature, itemProperty } from "./_ItemActivities";
import { rarityAtLeast, rarityValue } from "./_RarityTier";

/**
 * Viscous Symbiote (Heliana's Guide to Monster Hunting: Part 2); the records print the variants
 * unevenly (the Rare one none, Very Rare only its own), so benefits are read by the record's
 * rarity. While attuned, Armhancements treats a d20 of 7 or lower as an 8 on Strength checks
 * (Athletics included), and Malleable Skin gives 5 feet more reach on your turn (described). Very
 * Rare and Legendary give 3 (5) temporary hit points at the start of each turn (described) and
 * Claws, an enchantment of your Unarmed Strike: 2d4 + your Strength modifier slashing instead of
 * bludgeoning. Legendary adds Mask, a reaction when initiative is rolled, once per dawn: Advantage
 * on initiative and Dexterity saves and 30-foot blindsight for a minute; and Reactive Tentacles, a
 * reaction melee attack at +9 for 2d8 piercing against an attacker within 10 feet. DDB's unsuffixed
 * record reads as Rare.
 */
export default class ViscousSymbiote extends DDBEnricherData {

  static CLAWS = "Claws";

  static MASK = "Mask";

  get recordName(): string {
    return this.ddbParser?.originalName ?? this.name;
  }

  atLeast(tier: "very rare" | "legendary"): boolean {
    return rarityAtLeast(this.recordName, tier, "rare");
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const result: IDDBAdditionalActivity[] = [];
    if (this.atLeast("very rare")) {
      result.push(itemActivity(ViscousSymbiote.CLAWS, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationCondition: "Enchant your Unarmed Strike while attuned to the symbiote",
        data: {
          duration: { value: "", units: "perm", special: "", override: true },
          restrictions: { type: "weapon", categories: ["natural"], allowMagical: true },
        },
      }));
    }
    if (this.atLeast("legendary")) {
      result.push(
        itemFeature(ViscousSymbiote.MASK, {
          activationType: "reaction",
          condition: "Initiative is rolled: the oil covers your face",
          period: "dawn",
          duration: { value: "1", units: "minute" },
          effects: true,
        }),
        itemProperty("Reactive Tentacles", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
          damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, types: ["piercing"] })],
          activationType: "reaction",
          condition: "You are the target of a melee attack by an attacker you can see within 10 feet: attack it immediately after its attack concludes",
          range: { value: "10", units: "ft" },
          noeffect: true,
          data: {
            attack: { ability: "none", bonus: "9", flat: true, type: { value: "melee", classification: "weapon" } },
            visibility: { requireMagic: true },
            duration: { value: "", units: "inst", special: "", override: true },
          } as Partial<I5eActivity>,
        }),
      );
    }
    return result;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const tempHP = this.atLeast("very rare")
      ? ` You gain ${rarityValue(this.recordName, { "very rare": "3", legendary: "5" })} temporary hit points at the start of each of your turns.`
      : "";
    const result: IDDBEffectHint[] = [{
      name: "Viscous Symbiote",
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: `Armhancements: when you make a Strength check, you can treat a d20 roll of 7 or lower as an 8. Malleable Skin: your melee attacks on your turn have 5 feet more reach.${tempHP}`,
      },
      changes: [
        helper.upgradeChange("8", 20, "system.abilities.str.check.roll.min"),
        helper.upgradeChange("8", 20, "system.skills.ath.roll.min"),
      ],
    }];
    if (this.atLeast("very rare")) {
      result.push({
        type: "enchant",
        name: ViscousSymbiote.CLAWS,
        activityMatch: ViscousSymbiote.CLAWS,
        // dnd5e adds @mod to a weapon's base damage only when the formula lacks it
        changes: [
          helper.overrideChange("{} (Symbiote Claws)", 30, "name"),
          helper.overrideChange("true", 30, "system.damage.base.custom.enabled"),
          helper.overrideChange("2d4 + @mod", 30, "system.damage.base.custom.formula"),
          // the text names Strength, which a Monk's unarmed strike would otherwise swap for Dexterity
          helper.overrideChange("str", 30, "activities[attack].attack.ability"),
          helper.addChange("slashing", 30, "system.damage.base.types"),
          helper.addChange("-bludgeoning", 31, "system.damage.base.types"),
        ],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "Tar-coated claws: your unarmed strikes deal 2d4 + your Strength modifier slashing damage instead of bludgeoning.",
        },
        data: { _id: utils.namedIDStub(ViscousSymbiote.CLAWS, { prefix: "ench", postfix: "ef" }) },
      });
    }
    if (this.atLeast("legendary")) {
      result.push({
        name: "Viscous Symbiote: Mask",
        activityMatch: ViscousSymbiote.MASK,
        options: { transfer: false, durationSeconds: null, expiry: null, description: "Advantage on initiative and Dexterity saving throws, and blindsight out to 30 feet." },
        changes: [
          helper.advantageInitiativeChange(),
          helper.advantageAbilitySaveChange("dex"),
          helper.upgradeChange("30", 20, "system.attributes.senses.ranges.blindsight"),
        ],
      });
    }
    return result;
  }

}
