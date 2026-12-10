import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Skyblinder Staff (Guildmasters' Guide to Ravnica): a +1 quarterstaff giving +1 to spell attacks
 * (DDB's modifiers). When a flying creature you can see within 30 feet makes an attack roll against
 * you, your reaction makes the staff flare: the attack has Disadvantage, and the attacker makes a
 * DC 15 Constitution save or is blinded until the start of its next turn. The parse found the save
 * and the status but no trigger, range or target. With AC5e the attack's Disadvantage is an opt-in
 * on the wielder that the attacker's roll offers within 30 feet, when the wielder can see it.
 */
export default class SkyblinderStaff extends DDBEnricherData {

  static FLARE = "Flare";

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(SkyblinderStaff.FLARE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "reaction",
        condition: "A flying creature you can see within 30 feet makes an attack roll against you; that attack has Disadvantage",
        save: { ability: ["con"], formula: "15" },
        range: { value: "30", units: "ft" },
        data: { duration: instantDuration() },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Skyblinder Staff: Flare",
      ac5eOnly: true,
      ac5eChanges: [
        DDBEnricherData.ChangeHelper.ac5eChange(
          "optin; distance <= 30 && isSeen; name=Skyblinder Staff; description=A flying attacker within 30 feet, when the wielder uses Flare",
          20,
          "flags.automated-conditions-5e.grants.attack.disadvantage",
        ),
      ],
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: "When you use Flare, the flying creature's attack against you has Disadvantage.",
      },
    }, {
      name: "Blinded",
      activityMatch: SkyblinderStaff.FLARE,
      statuses: ["Blinded"],
      options: { transfer: false, expiry: "targetStart" },
    }];
  }

}
