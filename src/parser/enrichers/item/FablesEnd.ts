import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, offMidiHitPath } from "./_ItemActivities";
import { specialRange } from "../data/ActivityShapes";

/**
 * Fable's End (The Griffon's Saddlebag: Book One): a +1 mace (DDB's). Rolling a 20 on an attack roll
 * with it against a Large or smaller creature forces a DC 15 Charisma save or the target is banished to
 * a harmless demiplane until the end of its next turn (Banish). Against a Fey it scores a Critical Hit
 * on a 19 or 20 (an AC5e threshold) and forces the save, which the Fey makes with Disadvantage (by
 * hand).
 */
export default class FablesEnd extends WeaponProperties {

  static BANISH = "Banish";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [offMidiHitPath(itemProperty(FablesEnd.BANISH, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
      condition: "You roll a 20 (19 or 20 against a Fey) on the d20 for an attack roll with the mace against a Large or smaller creature. A Fey makes the save with Disadvantage",
      save: { ability: ["cha"], dc: "15" },
      range: specialRange("The creature hit"),
    }))];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Fable's End: Banished",
        activityMatch: FablesEnd.BANISH,
        options: {
          transfer: false,
          expiry: "targetEnd",
          durationSeconds: 6,
          description: "Banished to a harmless demiplane until the end of its next turn, when it reappears in the space it left or the nearest unoccupied space.",
        },
      },
      {
        name: "Fable's End: Fey Bane",
        options: { transfer: true, description: "Attacks with Fable's End score a Critical Hit against a Fey on a roll of 19 or 20." },
        ac5eChanges: [
          helper.ac5eChange(
            `set=min(baseValue, 19); ${helper.ac5eSelfItemCondition()} && opponentActor.creatureType.includes('fey')`,
            20,
            "flags.automated-conditions-5e.attack.criticalThreshold",
          ),
        ],
      },
    ];
  }

}
