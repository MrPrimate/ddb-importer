import DDBEnricherData from "../data/DDBEnricherData";
import { riders } from "../data/SelfEnchant";
import { itemActivity, itemActivityId, itemProperty, setItemCastDetails } from "./_ItemActivities";
import { actionActivation, attackPatch, damagePatch, feetRange, instantDuration, permanentDuration, specialRange, targetPatch, templatePatch, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Pollinator Pants (The Griffon's Saddlebag: Book Two): 3 charges, 1d3 back at dawn (DDB's). A charge
 * and an action cast speak with plants (DDB's cast), affecting only plants with a flower, spoken
 * through gestures and dance. Flowers within 5 feet of you blossom (flavour).
 * Beekeeper's Commitment, while attuned to three items with that property: all charges return at
 * dawn (restore them by hand), and when you take the Attack action you can use a bonus action for a
 * special unarmed strike that deals an extra 1d4 piercing (Sting, an attack rider the pants'
 * enchantment adds to your Unarmed Strike, so it keeps the strike's own attack bonus and damage). On
 * a 20 the target also takes 10 poison damage and must make a DC 15 Constitution save or be poisoned
 * until the end of your next turn (Sting Venom, a rider beside it). DDB's save activity is replaced.
 */
export default class PollinatorPants extends DDBEnricherData {

  static STINGER = "Beekeeper's Stinger";

  static STING = "Sting";

  static VENOM = "Sting Venom";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(PollinatorPants.STINGER, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationType: "special",
        activationCondition: "Beekeeper's Commitment (attuned to three items with it): enchant your Unarmed Strike to gain the Sting attack. Remove the enchantment if the commitment ends",
        data: {
          restrictions: weaponRestrictions({ categories: ["natural"], allowMagical: true }),
          target: targetPatch({
            type: "",
            count: "",
            choice: false,
            special: "",
            template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
            override: true,
          }),
          duration: permanentDuration(),
        } as Partial<I5eActivity>,
      }),
      itemActivity(PollinatorPants.STING, DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        activationType: "bonus",
        activationCondition: "When you take the Attack action on your turn: a special unarmed strike against a creature within 5 feet. On a 20, use Sting Venom",
        data: {
          attack: attackPatch({ ability: "", type: "melee", classification: "unarmed" }),
          damage: damagePatch({ includeBase: true, parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: ["piercing"] })] }),
          range: feetRange("5"),
          duration: instantDuration(),
        } as Partial<I5eActivity>,
        targetType: "creature",
        targetCount: "1",
      }, {
        generateAttack: true,
        generateRange: false,
      }),
      itemProperty(PollinatorPants.VENOM, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], dc: "15" },
        // the poison is part of the attack's damage, whatever the save
        damageParts: [DDBEnricherData.basicDamagePart({ bonus: "10", types: ["poison"] })],
        onSave: "full",
        activationType: "special",
        condition: "You roll a 20 on the Sting attack roll: the target takes the extra poison damage and on a failed save is poisoned until the end of your next turn",
        range: specialRange("The creature you hit"),
        noeffect: false,
        data: { duration: instantDuration() },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        type: "enchant",
        name: "Pollinator Pants: Sting",
        activityMatch: PollinatorPants.STINGER,
        options: {
          durationSeconds: null,
          expiry: null,
          description: "When you take the Attack action, you can use a bonus action to make a special unarmed strike against a creature within 5 feet that deals an extra 1d4 piercing damage on a hit (Sting).",
        },
        data: {
          flags: {
            ddbimporter: riders({ activities: [itemActivityId(PollinatorPants.STING), itemActivityId(PollinatorPants.VENOM)] }),
          },
        },
      },
      {
        name: "Pollinator Pants: Poisoned",
        activityMatch: PollinatorPants.VENOM,
        statuses: ["Poisoned"],
        options: { transfer: false, expiry: "sourceEnd", description: "Poisoned by the pollinator's sting until the end of the wearer's next turn." },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Speak with Plants": {
        activation: actionActivation("Affects only plants within range that have at least one flower; you speak through gestures and dance-like steps instead of your voice"),
      },
    });
  }

}
