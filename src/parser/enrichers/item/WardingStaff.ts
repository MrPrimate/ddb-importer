import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, weaponDamageBonus, weaponDamageEnchantment } from "./_ItemActivities";

/**
 * Warding Staff (The Griffon's Saddlebag: Book Two): a magic quarterstaff dealing an extra 1d6
 * radiant (a passive enchantment's damage rule on its attacks, while attuned, in place of DDB's
 * attack part), whose brazier sheds bright light 20 feet and dim light 20 more while held (a
 * transferring light effect). A friendly creature within reach can take the floating orb as a bonus
 * action (Take the Orb), coming under warding bond as if you cast it: +1 AC and saving throws and
 * resistance to all damage, while you take the damage it takes as the spell says. Once per dawn (DDB's
 * use), a bonus action teleports you within 5 feet of the orb's carrier, or the carrier to you
 * (Orb Teleport).
 */
export default class WardingStaff extends DDBEnricherData {

  static ORB = "Take the Orb";

  override get activity(): IDDBActivityData {
    return {
      noeffect: true,
      data: {
        damage: { includeBase: true, parts: [] },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const activities = [
      itemFeature(WardingStaff.ORB, {
        activationType: "bonus",
        condition: "A friendly creature within the staff's reach takes the orb, using its own bonus action",
        range: { value: "5", units: "ft" },
        targetCreature: true,
        duration: {
          value: "",
          units: "spec",
          special: "Until the orb is more than 60 feet from you, you no longer hold the staff, you die or are incapacitated, or you end it (no action); the orb then returns to the staff",
        },
        effects: true,
      }),
      itemFeature("Orb Teleport", {
        type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
        activationType: "bonus",
        charges: "1",
        condition: "Speak the orb's command word: teleport up to 60 feet to an unoccupied space you can see within 5 feet of a creature carrying the orb, or that creature teleports to a space it can see within 5 feet of you",
        range: { value: "60", units: "ft" },
      }),
    ];
    // neither follows a staff attack; midi would otherwise run the orb's bond on every hit
    for (const activity of activities) {
      foundry.utils.setProperty(activity, "overrides.data.midiProperties", { otherActivityCompatible: false });
    }
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      weaponDamageEnchantment("Warding Staff: Radiant Damage", [weaponDamageBonus(this, "1d6[radiant]")], {
        description: "While you are attuned, the staff deals an extra 1d6 radiant damage to any target it hits.",
      }),
      {
        name: "Warding Staff: Brazier Light",
        tokenChanges: [
          helper.upgradeChange(20, 20, "token.light.bright"),
          helper.upgradeChange(40, 20, "token.light.dim"),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "While you hold the staff, its brazier sheds bright light in a 20-foot radius and dim light for an additional 20 feet.",
        },
      },
      {
        name: "Warding Staff: Warding Bond",
        activityMatch: WardingStaff.ORB,
        changes: [
          helper.addChange("ALL", 20, "system.traits.dr.value"),
          helper.signedAddChange("1", 20, "system.attributes.ac.bonus"),
          ...DICTIONARY.actor.abilities.map((ability) => helper.signedAddChange("1", 20, `system.abilities.${ability.value}.save.roll.bonus`)),
        ],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "While carrying the staff's orb, this creature is under the warding bond spell as if the staff's wielder cast it: +1 to AC and saving throws and resistance to all damage, and each time it takes damage the wielder takes the same amount.",
        },
      },
    ];
  }

}
