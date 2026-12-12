import DDBEnricherData from "../data/DDBEnricherData";
import { dropAutoChanges, itemActivity, itemFeature, itemProperty, offMidiHitPath, setItemCastDetails } from "./_ItemActivities";
import { activityDuration, instantDuration, permanentDuration, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Tectonic Gauntlets (The Griffon's Saddlebag: Book One, cursed): 15 charges, 1d10 + 5 back at dawn
 * (DDB's). Your fist Unarmed Strikes roll 1d8 (Stone Fists, an enchantment on the Unarmed Strike; double
 * damage to objects is description only). An Unarmed Strike can spend up to 5 charges for 5 feet of
 * reach each (Extended Reach). On a hit, up to 3 charges add 1d8 Bludgeoning each and force a DC 18
 * Strength save against a 5-foot push (Powerglove, in place of DDB's save, which also rolled the shunt's
 * 1d10 Force). The geomancy casts are DDB's at save DC 18. Once per Short or Long Rest, a Magic action
 * wraps you in stone for 1 hour (Tectonic Plate Armor: Bludgeoning, Piercing and Slashing Resistance,
 * Speed halved, Disadvantage on Dexterity checks and saves, a 30-foot Burrow Speed); ending it while
 * burrowed shunts you out for 1d10 Force (Shunted Out). The curse's Intelligence -4 (to a minimum of 7)
 * and Speed -5 outlast attunement, so they are an applied effect (Curse: Sluggish, used on attuning) to
 * remove with the curse, in place of DDB's transferring Intelligence change.
 */
export default class TectonicGauntlets extends DDBEnricherData {

  static FISTS = "Stone Fists";

  static PLATE = "Tectonic Plate Armor";

  static CURSE = "Curse: Sluggish";

  static SPELLS = ["Earthquake", "Move Earth", "Shatter", "Spike Growth", "Wall of Stone"];

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const reach = itemFeature("Extended Reach", {
      charges: "1",
      condition: "When you make an Unarmed Strike with your fists: your reach extends by 5 feet for each charge spent, up to 5",
    });
    foundry.utils.mergeObject(reach.overrides as object, { addScalingMode: "amount", addScalingFormula: "1", addConsumptionScalingMax: "5" });
    return [
      itemActivity(TectonicGauntlets.FISTS, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationType: "special",
        activationCondition: "While wearing the gauntlets: enchant your Unarmed Strike",
        data: {
          duration: permanentDuration(),
          restrictions: weaponRestrictions({ allowMagical: true }),
        },
      }),
      reach,
      offMidiHitPath(itemProperty("Powerglove", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "You hit a target with an Unarmed Strike: spend up to 3 charges for an extra 1d8 Bludgeoning damage each. The damage applies either way; on a failed save the target is pushed 5 feet away from you",
        charges: "1",
        scalingMax: "3",
        save: { ability: ["str"], dc: "18" },
        onSave: "full",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["bludgeoning"], scalingMode: "whole", scalingNumber: 1 })],
        noeffect: true,
        data: { duration: instantDuration() },
      })),
      itemFeature(TectonicGauntlets.PLATE, {
        activationType: "action",
        period: "sr",
        duration: activityDuration({ units: "hour", value: "1" }),
        effects: true,
        condition: "Rocks envelop your body. You can end this early as a Bonus Action. While enveloped you burrow through nonmagical, unworked earth and stone without disturbing it",
      }),
      itemFeature(TectonicGauntlets.CURSE, {
        effects: true,
        duration: permanentDuration(),
        condition: "You attune to the gauntlets: the curse lasts even if the attunement ends, until removed by an effect such as greater restoration or remove curse",
      }),
      itemProperty("Shunted Out", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "You end Tectonic Plate Armor while burrowed: you are shunted to the nearest unoccupied space",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, types: ["force"] })],
        selfTarget: true,
        noeffect: true,
        data: { duration: instantDuration() },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        type: "enchant",
        name: "Tectonic Gauntlets: Stone Fists",
        activityMatch: TectonicGauntlets.FISTS,
        // above Martial Arts' custom die (priority 10); a higher die stays the monk's choice to remove this
        changes: [
          helper.overrideChange("{} (Stone Fists)", 30, "name"),
          helper.overrideChange("true", 30, "system.damage.base.custom.enabled"),
          helper.overrideChange("1d8 + @mod", 30, "system.damage.base.custom.formula"),
        ],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "Unarmed Strikes with your fists deal 1d8 Bludgeoning damage instead of their usual damage (unless it's already higher), and double damage to objects and structures.",
        },
      },
      {
        name: "Tectonic Gauntlets: Tectonic Plate Armor",
        activityMatch: TectonicGauntlets.PLATE,
        changes: [
          helper.unsignedAddChange("bludgeoning", 20, "system.traits.dr.value"),
          helper.unsignedAddChange("piercing", 20, "system.traits.dr.value"),
          helper.unsignedAddChange("slashing", 20, "system.traits.dr.value"),
          // walking Speed only: the movement multiplier would halve the Burrow Speed too
          helper.multiplyChange("0.5", 30, "system.attributes.movement.speeds.walk"),
          helper.upgradeChange("30", 20, "system.attributes.movement.speeds.burrow"),
          helper.abilityCheckRollModeChange("dex", helper.DISADVANTAGE),
          helper.abilitySaveRollModeChange("dex", helper.DISADVANTAGE),
        ],
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "Resistance to Bludgeoning, Piercing and Slashing damage, Speed halved, Disadvantage on Dexterity checks and saving throws, and a 30-foot Burrow Speed through nonmagical, unworked earth and stone. End it early as a Bonus Action.",
        },
      },
      {
        name: "Tectonic Gauntlets: Curse: Sluggish",
        activityMatch: TectonicGauntlets.CURSE,
        // walking Speed only, so the plate armor's 30-foot burrow is untouched, and after its halving
        // (priority 30), which keeps the speed whole: dnd5e does not round speeds
        changes: [
          helper.addChange("-5", 40, "system.attributes.movement.speeds.walk"),
          helper.clampedSubtractChange(4, 7, 2, "system.abilities.int.value"),
        ],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "While cursed, your Speed is reduced by 5 feet and your Intelligence score by 4, to a minimum of 7. The curse remains even if attunement ends, until removed.",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    dropAutoChanges(this.data, ["system.abilities.int.value"]);
    // the Intelligence change was the whole of DDB's effect
    this.data.effects = (this.data.effects ?? []).filter((effect: I5eEffectData) => effect.name !== this.data.name
      || ((foundry.utils.getProperty(effect, "system.changes") as unknown[] | undefined)?.length ?? 0) > 0);
    setItemCastDetails(this.data, Object.fromEntries(TectonicGauntlets.SPELLS.map((spell) => [spell, { dc: 18 }])));
  }

}
