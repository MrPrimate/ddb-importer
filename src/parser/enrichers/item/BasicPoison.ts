import DDBEnricherData from "../data/DDBEnricherData";
import { riders } from "../data/SelfEnchant";
import { itemActivityId, itemProperty, itemText } from "./_ItemActivities";

/**
 * Basic Poison (the 2024 record) and Poison, Basic (vial) (the 2014 one): one vial coats a weapon or up
 * to three pieces of ammunition for 1 minute. Coating spends the vial and is an enchantment of the
 * weapon or ammunition, so the poison's roll appears there as a rider rather than on the vial. The
 * 2014 poison asks for a DC 10 Constitution save against 1d4 poison on every hit; the 2024 one deals
 * an extra 1d4 poison once, when the coated item deals piercing or slashing damage. One enchantment
 * restriction cannot take both a weapon and ammunition, so each has its own activity. The vial stays
 * at quantity 0 once spent: dnd5e would otherwise delete the last vial before its coating applies.
 * Coated ammunition carries the rider itself, which the firing weapon's attack never uses, so it is
 * used from the ammunition after a hit. The coat's limits (stack size, the 2014 damage types, one
 * target per use, a re-coat replacing the old one) are enforced by `hooks/init/coatingEnchantment.ts`.
 */
const DURATION: I5eActivityDuration = { value: "1", units: "minute", special: "", override: true };

export default class BasicPoison extends DDBEnricherData {

  static WEAPON = "Coat Weapon";

  static AMMUNITION = "Coat Ammunition";

  static SAVE = "Poison Save";

  static DAMAGE = "Poison Damage";

  get activationType(): TActivationCost {
    return (/\bbonus action\b/i).test(itemText(this)) ? "bonus" : "action";
  }

  get riderName(): string {
    return this.is2014 ? BasicPoison.SAVE : BasicPoison.DAMAGE;
  }

  /** The coat's cost, timing and reach; only the restriction differs between weapon and ammunition. */
  coat(restrictions: Record<string, unknown>, condition = ""): IDDBActivityData {
    return {
      activationType: this.activationType,
      activationCondition: condition,
      addItemConsume: true,
      itemConsumeValue: "1",
      noTemplate: true,
      data: {
        duration: { ...DURATION },
        range: { value: null, units: "touch", special: "", override: true },
        restrictions: { allowMagical: true, ...restrictions },
      },
    };
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: BasicPoison.WEAPON,
      ...this.coat({ type: "weapon" }, this.is2014 ? "A slashing or piercing weapon" : ""),
    };
  }

  // the parse's own save or damage roll would be a second, always-visible copy of the poison
  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const poison = DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: ["poison"] });
    const instant = { duration: { value: "", units: "inst", special: "", override: true } as I5eActivityDuration };
    const rider = this.is2014
      ? itemProperty(BasicPoison.SAVE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], formula: "10" },
        damageParts: [poison],
        onSave: "none",
        condition: "When the coated weapon or ammunition hits a creature",
        range: { value: null, units: "any" },
        data: instant,
      })
      : itemProperty(BasicPoison.DAMAGE, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [poison],
        condition: "When a creature takes Piercing or Slashing damage from the coated weapon or ammunition; the coating then ends",
        range: { value: null, units: "any" },
        data: instant,
      });
    return [
      {
        init: { name: BasicPoison.AMMUNITION, type: DDBEnricherData.ACTIVITY_TYPES.ENCHANT, id: itemActivityId(BasicPoison.AMMUNITION) },
        build: { generateActivation: true, generateConsumption: false, generateRange: true },
        overrides: this.coat(
          { type: "consumable", categories: ["ammo"] },
          "Up to three pieces of ammunition (split a larger stack first); after a hit with one, use its "
            + `${this.riderName} activity, as the firing weapon's attack does not`,
        ),
      },
      rider,
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Basic Poison Coating",
      type: "enchant",
      activitiesMatch: [BasicPoison.WEAPON, BasicPoison.AMMUNITION],
      changes: [
        DDBEnricherData.ChangeHelper.overrideChange("{} (Poisoned)", 20, "name"),
        DDBEnricherData.ChangeHelper.overrideChange(`{} On Hit: use the ${this.riderName} activity.`, 20, "activities[attack].description.chatFlavor"),
      ],
      data: {
        system: { magical: false },
        flags: {
          ddbimporter: {
            ...riders({ activities: [itemActivityId(this.riderName)] }),
            // hooks/init/coatingEnchantment.ts: one weapon (2014: slashing or piercing) or three pieces
            coating: {
              weapon: { maxQuantity: 1, ...(this.is2014 ? { damageTypes: ["piercing", "slashing"] } : {}) },
              consumable: { maxQuantity: 3 },
            },
          },
        },
      },
    }];
  }

  override get override(): IDDBOverrideData {
    return {
      spendOwnQuantity: true,
      trackingEffect: false,
    };
  }

}
