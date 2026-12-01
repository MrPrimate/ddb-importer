import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemCast, litWeaponEnchantment, setItemCastDetails, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Duskcrusher (Explorer's Guide to Wildemount): a bonus action summons a radiant warhammer head that
 * sheds sunlight (bright 15 feet, dim 15 more) until an action dismisses it. With the head active it
 * is a +2 warhammer dealing radiant damage (DDB's modifiers, which apply always: without the head it
 * is a rod, not a weapon), an extra 1d8 radiant against undead (the parser's restricted attack), and
 * an action casts sunbeam (save DC 15) once per dawn from its own use: a munch that ships the spell
 * clears the item's uses, so the item keeps none.
 */
export default class Duskcrusher extends DDBEnricherData {

  static HEAD = "Radiant Head";

  static SPELL = "Sunbeam";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(Duskcrusher.HEAD, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationType: "bonus",
        activationCondition: "While grasping the rod; an action makes the head disappear",
        data: {
          enchant: { self: true },
          restrictions: { type: "weapon", allowMagical: true },
          duration: { value: "", units: "spec", special: "Until you use an action to make the head disappear" },
        },
      }),
      ...(shippedItemSpellNames(this).includes(Duskcrusher.SPELL) ? [] : [itemCast(Duskcrusher.SPELL, { dc: 15, perPeriod: "dawn" })]),
    ];
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastUses(data, { limited: [Duskcrusher.SPELL], period: "dawn" });
    setItemCastDetails(data, {
      [Duskcrusher.SPELL]: { dc: 15, activation: { type: "action", value: 1, condition: "While holding the weapon with its radiant head active" } },
    });
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true, uses: { spent: 0, max: "", recovery: [] } };
  }

  override get effects(): IDDBEffectHint[] {
    return litWeaponEnchantment({
      name: "Duskcrusher: Radiant Head",
      activity: Duskcrusher.HEAD,
      endName: "Dismiss Head",
      // the head is summoned with a bonus action and dismissed with an action
      changes: [DDBEnricherData.ChangeHelper.overrideChange("action", 20, "activities[enchant].activation.type")],
      light: { bright: 15, dim: 30, color: "#fff4c2" },
      description: "A warhammer head of crackling radiance springs from the rod, shedding bright light (sunlight) in a 15-foot radius and dim light for an additional 15 feet.",
    });
  }

}
