import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemUses } from "./_ItemActivities";

/**
 * Platinum Scarf (Fizban's Treasury of Dragons): three scales a dawn, each pulled as an action:
 * Breath of Life (you or a creature you touch regains 10d4 hit points), Platinum Shield (a +1 shield
 * for an hour granting immunity to radiant damage to its wielder: an effect for AC +3 and the
 * immunity) or Radiant Hammer (a light hammer for an hour dealing 2d4 radiant, an extra 2d4 against
 * chromatic dragons: a melee attack, a thrown one and the extra damage as its own roll; a trinket
 * gives no proficiency, so the attacks add it).
 */
export default class PlatinumScarf extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
      name: "Breath of Life",
      activationType: "action",
      addItemConsume: true,
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      data: {
        range: { value: null, units: "touch", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
        healing: DDBEnricherData.basicDamagePart({ number: 10, denomination: 4, types: ["healing"] }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Platinum Shield", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "action",
        activationValue: 1,
        activationCondition: "The scale becomes a +1 shield for 1 hour or until dismissed; apply the effect to whoever wields it",
        noConsumeTargets: false,
        addItemConsume: true,
        noeffect: false,
        targetType: "creature",
        targetCount: 1,
        data: {
          range: { value: null, units: "touch", special: "", override: true },
          duration: { value: "1", units: "hour", special: "", override: true },
        },
      }),
      itemActivity("Radiant Hammer", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "action",
        activationValue: 1,
        activationCondition: "The scale becomes a magic light hammer for 1 hour or until dismissed; attack with Hammer Attack",
        noConsumeTargets: false,
        addItemConsume: true,
        data: {
          duration: { value: "1", units: "hour", special: "", override: true },
        },
      }),
      itemActivity("Hammer Attack", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        activationType: "action",
        activationValue: 1,
        activationCondition: "While the radiant hammer lasts (whoever wields it); against a chromatic dragon, add Hammer vs Chromatic Dragon",
        targetType: "creature",
        targetCount: 1,
        data: {
          // the scarf is a trinket, set not proficient; dnd5e writes its 0 proficiency term into the
          // roll data as `prof`, so the wielder's bonus is read from the attributes
          attack: { ability: "str", bonus: "@attributes.prof", type: { value: "melee", classification: "weapon" } },
          range: { value: "5", units: "ft", special: "", override: true },
          duration: { value: "", units: "inst", special: "", override: true },
          damage: {
            includeBase: false,
            parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 4, bonus: "@mod", types: ["radiant"] })],
          },
        },
      }, {
        generateDamage: true,
        generateAttack: true,
      }),
      itemActivity("Hammer Throw", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        activationType: "action",
        activationValue: 1,
        activationCondition: "While the radiant hammer lasts: thrown, normal range 20 feet, long 60; against a chromatic dragon, add Hammer vs Chromatic Dragon",
        targetType: "creature",
        targetCount: 1,
        data: {
          attack: { ability: "str", bonus: "@attributes.prof", type: { value: "ranged", classification: "weapon" } },
          // an activity range has no long range
          range: { value: "20", units: "ft", special: "Long range 60 feet", override: true },
          duration: { value: "", units: "inst", special: "", override: true },
          damage: {
            includeBase: false,
            parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 4, bonus: "@mod", types: ["radiant"] })],
          },
        },
      }, {
        generateDamage: true,
        generateAttack: true,
      }),
      itemActivity("Hammer vs Chromatic Dragon", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationCondition: "When the radiant hammer hits a chromatic dragon: the extra damage",
        targetType: "creature",
        targetCount: 1,
        allowCritical: true,
        data: {
          range: { value: "60", units: "ft", special: "", override: true },
          duration: { value: "", units: "inst", special: "", override: true },
          damage: { includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 4, types: ["radiant"] })] },
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Platinum Shield",
      activityMatch: "Platinum Shield",
      options: {
        transfer: false,
        durationSeconds: 3600,
        description: "Wielding the platinum shield: +3 AC (a +1 shield) and immunity to radiant damage. Not with another shield.",
      },
      changes: [
        helper.unsignedAddChange("3", 20, "system.attributes.ac.bonus"),
        helper.damageImmunityChange("radiant"),
      ],
    }];
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "3", [{ period: "dawn", type: "recoverAll", formula: "" }]),
      // an NPC's equipment counts as proficient; the hammer attacks add the wielder's proficiency themselves
      func: ({ enricher }) => {
        foundry.utils.setProperty(enricher.data, "system.proficient", 0);
      },
    };
  }

}
