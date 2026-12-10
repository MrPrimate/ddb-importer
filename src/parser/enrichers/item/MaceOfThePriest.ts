import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, setItemCastDetails } from "./_ItemActivities";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Mace of the Priest (The Griffon's Saddlebag: Book Two, attunement by a cleric): DDB's +1 mace with
 * 4 charges, 1d4 back at dawn. A bonus action telescopes the haft into a quarterstaff and back (a
 * self enchant: versatile, the quarterstaff's base item and mastery). A charge casts cure wounds at
 * 3rd level or dispel magic with your own spellcasting ability (DDB's casts); heal costs no charge
 * but destroys the weapon.
 */
export default class MaceOfThePriest extends DDBEnricherData {

  static HAFT = "Telescoping Haft";

  static HEAL_CONDITION = "Speak the command word: the weapon releases a flash of light and is destroyed (delete it after the cast)";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(MaceOfThePriest.HAFT, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationType: "bonus",
        activationCondition: "While holding it: extend the haft into a quarterstaff (use it again to change it back into a mace)",
        data: {
          enchant: { self: true },
          restrictions: { type: "weapon", allowMagical: true },
          duration: durationPatch({ units: "spec", value: "", special: "Until you adjust the haft again" }),
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const mastery = (this.data.system as { mastery?: string } | undefined)?.mastery;
    return [
      {
        type: "enchant",
        name: "Mace of the Priest: Quarterstaff",
        activityMatch: MaceOfThePriest.HAFT,
        changes: [
          helper.overrideChange("{} (Quarterstaff)", 20, "name"),
          helper.overrideChange("quarterstaff", 20, "system.type.baseItem"),
          helper.addChange("ver", 20, "system.properties"),
          helper.overrideChange("Mace Form", 20, "activities[enchant].name"),
          // a 2014 record carries no mastery: only a 2024 one changes it
          ...(mastery ? [helper.overrideChange("topple", 20, "system.mastery")] : []),
        ],
        options: {
          transfer: false,
          showIcon: 2,
          durationSeconds: null,
          expiry: null,
          description: "The telescoping haft is extended: the weapon is a quarterstaff (versatile, 1d8 two-handed). Use the activity again to change it back into a mace.",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Cure Wounds": { level: 3, activation: { type: "action", value: 1, condition: "While holding the weapon" } },
      "Dispel Magic": { activation: { type: "action", value: 1, condition: "While holding the weapon" } },
      "Heal": { activation: { type: "action", value: 1, condition: MaceOfThePriest.HEAL_CONDITION } },
    });
    for (const activity of Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})) {
      // heal spends no charge: the weapon is destroyed instead
      if (activity.type === "cast" && (activity.name ?? "").startsWith("Heal")) {
        foundry.utils.setProperty(activity, "consumption.targets", []);
      }
    }
  }

}
