import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemCast, itemCheck, itemFeature, itemUses, setItemCastCharges, setItemCastDetails, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Flamefriend Lantern (Tal'Dorei Campaign Setting Reborn): attuning needs a DC 10 Charisma check to bond
 * with its fire spirit (Disadvantage after angering it, until amends are made). The lantern glows on
 * request (no action), bright light up to 60 feet and dim light as far again; produce flame at will,
 * with Wisdom as the spellcasting ability. Elemental Essence, an action once per dawn (the item's use,
 * kept spent across a re-import), grants one of three for 1 hour: fire resistance, fire damage equal
 * to your proficiency bonus to a creature that hits you with a melee attack (Fiery Retort), or one
 * casting of burning hands at 3rd level (DC 15): that choice is the cast, spending the same use.
 */
export default class FlamefriendLantern extends DDBEnricherData {

  static ESSENCE = "Elemental Essence";

  static GLOW = "Glow";

  override get activity(): IDDBActivityData {
    return {
      name: FlamefriendLantern.ESSENCE,
      activationType: "action",
      activationCondition: "Choose fire resistance or Fiery Retort for 1 hour (choosing burning hands is its cast, which spends this use instead)",
      addItemConsume: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: { value: "1", units: "hour", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    const bond = itemCheck("Attune: Bond with the Spirit", {
      ability: "cha",
      dc: "10",
      activationType: "special",
      condition: "To attune; with Disadvantage after angering the spirit, until you make amends",
      self: true,
    });
    return [
      // made before attuning, so not hidden on an unattuned lantern as its magic is
      { ...bond, overrides: { ...bond.overrides, data: { ...bond.overrides?.data, visibility: { requireMagic: false } as I5eActivity["visibility"] } } },
      itemFeature(FlamefriendLantern.GLOW, {
        condition: "Ask the spirit to glow (no action): bright light in a radius of your choice up to 60 feet, and dim light as far again",
        duration: { value: "", units: "spec", special: "Until you ask it to stop" },
        effects: true,
      }),
      itemActivity("Fiery Retort", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        data: {
          damage: { parts: [DDBEnricherData.basicDamagePart({ customFormula: "@prof", type: "fire" })] },
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }, {
        activationOverride: { type: "special", value: null, condition: "While the Fiery Retort benefit lasts: a creature hits you with a melee attack" },
        rangeOverride: { override: true, value: null, units: "spec", special: "The creature that hit you" },
        targetOverride: { override: true, affects: { count: "1", type: "creature", choice: false }, template: {} } as IDDBActivityBuild["targetOverride"],
      }),
      ...(shipped.includes("Produce Flame") ? [] : [itemCast("Produce Flame")]),
      ...(shipped.includes("Burning Hands") ? [] : [itemCast("Burning Hands", { dc: 15, level: 3, charges: 1 })]),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { unlimited: ["Produce Flame"] });
    // choosing burning hands as the Essence's benefit is the cast, so it spends the Essence's dawn use
    setItemCastCharges(this.data, [{ spell: "Burning Hands", charges: 1 }]);
    setItemCastDetails(this.data, {
      "Burning Hands": {
        dc: 15,
        level: 3,
        activation: { type: "action", value: 1, condition: "Elemental Essence's third benefit, in place of the other two: one casting, within the hour" },
      },
    });
    for (const activity of Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})) {
      if (activity.type === "cast" && activity.name?.startsWith("Produce Flame")) {
        foundry.utils.setProperty(activity, "spell.ability", "wis");
      }
    }
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Flamefriend Lantern: Glow",
        activityMatch: FlamefriendLantern.GLOW,
        tokenChanges: [
          helper.upgradeChange(60, 20, "token.light.bright"),
          helper.upgradeChange(120, 20, "token.light.dim"),
        ],
        options: { transfer: false, durationSeconds: null, expiry: null, description: "The lantern sheds bright light up to 60 feet and dim light for the same distance beyond." },
      },
      {
        name: "Flamefriend Lantern: Fire Resistance",
        activityMatch: FlamefriendLantern.ESSENCE,
        changes: [helper.damageResistanceChange("fire")],
        options: { transfer: false, durationSeconds: 3600, description: "Resistance to fire damage." },
      },
      {
        name: "Flamefriend Lantern: Fiery Retort",
        activityMatch: FlamefriendLantern.ESSENCE,
        options: { transfer: false, durationSeconds: 3600, description: "A creature that hits you with a melee attack takes fire damage equal to your proficiency bonus (Fiery Retort)." },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

}
