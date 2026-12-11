import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemFeature, itemProperty, itemUses } from "./_ItemActivities";
import { actionActivation, activityDuration, feetRange, instantDuration } from "../data/ActivityShapes";

/**
 * Astronomer's Boon (The Griffon's Saddlebag: Book Two): with a constellation found in the night sky
 * (the GM's call), an action grants its stars, which vanish at the next dusk. The stars are the
 * item's uses, which start empty and are lost at dusk: reading a constellation gives back its count
 * (the Drum 3, the Knight 5, the Seer 4), and each star benefit spends one. The astrolabe grants one
 * reading a dusk; that limit, and which constellations the sky shows, are by hand. The Drum: +1 initiative for you and friendly creatures within 10 feet, and a Dash or
 * Disengage bonus action on their first turn. The Knight: an extra 1d4 radiant on your melee hit, or
 * by reaction on a friendly creature's within 30 feet. The Seer: a touched creature adds 1d4 to one
 * check or save within 10 minutes.
 */
export default class AstronomersBoon extends DDBEnricherData {

  static SEER = "The Seer";

  static CONSTELLATIONS: [string, string][] = [["The Drum", "3"], ["The Knight", "5"], [AstronomersBoon.SEER, "4"]];

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const reads = AstronomersBoon.CONSTELLATIONS.map(([constellation, stars]) => itemActivity(`Read ${constellation}`, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
      noConsumeTargets: false,
      // gives the stars back to the pool, which is empty after dusk
      additionalConsumptionTargets: [{ type: "itemUses", target: "", value: `-${stars}`, scaling: { mode: "", formula: "" } }],
      data: {
        duration: instantDuration(),
      },
    }, {
      activationOverride: actionActivation(`With ${constellation} found in the night sky through the glass: speak the command word to gain its ${stars} stars, which vanish at the next dusk. Once per dusk, for one constellation`),
    }));
    return [
      ...reads,
      itemFeature("The Drum", {
        activationType: "reaction",
        charges: "1",
        range: feetRange("10"),
        condition: "Spend a Drum star: when you roll for initiative, you and friendly creatures within 10 feet add 1 to the roll, and each can Dash or Disengage as a bonus action on its first turn",
      }),
      itemProperty("The Knight", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: ["radiant"] })],
        condition: "Spend a Knight star: when you hit with a melee attack, or by reaction when a friendly creature you can see within 30 feet hits a target with one",
        range: feetRange("30"),
        charges: "1",
        noeffect: true,
      }),
      itemFeature(AstronomersBoon.SEER, {
        activationType: "bonus",
        charges: "1",
        targetCreature: true,
        condition: "Spend a Seer star: touch a creature; once within 10 minutes it can add 1d4 to an ability check or saving throw, before or after rolling",
        duration: activityDuration({ units: "minute", value: "10" }),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const description = "Add 1d4 to one ability check or saving throw, before or after rolling.";
    return [
      {
        // an opt-in, removed by AC5e once used on either roll
        name: "Astronomer's Boon: The Seer",
        activityMatch: AstronomersBoon.SEER,
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange("bonus=1d4; optin; usesCount=1; name=The Seer; description=Add 1d4 from the Seer's star", 20, "flags.automated-conditions-5e.check.bonus"),
          helper.ac5eChange("bonus=1d4; optin; usesCount=1; name=The Seer; description=Add 1d4 from the Seer's star", 20, "flags.automated-conditions-5e.save.bonus"),
        ],
        options: { transfer: false, durationSeconds: 600, description },
      },
      {
        name: "Astronomer's Boon: The Seer",
        activityMatch: AstronomersBoon.SEER,
        ac5eNever: true,
        changes: [
          helper.unsignedAddChange("1d4", 20, "system.rolls.ability.check.bonus"),
          helper.unsignedAddChange("1d4", 20, "system.rolls.ability.save.bonus"),
        ],
        options: { transfer: false, durationSeconds: 600, description: `${description} Remove this effect after that roll.` },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    // the most stars a constellation gives; none until one is read (DDB tracks no stars), and they
    // vanish at dusk
    const uses = itemUses(this, "5", [{ period: "dusk", type: "loseAll" }]);
    return { ...uses, uses: { ...uses.uses, spent: 5 } };
  }

}
