import DDBEnricherData from "../../data/DDBEnricherData";
import { enchantRestrictions } from "../../data/ActivityShapes";

/**
 * Agonizing Blast: an enchant rider adding the Charisma modifier to a cantrip's damage. In 2014
 * it always targets Eldritch Blast; the 2024 invocation is repeatable and DDB names each pick
 * after its cantrip ("Agonizing Blast (Eldritch Blast)"), so the target is read from the name.
 * The character importer's enchantment step applies it to that cantrip. The Eldritch Blast spell
 * is a plain attack, so the enchantment is the only source of the bonus damage.
 */
export default class EldritchInvocationsAgonizingBlast extends DDBEnricherData {

  static ACTIVITY_ID = "ddbAgonBlastEn01";

  static EFFECT_ID = "ddbAgonBlastEf01";

  static ADVANCEMENT_ID = "ddbAgonBlastAdv1";

  /** The 2014 enchantment the Modify Item advancement applies, a copy no activity links. */
  static ADVANCEMENT_EFFECT_ID = "ddbAgonBlastAe01";

  /** The cantrip named in the 2024 pick, Eldritch Blast for the 2014 invocation. */
  get targetCantrip(): string {
    return this.name.match(/\(([^)]+)\)/)?.[1]?.trim() ?? "Eldritch Blast";
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Make Agonizing",
      id: EldritchInvocationsAgonizingBlast.ACTIVITY_ID,
      activationType: "special",
      activationCondition: `Applied to ${this.targetCantrip} on import; apply to another warlock cantrip by hand`,
      targetType: "self",
      data: {
        restrictions: enchantRestrictions({ type: "spell", allowMagical: true }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const [effect] = this.enchantEffects;
    if (!this.is2014) return [effect];
    const advancementEffect = DDBEnricherData.modifyItemEffectCopy(effect, EldritchInvocationsAgonizingBlast.ADVANCEMENT_EFFECT_ID);
    return [effect, advancementEffect];
  }

  /** The enchantment the enchant activity applies. */
  get enchantEffects(): IDDBEffectHint[] {
    return [
      {
        name: "Agonizing Blast",
        type: "enchant",
        activityMatch: "Make Agonizing",
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("{} [Agonizing]", 20, "name"),
          DDBEnricherData.ChangeHelper.addChange("@abilities.cha.mod", 20, "system.damage.bonus"),
        ],
        options: {
          description: "Agonizing Blast: add your Charisma modifier to the damage this cantrip deals on a hit.",
        },
        data: {
          _id: EldritchInvocationsAgonizingBlast.EFFECT_ID,
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    const name = this.ddbParser.isMuncher
      ? this.name.split("(")[0].trim()
      : this.name;
    const flags: IDDBImporterFlags = this.ddbParser.isMuncher
      ? {}
      : {
        transferEnchantment: {
          targetItemName: this.targetCantrip,
          effectId: EldritchInvocationsAgonizingBlast.EFFECT_ID,
          activityId: EldritchInvocationsAgonizingBlast.ACTIVITY_ID,
        },
      };
    return {
      data: {
        name,
        "system.prerequisites.repeatable": true,
        flags: {
          ddbimporter: {
            originalName: name,
            ...flags,
          },
        },
      },
    };
  }

  /**
   * The 2014 invocation always changes Eldritch Blast, so a compendium copy applies it there through
   * a Modify Item advancement. The 2024 one is applied to a cantrip the player picks.
   */
  override get additionalAdvancements(): I5eAdvancement[] {
    if (!this.is2014) return [];
    return [
      this.modifyItemAdvancement({
        id: EldritchInvocationsAgonizingBlast.ADVANCEMENT_ID,
        name: "Agonizing Eldritch Blast",
        level: 1,
        effectId: EldritchInvocationsAgonizingBlast.ADVANCEMENT_EFFECT_ID,
        identifiers: ["spell:eldritch-blast"],
      }),
    ];
  }

}
