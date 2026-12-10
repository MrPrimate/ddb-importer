import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

interface IDenierSave {
  ability: string;
  label: string;
  condition: string;
  /** the applied effect; none for the Constitution push */
  effect?: Omit<IDDBEffectHint, "name" | "activityMatch">;
}

/**
 * Jo'Catian Denier (The Griffon's Saddlebag: Book Two; the Longsword, Scimitar and Shortsword records
 * share it): 3 charges, 1d3 back at dawn (DDB's). A hit can spend a charge to force a DC 13 save of the
 * wielder's choice, one save activity per ability, each applying its own effect on a failure:
 * Strength -2 to attack rolls and Dexterity half speed, both until the end of the creature's next
 * turn; Constitution a 15-foot push for a Large or smaller creature (text); Intelligence Disadvantage
 * on its next spell attack within 1 minute (AC5e, or midi-qol through DAE special durations, removes
 * the effect after that attack, otherwise by hand); Wisdom
 * no reactions until the end of its next turn (midi and AC5e flags); Charisma Disadvantage on attacks
 * against anyone but you until the end of its next turn (AC5e only). Spending the Jo'Catian
 * Rebuker's charges instead ("Wiggling Charges") is by hand.
 */
export default class JoCatianDenier extends WeaponProperties {

  static activityName(label: string): string {
    return `Debilitating Strike (${label})`;
  }

  get saves(): IDenierSave[] {
    const helper = DDBEnricherData.ChangeHelper;
    const untilItsNextTurnEnds: IDDBEffectOptions = { transfer: false, durationSeconds: 6, expiry: "targetEnd" };
    return [
      {
        ability: "str",
        label: "Strength",
        condition: "-2 to its attack rolls until the end of its next turn",
        effect: {
          changes: ["mwak", "rwak", "msak", "rsak"].map((type) => helper.signedAddChange("-2", 20, `system.rolls.attack.${type}.bonus`)),
          options: { ...untilItsNextTurnEnds, description: "A -2 penalty to attack rolls until the end of your next turn." },
        },
      },
      {
        ability: "dex",
        label: "Dexterity",
        condition: "its speed is halved until the end of its next turn",
        effect: {
          changes: [helper.movementMultiplierChange("0.5")],
          options: { ...untilItsNextTurnEnds, description: "Your speed is halved until the end of your next turn." },
        },
      },
      {
        ability: "con",
        label: "Constitution",
        condition: "if it is Large or smaller, it loses its balance and is pushed 15 feet away from you",
      },
      {
        ability: "int",
        label: "Intelligence",
        condition: "it has Disadvantage on the next spell attack it makes within 1 minute",
        effect: {
          changes: [helper.disadvantageAttackChange("msak"), helper.disadvantageAttackChange("rsak")],
          // once deletes the whole effect after the first spell attack, the core changes with it
          ac5eChanges: [helper.ac5eChange("once; actionType.msak || actionType.rsak; name=Jo'Catian Denier", 20, "flags.automated-conditions-5e.attack.disadvantage")],
          daeSpecialDurations: ["1Attack:msak", "1Attack:rsak"],
          options: { transfer: false, durationSeconds: 60, description: "Disadvantage on the next spell attack you make within 1 minute. Remove this effect after that attack." },
        },
      },
      {
        ability: "wis",
        label: "Wisdom",
        condition: "it can't take reactions until the end of its next turn",
        effect: {
          midiChanges: [helper.midiNoReactionsChange()],
          ac5eChanges: [helper.ac5eNoReactionsChange()],
          options: { ...untilItsNextTurnEnds, description: "You are sluggish and can't take reactions until the end of your next turn." },
        },
      },
      {
        ability: "cha",
        label: "Charisma",
        condition: "it has Disadvantage on attacks against creatures other than you until the end of its next turn",
        effect: {
          // by actor rather than token, so another token of the wielder still counts as the wielder
          ac5eChanges: [helper.ac5eChange("opponentActorUuid && effectOriginActor.actorUuid && opponentActorUuid !== effectOriginActor.actorUuid; name=Jo'Catian Denier", 20, "flags.automated-conditions-5e.attack.disadvantage")],
          options: { ...untilItsNextTurnEnds, description: "Disadvantage on attack rolls against creatures other than the Jo'Catian Denier's wielder until the end of your next turn." },
        },
      },
    ];
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return this.saves.map((save) => itemProperty(JoCatianDenier.activityName(save.label), DDBEnricherData.ACTIVITY_TYPES.SAVE, {
      condition: `You hit a creature with the sword and spend a charge to call for a ${save.label} save: on a failure ${save.condition}`,
      save: { ability: [save.ability], formula: "13" },
      range: { value: null, units: "spec", special: "The creature hit" },
      charges: "1",
      noeffect: !save.effect,
      data: { duration: instantDuration() },
    }));
  }

  override get effects(): IDDBEffectHint[] {
    return this.saves
      .filter((save) => save.effect)
      .map((save) => ({
        name: `Jo'Catian Denier: ${save.label}`,
        activityMatch: JoCatianDenier.activityName(save.label),
        ...save.effect,
      }));
  }

}
