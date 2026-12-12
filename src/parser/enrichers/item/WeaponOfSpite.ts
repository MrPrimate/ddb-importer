import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";
import utils from "../../../lib/Utils";
import WeaponProperties from "./_WeaponProperties";
import { actionActivation, attackPatch, damagePatch } from "../data/ActivityShapes";

/**
 * Weapon of Spite (The Griffon's Saddlebag: Book One), the "Varies" root and each weapon record
 * (the name hint): +1 (DDB's bonus), +2 against a creature that dealt you damage since the end of
 * your last turn (Spiteful Attack: the weapon's attack with another +1 to hit and to damage, the
 * damage typed as the weapon's). The root keeps its description-only utility.
 */
export default class WeaponOfSpite extends WeaponProperties {

  static SPITE = "Spiteful Attack";

  get isWeapon(): boolean {
    return (this.ddbParser as DDBItem | undefined)?.parsingType === "weapon";
  }

  // the "Varies" root's primary is a description-only utility with nothing to replace it
  override get stopDefaultActivity(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.isWeapon) return [];
    return [{
      init: {
        name: WeaponOfSpite.SPITE,
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        id: utils.namedIDStub(WeaponOfSpite.SPITE, { prefix: "ddbItem" }),
      },
      build: {
        generateAttack: true,
        generateDamage: true,
        generateActivation: true,
        // the weapon's own reach or thrown range, as its plain attack has
        generateRange: false,
        generateConsumption: false,
        includeBaseDamage: true,
        activationOverride: actionActivation("Against a creature that dealt damage to you since the end of your last turn: the weapon's bonus is +2 instead of +1"),
        noeffect: true,
      },
      overrides: {
        noConsumeTargets: true,
        noeffect: true,
        // the importer leaves attacks visible unattuned; this one is the weapon's magic
        requireMagic: true,
        data: {
          attack: attackPatch({ bonus: "1" }),
          damage: damagePatch({ includeBase: true, parts: [DDBEnricherData.basicDamagePart({ bonus: "1" })] }),
        },
      },
    }];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const system = enricher.data.system as { damage?: { base?: I5eDamagePart }; activities?: Record<string, I5eActivity> };
        const spite = system.activities?.[utils.namedIDStub(WeaponOfSpite.SPITE, { prefix: "ddbItem" })] as I5eAttackActivity | undefined;
        const part = spite?.damage?.parts?.[0];
        // the extra point takes the weapon's own damage type
        if (part) part.types = [...(system.damage?.base?.types ?? [])];
      },
    };
  }

}
