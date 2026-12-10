import DDBEnricherData from "../data/DDBEnricherData";
import { endSpellChanges, riders, selfEnchantCast } from "./_SelfEnchantSpell";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Cast as a self-enchantment (see _SelfEnchantSpell). Its one profile carries the mote's cover and
 * light as an effect rider and the bolt Attack as an activity rider, so the bolt only appears while
 * the spell lasts (the first bolt, made as part of the cast, is used straight after it). The bolt's
 * Force or Radiant is a damage type choice. The reflected spell stays text.
 */
export default class HolyStarOfMystra extends DDBEnricherData {

  static CAST_ID = "ddbHolyStarMCast";

  static ATTACK_ID = "ddbHolyStarMAtck";

  static MOTE_ID = "ddbHolyStarMMote";

  static PROFILE_ID = "ddbHolyStarMEnch";

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return selfEnchantCast({ name: "Cast Spell", id: HolyStarOfMystra.CAST_ID });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Attack",
          type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        },
        build: {
          generateDuration: true,
          durationOverride: durationPatch({ units: "inst", concentration: false }),
          generateAttack: true,
          generateDamage: true,
          generateActivation: true,
          noSpellslot: true,
          generateRange: true,
          generateConsumption: false,
          noeffect: true,
        },
        overrides: {
          id: HolyStarOfMystra.ATTACK_ID,
          // later bolts are part of the cast spell and spend nothing
          noConsumeTargets: true,
          activationType: "bonus",
          overrideActivation: true,
          targetType: "enemy",
          noeffect: true,
          data: {
            damage: {
              parts: [
                DDBEnricherData.basicDamagePart({
                  number: 4,
                  denomination: 10,
                  bonus: "@mod",
                  types: ["radiant", "force"],
                  // the spell has no higher-level casting
                  scalingMode: "none",
                }),
              ],
            },
            range: {
              override: true,
              units: "ft",
              value: "120",
            },
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const mote: IDDBEffectHint = {
      name: "Mote of Light",
      changes: [
        DDBEnricherData.ChangeHelper.upgradeChange("5", 20, "token.light.bright"),
        DDBEnricherData.ChangeHelper.upgradeChange("10", 20, "token.light.dim"),
      ],
      statuses: ["coverThreeQuarters"],
      options: {
        transfer: true,
        durationSeconds: 60,
      },
      data: {
        _id: HolyStarOfMystra.MOTE_ID,
      },
    };
    const profile: IDDBEffectHint = {
      name: "Holy Star of Mystra",
      type: "enchant",
      activityMatch: "Cast Spell",
      changes: endSpellChanges(HolyStarOfMystra.CAST_ID, "End Holy Star of Mystra"),
      data: {
        _id: HolyStarOfMystra.PROFILE_ID,
        flags: {
          ddbimporter: riders({
            activities: [HolyStarOfMystra.ATTACK_ID],
            effects: [HolyStarOfMystra.MOTE_ID],
          }),
        },
      },
    };
    return [mote, profile];
  }

}
