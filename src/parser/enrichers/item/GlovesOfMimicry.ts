import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty, setItemCastUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Gloves of Mimicry (The Griffon's Saddlebag: Book Two): an action casts mage hand at will, and
 * arcane hand (save DC 16, spell attack +8) once per dawn (DDB's casts; DDB limits mage hand to once
 * a dawn too). Their 5 charges (1d4 + 1 back at dawn, DDB's) power four properties: Applaud (a
 * reaction adding your Charisma modifier to another creature's Bardic Inspiration roll), Barrier (a
 * reaction for +5 AC against the triggering attack, an effect to remove once it resolves), Pinch (a
 * DC 16 Intelligence save within 60 feet for 3d4 psychic and 3d4 force, half on a success; a
 * concentrating target has Disadvantage on its concentration save) and Taunt (a DC 16 Wisdom save
 * within 30 feet for 2d4 psychic and 2d4 force, half on a success; on a failure, Disadvantage on
 * attacks against creatures other than you until the start of your next turn).
 */
export default class GlovesOfMimicry extends DDBEnricherData {

  static BARRIER = "Barrier";
  static PINCH = "Pinch";
  static TAUNT = "Taunt";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const helper = DDBEnricherData;
    return [
      itemFeature("Applaud", {
        activationType: "reaction",
        condition: "A creature other than you that can see and hear you rolls a Bardic Inspiration die: clap to add your Charisma modifier to the roll's total, before the GM says whether it succeeds",
        charges: "1",
        roll: { formula: "@abilities.cha.mod", name: "Applause" },
      }),
      itemFeature(GlovesOfMimicry.BARRIER, {
        activationType: "reaction",
        condition: "You're hit by an attack: +5 to your AC against that attack, potentially causing it to miss",
        charges: "1",
        duration: { value: "", units: "spec", special: "The triggering attack" },
        effects: true,
      }),
      itemProperty(GlovesOfMimicry.PINCH, helper.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["int"], formula: "16" },
        damageParts: [
          helper.basicDamagePart({ number: 3, denomination: 4, types: ["psychic"] }),
          helper.basicDamagePart({ number: 3, denomination: 4, types: ["force"] }),
        ],
        onSave: "half",
        activationType: "action",
        condition: "Visually pinch a creature you can see. If it was concentrating on a spell, it has Disadvantage on the save to maintain concentration",
        range: { value: "60", units: "ft" },
        charges: "1",
        data: { duration: instantDuration() },
      }),
      itemProperty(GlovesOfMimicry.TAUNT, helper.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["wis"], formula: "16" },
        damageParts: [
          helper.basicDamagePart({ number: 2, denomination: 4, types: ["psychic"] }),
          helper.basicDamagePart({ number: 2, denomination: 4, types: ["force"] }),
        ],
        onSave: "half",
        activationType: "action",
        condition: "Remove a glove and slap a creature you can see with it, challenging it to a duel; the glove then returns to your hand",
        range: { value: "30", units: "ft" },
        charges: "1",
        data: { duration: { value: "", units: "spec", special: "Until the start of your next turn", override: true } },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    // dnd5e prompts the concentration save as the damage lands, so the effect must be there first
    const pinchDescription = "Disadvantage on the saving throw to maintain concentration against the pinch. Apply this effect before the pinch's damage.";
    const pinchOptions: IDDBEffectOptions = { transfer: false, durationSeconds: 6, expiry: "sourceEnd", description: pinchDescription };
    const tauntDescription = "Disadvantage on attack rolls against creatures other than the glove's wearer until the start of the wearer's next turn.";
    return [
      {
        name: "Gloves of Mimicry: Barrier",
        activityMatch: GlovesOfMimicry.BARRIER,
        changes: [helper.unsignedAddChange("5", 20, "system.attributes.ac.bonus")],
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "sourceEnd",
          description: "+5 bonus to AC against the triggering attack. Remove this effect once that attack resolves.",
        },
      },
      {
        name: "Gloves of Mimicry: Pinched Focus",
        activityMatch: GlovesOfMimicry.PINCH,
        // the concentration disadvantage comes with the damage, half or full
        onSave: true,
        ac5eOnly: true,
        // AC5e removes the effect after that one save
        ac5eChanges: [helper.ac5eChange("usesCount=1; 1", 20, "flags.automated-conditions-5e.concentration.disadvantage")],
        options: pinchOptions,
      },
      {
        name: "Gloves of Mimicry: Pinched Focus",
        activityMatch: GlovesOfMimicry.PINCH,
        onSave: true,
        ac5eNever: true,
        changes: [helper.concentrationRollModeChange(-1)],
        options: { ...pinchOptions, description: `${pinchDescription} Remove this effect once that save is made.` },
      },
      {
        name: "Gloves of Mimicry: Taunted",
        activityMatch: GlovesOfMimicry.TAUNT,
        ac5eOnly: true,
        ac5eChanges: [helper.ac5eChange("opponentId && opponentId !== effectOriginTokenId", 20, "flags.automated-conditions-5e.attack.disadvantage")],
        options: { transfer: false, durationSeconds: 6, expiry: "sourceStart", description: tauntDescription },
      },
      {
        name: "Gloves of Mimicry: Taunted",
        activityMatch: GlovesOfMimicry.TAUNT,
        ac5eNever: true,
        options: { transfer: false, durationSeconds: 6, expiry: "sourceStart", description: `${tauntDescription} Roll those attacks with Disadvantage by hand.` },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { unlimited: ["Mage Hand"] });
  }

}
