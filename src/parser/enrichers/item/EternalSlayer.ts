import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import WeaponProperties from "./_WeaponProperties";
import { actionActivation, damagePatch } from "../data/ActivityShapes";

/**
 * Eternal Slayer (The Griffon's Saddlebag: Book Two), every sword record and the root: +2 and an extra
 * 1d6 fire and 1d6 slashing on a hit (DDB's). Held, it sheds bright light 20 feet and dim 20 more,
 * doubled in combat (a disabled effect to enable in combat). The extra damage doubles against an
 * aberration or fiend: a rule cannot see the target, so that is an attack beside the plain one, as
 * Giant Slayer. Its fire ignores resistance and immunity (dnd5e 6.1 damage rules), and a wooden
 * creature, object or structure takes the attack's maximum damage (an AC5e opt-in, or a macro
 * activity on the sword records).
 */
export default class EternalSlayer extends WeaponProperties {

  static VERSUS = "Against Aberrations and Fiends";

  get isWeapon(): boolean {
    return this.data.type === "weapon";
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    // the root is DDB's ammunition record, with no attack card for the macro to maximise
    if (!this.isWeapon) return [];
    const wooden = DDBEnricherData.maximumDamageActivity({
      condition: "When you hit a wooden creature, object or structure with the sword",
      parameters: { title: "Maximum Damage", thisItem: true },
    });
    const parts = [
      DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["fire"] }),
      DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["slashing"] }),
    ];
    return [
      {
        init: {
          name: EternalSlayer.VERSUS,
          type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
          id: utils.namedIDStub(EternalSlayer.VERSUS, { prefix: "ddbItem" }),
        },
        build: {
          generateAttack: true,
          generateDamage: true,
          generateActivation: true,
          generateConsumption: false,
          includeBaseDamage: true,
          damageParts: parts,
          activationOverride: actionActivation("Attacking an aberration or fiend: the extra fire and slashing damage is doubled"),
          noeffect: true,
        },
        overrides: {
          noConsumeTargets: true,
          noeffect: true,
          // the factory leaves attacks visible unattuned, as weapon swings; this one is the sword's magic
          requireMagic: true,
          data: { damage: damagePatch({ includeBase: true, parts }) } as Partial<I5eActivity>,
        },
      },
      wooden,
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const light = (name: string, bright: number, disabled: boolean, description: string): IDDBEffectHint => ({
      name,
      options: { transfer: true, disabled, durationSeconds: null, expiry: null, description },
      tokenChanges: [
        helper.upgradeChange(bright, 20, "token.light.bright"),
        helper.upgradeChange(bright * 2, 20, "token.light.dim"),
        helper.overrideChange("#ff8a3d", 20, "token.light.color"),
        helper.overrideChange("0.4", 20, "token.light.alpha"),
        helper.overrideChange("torch", 20, "token.light.animation.type"),
      ],
    });
    const lights = [
      light("Eternal Slayer: Flames", 20, false, "Flames lick the blade: bright light in a 20-foot radius and dim light for an additional 20 feet."),
      light("Eternal Slayer: Flames (In Combat)", 40, true, "In combat the flames' light doubles: bright light in a 40-foot radius and dim light for an additional 40 feet. Enable this effect while you're in combat."),
    ];
    // the ammunition root rolls no attacks for the damage rules to act on
    if (!this.isWeapon) return lights;
    return [
      // only the extra fire: the sword's own damage is slashing or piercing
      ...DDBEnricherData.ignoreDamageReductionEffect(`${this.data.name}: Ignore Damage Reduction`, "fire", {
        immunity: true,
        conditions: [this.selfIdentifierFilter],
      }),
      DDBEnricherData.maximumDamageEffect({
        name: "Eternal Slayer: Wooden Target",
        description: "A wooden creature, object or structure hit by the sword takes the attack's maximum damage.",
        condition: DDBEnricherData.ChangeHelper.ac5eSelfItemCondition(),
        optin: true,
      }),
      ...lights,
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        // the root is DDB's ammunition, whose consumable stub carries no attunement field, so its
        // activities' requireMagic would never hide them
        if (enricher.data.type !== "weapon" && !foundry.utils.getProperty(enricher.data, "system.attunement")) {
          foundry.utils.setProperty(enricher.data, "system.attunement", "required");
        }
      },
    };
  }

}
