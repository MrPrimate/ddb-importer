import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch } from "../data/ActivityShapes";

/**
 * Grim Hollow Witch Hunter. Dodge Spells is DDB's action (see DodgeSpells). Keep Your Enemies Close
 * is a speed penalty for the struck spellcaster until the start of your next turn. DDB's Resist
 * Curses advantage is restricted and emits nothing; with AC5e it is an opt-in on saving throws,
 * since nothing in the save says whether its source is a curse or a long-duration spell.
 */
export default class WitchHunter extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          id: "ddbWitchHKeepCl1",
          name: "Keep Your Enemies Close",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateActivation: true,
          generateTarget: true,
          activationOverride: {
            type: "special",
            value: null,
            condition: "You hit a creature that can cast spells with a melee weapon or Unarmed Strike attack",
          },
        },
        overrides: {
          targetType: "creature",
          noConsumeTargets: true,
          data: {
            range: rangePatch({ units: "spec", special: "The creature you hit" }),
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Keep Your Enemies Close",
        activityMatch: "Keep Your Enemies Close",
        changes: [
          DDBEnricherData.ChangeHelper.movementBonusChange("-15", 20),
        ],
        options: {
          expiry: "sourceStart",
          description: "Speed reduced by 15 feet until the start of the witch hunter's next turn.",
        },
      },
      {
        name: "Resist Curses",
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "optin; name=Resist Curses; description=Against a Shadowsteel curse or a spell lasting more than 10 minutes",
            20,
            "flags.automated-conditions-5e.save.advantage",
          ),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Advantage on saving throws against Shadowsteel curses and spells with a duration of more than 10 minutes.",
        },
      },
    ];
  }

}
