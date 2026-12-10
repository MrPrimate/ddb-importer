import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, setItemCastDetails, setItemCastUses, setItemSpellListAtWill } from "./_ItemActivities";
import { renameRestrictedAttacks } from "./_RestrictedAttacks";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Silverwind, the Cleansing Breeze (The Griffon's Saddlebag: Book Two), an artifact +1 finesse
 * longsword (DDB's) whose hits on a fiend deal an extra 1d6 radiant (DDB's restricted attack, hidden
 * until attuned). Up to three variant properties are active at a time, chosen as you meet their
 * prerequisites, so each is offered and the choice is by hand: the dancing lights, druidcraft and
 * minor illusion cantrips at will (DC 13) and, from 5th level, true strike as a bonus action;
 * immunity to disease (a disabled effect); +2 and 2d6 against fiends at 8th level, +3 and 3d6 at
 * 14th (by hand); reading a creature's emotions, a DC 16 Charisma save revealing its alignment;
 * an illusory copy that attacks with you once per dawn; disguise self at will (DC 16); and on a
 * 20 a DC 16 Constitution save against being restrained, petrified for a fiend.
 */
export default class SilverwindTheCleansingBreeze extends DDBEnricherData {

  static FIEND = "Against Fiends";

  static EMOTIONS = "Read Emotions";

  static NATURAL_20 = "Natural 20";

  static CANTRIPS = ["Dancing Lights", "Druidcraft", "Minor Illusion", "True Strike"];

  /** DDB's parsed saves and checks stay beside the activities this adds. */
  override get keepParsedActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Illusory Copy", {
        activationType: "bonus",
        condition: "Variant property (14th level), while holding the sword: an illusory copy of you in an unoccupied space you can see mimics your movements and attacks with the sword until the end of your turn, using your rolls and dealing force damage instead of slashing. When it vanishes you can teleport to its space if it is unoccupied",
        range: { value: "30", units: "ft" },
        period: "dawn",
        duration: { value: "", units: "spec", special: "Until the end of your turn" },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Silverwind: Immune to Disease",
        changes: [helper.conditionImmunityChange("diseased")],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "Variant property (Fey Ancestry or the fey creature type): you are immune to disease. Enable this effect while the property is active.",
        },
      },
      {
        name: "Silverwind: Restrained",
        activityMatch: "Con Save",
        statuses: ["Restrained"],
        options: { transfer: false, durationSeconds: 6, expiry: "sourceEnd", description: "Magically restrained until the end of the wielder's next turn." },
      },
      {
        name: "Silverwind: Petrified",
        activityMatch: "Con Save",
        statuses: ["Petrified"],
        options: { transfer: false, durationSeconds: 6, expiry: "sourceEnd", description: "A fiend is petrified until the end of the wielder's next turn instead." },
      },
    ];
  }

  /** DDB's saves sit on the wielder with no target; both are made by one creature. */
  static targetOneCreature(activity: I5eActivity): void {
    foundry.utils.setProperty(activity, "target.override", true);
    foundry.utils.setProperty(activity, "target.affects", { type: "creature", count: "1", choice: false, special: "" });
    foundry.utils.setProperty(activity, "target.template.type", "");
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        renameRestrictedAttacks(enricher.data, () => SilverwindTheCleansingBreeze.FIEND);
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const activity of Object.values(activities)) {
          if (activity.name === SilverwindTheCleansingBreeze.FIEND) {
            // fresh objects: the parser's restricted attack shares them with the primary attack
            foundry.utils.setProperty(activity, "activation", { ...activity.activation, condition: "You hit a fiend. Variant property: 2d6 at 8th level and 3d6 at 14th instead, with the higher attack and damage bonus (by hand)" });
            foundry.utils.setProperty(activity, "visibility", { ...activity.visibility, requireMagic: true });
          } else if (activity.name === "Cha Save") {
            activity.name = SilverwindTheCleansingBreeze.EMOTIONS;
            foundry.utils.setProperty(activity, "activation", { type: "action", value: 1, condition: "Variant property (8th level, Fey Ancestry or the fey creature type): touch a creature to know its current emotional state; on a failed save you also know its alignment. Celestials, fiends and undead fail automatically", override: true });
            foundry.utils.setProperty(activity, "range", { value: null, units: "touch", special: "", override: true });
            SilverwindTheCleansingBreeze.targetOneCreature(activity);
            foundry.utils.setProperty(activity, "visibility", { ...activity.visibility, requireMagic: true });
            foundry.utils.setProperty(activity, "duration", instantDuration());
          } else if (activity.name === "Con Save") {
            activity.name = SilverwindTheCleansingBreeze.NATURAL_20;
            foundry.utils.setProperty(activity, "activation", { type: "special", value: null, condition: "Variant property (slaying or helping slay Malfuriel the Betrayer or a similarly powerful fiend): you roll a 20 on an attack roll with the sword against a creature. Restrained until the end of your next turn on a failure, or petrified if it is a fiend", override: true });
            foundry.utils.setProperty(activity, "range", { value: null, units: "spec", special: "The creature attacked", override: true });
            SilverwindTheCleansingBreeze.targetOneCreature(activity);
            foundry.utils.setProperty(activity, "visibility", { ...activity.visibility, requireMagic: true });
            // restrained or petrified, not both: midi would apply every linked effect without the choice
            foundry.utils.setProperty(activity, "midiProperties", { ...activity.midiProperties, chooseEffects: true });
          }
        }
      },
    };
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { unlimited: [...SilverwindTheCleansingBreeze.CANTRIPS, "Disguise Self"] });
    setItemSpellListAtWill(this, [...SilverwindTheCleansingBreeze.CANTRIPS, "Disguise Self"]);
    const variant = "Variant property, while holding the sword";
    setItemCastDetails(this.data, {
      "Dancing Lights": { activation: { type: "action", value: 1, condition: variant }, dc: 13 },
      "Druidcraft": { activation: { type: "action", value: 1, condition: variant }, dc: 13 },
      "Minor Illusion": { activation: { type: "action", value: 1, condition: variant }, dc: 13 },
      "True Strike": { activation: { type: "bonus", value: 1, condition: `${variant}, from 5th level` } },
      "Disguise Self": {
        activation: { type: "action", value: 1, condition: "Variant property (14th level, Fey Ancestry or the fey creature type), while the sword is on your person. The spell ends if you drop the sword" },
        dc: 16,
      },
    });
  }

}
