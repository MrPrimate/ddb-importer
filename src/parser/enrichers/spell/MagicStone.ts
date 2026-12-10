import DDBEnricherData from "../data/DDBEnricherData";
import { endSpellChanges, riders, selfEnchantCast } from "./_SelfEnchantSpell";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Magic Stone: imbuing the pebbles is a self-enchantment on the spell (see _SelfEnchantSpell) that
 * lasts the spell's minute and carries the pebble attack as an activity rider. dnd5e copies a rider
 * activity onto the item fresh each time the enchantment applies, so every cast starts with three
 * pebbles, and casting again ends the spell on any left, as the text says. The pebbles stay with the
 * caster: handing one to another creature, who attacks with the caster's modifier, is not modelled.
 */
export default class MagicStone extends DDBEnricherData {

  static CAST_NAME = "Imbue Pebbles";

  static CAST_ID = "ddbMagicStoneImb";

  static ATTACK_ID = "ddbMagicStoneAtk";

  static PROFILE_ID = "ddbMagicStoneEnc";

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return selfEnchantCast({ name: MagicStone.CAST_NAME, id: MagicStone.CAST_ID });
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Magic Stone",
        type: "enchant",
        activityMatch: MagicStone.CAST_NAME,
        options: {
          durationSeconds: 60,
        },
        changes: endSpellChanges(MagicStone.CAST_ID, "End Magic Stone"),
        data: {
          _id: MagicStone.PROFILE_ID,
          flags: {
            ddbimporter: {
              ...riders({ activities: [MagicStone.ATTACK_ID] }),
            },
          },
        },
      },
    ];
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Hurl Magic Stone",
          type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        },
        build: {
          generateDuration: true,
          durationOverride: durationPatch({ units: "inst", concentration: false }),
          generateAttack: true,
          attackData: {
            type: "ranged",
          },
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({
            number: 1,
            denomination: 6,
            bonus: "@mod",
            types: ["bludgeoning"],
            scalingMode: "none",
          })],
          generateActivation: true,
          generateRange: true,
          generateTarget: true,
          // one use per pebble: hit or miss, the spell ends on the stone
          generateUses: true,
          usesOverride: { max: "3", spent: 0, recovery: [] },
          generateConsumption: true,
          consumeActivity: true,
        },
        overrides: {
          id: MagicStone.ATTACK_ID,
          activationType: "action",
          overrideActivation: true,
          targetType: "creature",
          data: {
            range: {
              override: true,
              value: 60,
              units: "ft",
            },
          },
        },
      },
    ];
  }

}
