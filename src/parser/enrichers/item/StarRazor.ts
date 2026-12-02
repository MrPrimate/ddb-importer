import DDBEnricherData from "../data/DDBEnricherData";
import { artifactStage, dropOwnUseCastFallbacks, finishOwnUseCasts, itemActivity, itemProperty, litWeaponEnchantment, ownUseCastFallbacks, ownUseCasts } from "./_ItemActivities";

/**
 * Star Razor, a Vestige of Divergence (Tal'Dorei Campaign Setting Reborn; Dormant, Awakened, Exalted,
 * the unsuffixed record carrying the exalted text): a longsword that glows on its command word (a
 * bonus action, until spoken again, dropped or sheathed), shedding bright light for 20 feet and dim
 * for 20 more. Only while it glows does it have its +1, +2 or +3 bonus and give resistance to
 * radiant damage: a self enchantment setting the bonus, with the light and resistance as its rider
 * on the wielder (DDB's bonus and resistance applied always). Casts once per dawn each from its own
 * use, as an action: faerie fire (DC 13, 15, 17), see invisibility from awakened, fly from exalted
 * (a "Cast" utility per spell stands in when the spell is not in the compendium).
 * Awakened: a reaction burst of radiance against a creature within 5 feet that hits you with a
 * melee attack, 1d8 radiant (1d12 exalted, with a teleport of up to 15 feet as part of it), in
 * place of DDB's restricted attack.
 */
export default class StarRazor extends DDBEnricherData {

  static GLOW = "Speak Galas-var";

  get stage(): number {
    return artifactStage(this.ddbParser?.originalName ?? this.name);
  }

  get casts(): Parameters<typeof ownUseCasts>[1] {
    const dc = [13, 15, 17][this.stage];
    const action = { type: "action" as const, value: 1, condition: "Requires no components" };
    return [
      { spell: "Faerie Fire", dc, activation: action },
      ...(this.stage >= 1 ? [{ spell: "See Invisibility", dc, activation: action }] : []),
      ...(this.stage >= 2 ? [{ spell: "Fly", dc, activation: action }] : []),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(StarRazor.GLOW, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationType: "bonus",
        activationCondition: "While holding the sword; it ends when you speak the word again, or drop or sheathe the sword",
        data: {
          enchant: { self: true },
          restrictions: { type: "weapon", allowMagical: true },
          duration: { value: "", units: "spec", special: "Until you speak the command word again, or drop or sheathe the sword" },
        },
      }),
      ...ownUseCastFallbacks(this.casts),
      ...ownUseCasts(this, this.casts),
      ...(this.stage >= 1
        ? [itemProperty("Burst of Radiance", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
          damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: this.stage >= 2 ? 12 : 8, type: "radiant" })],
          activationType: "reaction",
          condition: `A creature within 5 feet of you hits you with a melee attack${this.stage >= 2 ? "; you can also teleport to an unoccupied space you can see within 15 feet" : ""}`,
          range: { value: "5", units: "ft" },
          data: { duration: { value: "", units: "inst", special: "", override: true } as I5eActivity["duration"] },
        })]
        : []),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const [enchantment, light] = litWeaponEnchantment({
      name: "Star Razor: Glowing",
      activity: StarRazor.GLOW,
      endName: "Speak Galas-var Again",
      changes: [helper.overrideChange(`${this.stage + 1}`, 20, "system.magicalBonus")],
      light: { bright: 20, dim: 40, color: "#a8c8ff" },
      description: `The sword glows pale blue, shedding bright light in a 20-foot radius and dim light for an additional 20 feet. While it glows it has a +${this.stage + 1} bonus to attack and damage rolls, and you have resistance to radiant damage.`,
    });
    return [enchantment, { ...light, changes: [helper.damageResistanceChange("radiant")] }];
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, this.casts);
    dropOwnUseCastFallbacks(this, this.casts);
  }

  override get override(): IDDBOverrideData {
    return {
      retainActivityUseSpent: true,
      func: ({ enricher }) => {
        const system = enricher.data.system as { magicalBonus?: number | string | null; activities?: Record<string, I5eActivity> };
        // the bonus applies only while the sword glows, through the enchantment
        system.magicalBonus = null;
        for (const [id, activity] of Object.entries(system.activities ?? {})) {
          if (activity.name?.startsWith("Restriction: as a reaction")) delete system.activities![id];
        }
      },
    };
  }

}
