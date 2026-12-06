import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";

/**
 * Concealed Blade (Grim Hollow): when you roll Initiative, a Dexterity (Deception) check opposed by
 * the others' Wisdom (Perception) checks; you have Advantage on the first attack in the first round
 * against an enemy that failed, an AC5e opt-in on any attack (by hand without AC5e). The blade is
 * a dagger in a bracer, so it also has a dagger's attack (1d4 Piercing, Finesse, rolled with
 * Dexterity and the Proficiency Bonus written in; switch the ability for a stronger wielder). The blade is not spent.
 */
export default class ConcealedBlade extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.CHECK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Hide the Blade",
      noConsumeTargets: true,
      targetType: "self",
      noTemplate: true,
      activationType: "special",
      activationCondition: "When you roll Initiative: opposed by others' Wisdom (Perception) checks. You have Advantage on your first attack in the first round against an enemy that failed",
      data: {
        range: { value: null, units: "self", special: "", override: true },
        check: { ability: "dex", associated: ["dec"], dc: { calculation: "", formula: "" } },
        duration: { value: "", units: "inst", special: "", override: true },
        // midi would otherwise run this check against the target of every Strike hit
        midiProperties: { otherActivityCompatible: false },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Concealed Blade Strike", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        activationType: "action",
        activationCondition: "A dagger (Finesse, Light). Rolls with Dexterity; switch the ability to Strength if yours is higher. The Proficiency Bonus is written in (the gear itself adds it only with Tavern Brawler); remove it if you lack proficiency with daggers",
        targetType: "creature",
        targetCount: "1",
        rangeType: "ft",
        rangeValue: 5,
        overrideRange: true,
        data: {
          // dnd5e gives a consumable's attack no Proficiency Bonus (only Tavern Brawler adds it), and
          // it overwrites @prof in the attack's roll data with the item's own term, so "@prof" here
          // would read 0. Adding the actor's bonus less the item's own gives a dagger user the bonus
          // once, with or without Tavern Brawler.
          attack: {
            ability: "dex",
            bonus: "@attributes.prof - @item.prof.flat",
            type: { value: "melee", classification: "weapon" },
          },
          damage: {
            includeBase: false,
            parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, bonus: "@mod", types: ["piercing"] })],
          },
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }, { generateAttack: true }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const name = "Concealed Blade";
    return [{
      name,
      ac5eOnly: true,
      ac5eChanges: [
        DDBEnricherData.ChangeHelper.ac5eChange(`optin; name=${name}; description=Your first attack in the first round of combat against an enemy that failed its Wisdom (Perception) check`, 20, "flags.automated-conditions-5e.attack.advantage"),
      ],
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: "You have Advantage on the first attack you make in the first round of combat against an enemy that failed its Wisdom (Perception) check against your Dexterity (Deception) check.",
      },
    }];
  }

  override get override(): IDDBOverrideData {
    return { data: { system: { uses: { max: "", spent: 0, recovery: [] } } } };
  }

}
