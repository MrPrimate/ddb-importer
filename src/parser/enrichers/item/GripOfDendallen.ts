import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemProperty, setItemCastDetails } from "./_ItemActivities";
import { activityRange, damagePatch, instantDuration, permanentDuration, specialDuration, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Grip of Dendallen (The Griffon's Saddlebag: Book One): while worn, your Unarmed Strikes deal 1d6
 * Necrotic damage instead of Bludgeoning (Rotting Grip, an enchantment of your Unarmed Strike applied
 * on a character import; a monk keeps the Martial Arts die and only turns it Necrotic), maximized
 * against a plant or Plant creature (an AC5e rule on the Unarmed Strike, and a macro activity for
 * plants that are not creatures or tables without AC5e). Blight (range Touch), contagion and vampiric
 * touch, once each per dusk (DDB's casts), save DC 16 and +8 to hit. Curse: putting them on forces a
 * DC 16 Wisdom save, 4d6 Piercing damage and cursed on a failure (Curse); the cursed hands rot, giving
 * Disadvantage on Charisma checks, and after each Long Rest's healing deal 1d6 Necrotic damage
 * (Rotting Flesh).
 */
export default class GripOfDendallen extends DDBEnricherData {

  static GRIP = "Rotting Grip";
  static GRIP_ACTIVITY_ID = utils.namedIDStub(GripOfDendallen.GRIP, { prefix: "ddbItem" });
  static GRIP_EFFECT_ID = utils.namedIDStub(GripOfDendallen.GRIP, { prefix: "ench", postfix: "ef" });
  static CURSE = "Curse";

  override get activity(): IDDBActivityData {
    return {
      name: GripOfDendallen.CURSE,
      activationType: "special",
      activationCondition: "You pull the gloves over your hands for the first time. On a success you know the curse and can remove them at once",
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      overrideTarget: true,
      data: {
        damage: damagePatch({ onSave: "none", parts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, type: "piercing" })] }),
        duration: specialDuration("Until a Remove Curse spell or similar magic"),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(GripOfDendallen.GRIP, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationCondition: "Enchant your Unarmed Strike while you wear the gloves",
        data: {
          duration: permanentDuration(),
          restrictions: weaponRestrictions({ categories: ["natural"], allowMagical: true }),
        },
      }),
      itemProperty("Rotting Flesh", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationType: "longRest",
        condition: "Cursed by the gloves: immediately after you regain all lost Hit Points at the end of a Long Rest",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "necrotic" })],
        selfTarget: true,
        noeffect: true,
        data: { duration: instantDuration() },
      }),
      DDBEnricherData.maximumDamageActivity({
        condition: "When you hit a plant or Plant creature with an Unarmed Strike",
        parameters: {
          title: "Maximum Damage",
          sources: [{ type: "weapon" }],
          activityTypes: ["attack"],
        },
      }),
    ];
  }

  /**
   * A monk's Unarmed Strike already carries the Martial Arts die in its base damage, so on a monk's
   * import the gloves only change the damage type. The munch reads the mule character.
   */
  get keepsMartialArtsDie(): boolean {
    return !this.ddbParser?.isMuncher && this.hasClassFeature({ featureName: "Martial Arts", className: "Monk" });
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const die = this.keepsMartialArtsDie
      ? []
      : [
        helper.overrideChange("true", 30, "system.damage.base.custom.enabled"),
        helper.overrideChange("1d6 + @mod", 30, "system.damage.base.custom.formula"),
      ];
    return [
      {
        type: "enchant",
        name: GripOfDendallen.GRIP,
        activityMatch: GripOfDendallen.GRIP,
        changes: [
          helper.overrideChange("{} (Rotting Grip)", 30, "name"),
          ...die,
          helper.addChange("necrotic", 30, "system.damage.base.types"),
          helper.addChange("-bludgeoning", 31, "system.damage.base.types"),
        ],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "While you wear the Grip of Dendallen, your Unarmed Strikes deal 1d6 Necrotic damage instead of Bludgeoning damage. A monk keeps their Martial Arts die.",
        },
        data: { _id: GripOfDendallen.GRIP_EFFECT_ID },
      },
      {
        name: "Grip of Dendallen: Rotting Hands",
        activityMatch: GripOfDendallen.CURSE,
        changes: [helper.abilityCheckRollModeChange("cha", helper.DISADVANTAGE)],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Cursed: the gloves can't be removed without a Remove Curse spell or similar magic. Your rotting hands give you Disadvantage on Charisma checks, and you take 1d6 Necrotic damage after the healing of each Long Rest. Once removed, the rot fades over 1d4 days.",
        },
      },
      DDBEnricherData.maximumDamageEffect({
        name: "Grip of Dendallen: Plants",
        description: "Your Unarmed Strikes deal maximum damage to Plant creatures.",
        condition: "item.identifier === 'unarmed-strike' && opponentActor.creatureType.includes('plant')",
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    const transfer: IDDBImporterTransferEnchantmentFlags = {
      targetItemMatches: [
        { field: "type", value: "weapon" },
        // the character's Unarmed Strike, not every natural weapon (a bite or claws)
        { field: "system.identifier", value: "unarmed-strike" },
      ],
      effectId: GripOfDendallen.GRIP_EFFECT_ID,
      activityId: GripOfDendallen.GRIP_ACTIVITY_ID,
    };
    return {
      data: {
        flags: {
          ddbimporter: this.ddbParser.isMuncher ? {} : { transferEnchantment: transfer },
        },
      },
    };
  }

  override async cleanup(): Promise<void> {
    const details = { dc: 16, attack: 8 };
    setItemCastDetails(this.data, {
      "Blight": { ...details, range: activityRange({ units: "touch", value: "" }) },
      "Contagion": details,
      "Vampiric Touch": details,
    });
  }

}
