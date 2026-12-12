import { utils } from "../../../lib/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { weaponRestrictions } from "../data/ActivityShapes";

export default class WrapsOfUnarmedPower extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        _id: utils.namedIDStub("wrapsOfUnarmedPower", { postfix: "core" }),
        restrictions: weaponRestrictions({ categories: ["natural"], allowMagical: true }),
      },
    };
  }

  get bonus(): number {
    const nameRegex = /Wraps of Unarmed (?:Power|Prowess), \+(\d)/;
    const match = this.ddbName.match(nameRegex);
    if (match) {
      return parseInt(match[1]);
    }
    return 1;
  }

  override get effects(): IDDBEffectHint[] {
    const bonus = this.bonus;
    return [
      {
        type: "enchant",
        name: `Wraps +${bonus}`,
        noCreate: true,
        magicalBonus: {
          makeMagical: true,
          bonus: bonus,
          nameAddition: `+${bonus}`,
        },
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("force", 20, "system.damage.base.types"),
        ],
        options: {
          description: `This unarmed attack has become a +${bonus} magic weapon, granting a bonus to attack and damage rolls.`,
        },
        data: {
          _id: utils.namedIDStub(`wrapsOUPow${bonus}`, { prefix: "enchant", postfix: "ef" }),
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {

    const flags: IDDBImporterFlags = this.ddbParser.isMuncher
      ? {}
      : {
        transferEnchantment: {
          targetItemMatches: [
            { field: "type", value: "weapon" },
            // the character's Unarmed Strike, not every natural weapon (a bite or claws)
            { field: "system.identifier", value: "unarmed-strike" },
          ],
          effectId: utils.namedIDStub(`wrapsOUPow${this.bonus}`, { prefix: "enchant", postfix: "ef" }),
          activityId: utils.namedIDStub("wrapsOfUnarmedPower", { postfix: "core" }),
        },
      };

    return {
      data: {
        flags: {
          ddbimporter: flags,
        },
      },
    };
  }

}
