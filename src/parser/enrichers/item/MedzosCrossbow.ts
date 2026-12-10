import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, itemProperty, weaponRange } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Medzo's Crossbow (The Griffon's Saddlebag: Book Two): a hand crossbow whose ranged hits deal 3d4
 * piercing instead of its normal damage, and whose critical hits don't double its dice. Rolling a 1
 * on an attack jams it until the end of your next turn. When a hit rolls three of the same number on
 * its damage dice, the target takes an extra 1d6 piercing and the number picks an effect (Matching
 * Dice): 1 a reroll of one die, 2 Advantage on the next attack against the target, 3 Disadvantage on
 * the target's attacks (both until the end of your next turn), 4 30 gp at your feet from a hostile
 * target.
 */
export default class MedzosCrossbow extends WeaponProperties {

  static MATCH = "Matching Dice";

  override get activity(): IDDBActivityData {
    return { noeffect: true };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(MedzosCrossbow.MATCH, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["piercing"] })],
        condition: "You hit and roll three of the same number on the damage dice: 1, reroll one of the dice (you must use the new roll); 2, the next attack roll against the target before the end of your next turn has Advantage; 3, the target has Disadvantage on attack rolls until the end of your next turn; 4, if the target is hostile, 30 gp appears at your feet",
        range: weaponRange(this),
        noeffect: false,
        data: { duration: instantDuration() },
      }),
      itemFeature("Jammed", {
        condition: "You roll a 1 on an attack roll with the crossbow: it jams and can't be used again until the end of your next turn",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const options = (description: string) => ({ transfer: false, durationSeconds: 6, expiry: "sourceEnd" as const, description });
    return [
      {
        name: "Medzo's Crossbow: No Critical Dice",
        ac5eOnly: true,
        ac5eChanges: [helper.ac5eChange(helper.ac5eSelfItemCondition(), 20, "flags.automated-conditions-5e.damage.noCritical")],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "A critical hit with Medzo's Crossbow doesn't double its damage dice. The whole damage roll is made as a normal hit, so roll other dice that should double (such as Sneak Attack) separately.",
        },
      },
      {
        name: "Medzo's Crossbow: Exposed (2)",
        activityMatch: MedzosCrossbow.MATCH,
        ac5eChanges: [helper.ac5eChange("usesCount=1; 1", 20, "flags.automated-conditions-5e.grants.attack.advantage")],
        options: options("The next attack roll made against you before the end of the crossbow wielder's next turn has Advantage."),
      },
      {
        name: "Medzo's Crossbow: Shaken (3)",
        activityMatch: MedzosCrossbow.MATCH,
        changes: [helper.disadvantageAttackChange()],
        options: options("You have Disadvantage on attack rolls until the end of the crossbow wielder's next turn."),
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        // DDB's replace-damage-type modifier, which the parse leaves at the hand crossbow's 1d6
        foundry.utils.setProperty(enricher.data, "system.damage.base.number", 3);
        foundry.utils.setProperty(enricher.data, "system.damage.base.denomination", 4);
      },
    };
  }

}
