import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemFeature, setItemCastDetails } from "./_ItemActivities";
import { activityRoll, permanentDuration, specialActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Malleus Macabre (Grim Hollow Campaign Guide): +4 to damage rolls only (the weapon's damage bonus,
 * in place of DDB's restricted attack), and a Critical Hit on a 19 or 20 (17-20 with features that
 * widen your melee critical range, by hand). After dealing damage on a Critical Hit there is a 25%
 * chance it casts Cloudkill at level 9 centered on you: the roll and the free cast (a sphere on you).
 * The curse's Disadvantage on attacks with other weapons is a dnd5e rule on weapon attacks not made
 * with the club, applied by Cursed when you attune (the curse outlasts unequipping the club); disable
 * it while no foe you can see or hear is within 60 feet. The Cloudkill cast is kept out of the
 * spellbook and only follows a low Kokela's Wrath roll.
 */
export default class MalleusMacabre extends DDBEnricherData {

  static CURSED = "Cursed";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.data.type !== "weapon") return [];
    return [
      itemFeature("Kokela's Wrath", {
        condition: "Whenever you roll a Critical Hit with this weapon, after dealing damage: on a 25 or lower it casts Cloudkill at level 9 centered on you",
        roll: activityRoll({ formula: "1d100", name: "Cloudkill Chance" }),
      }),
      itemCast("Cloudkill", { level: 9 }),
      itemFeature(MalleusMacabre.CURSED, {
        condition: "When you attune to the club: apply the curse to yourself, and remove it after you spend one year at least a mile away from the weapon",
        duration: permanentDuration(),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.data.type !== "weapon") return [];
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Malleus Macabre: Cursed",
      activityMatch: MalleusMacabre.CURSED,
      changes: [
        helper.ruleDisadvantageChange("attack", {
          // the 2014 SRD Unarmed Strike is classified as a weapon attack, but is not a weapon
          conditions: [helper.WEAPON_ATTACK_FILTER, { o: "NOT", v: this.selfIdentifierFilter }, { o: "NOT", v: { k: "item.identifier", o: "exact", v: "unarmed-strike" } }],
        }),
      ],
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "While cursed, you have Disadvantage on attack rolls with weapons other than Malleus Macabre, unless no foe you can see or hear is within 60 feet of you: disable this effect then. Remove it when the curse ends.",
      },
    }];
  }

  // Cloudkill from Kokela's Wrath is centered on the wielder, not placed at the spell's range
  static CLOUDKILL_DETAILS = {
    activation: specialActivation("Only when Kokela's Wrath rolls 25 or lower after a Critical Hit: center the sphere on your own token"),
    spellbook: false,
    range: { value: "", units: "self" as TDistanceUnit },
    target: targetPatch({
      type: "",
      count: "",
      choice: false,
      special: "",
      template: templatePatch({ count: "1", contiguous: false, type: "sphere", size: "20", width: "", height: "", units: "ft" }),
    }) as Omit<I5eActivityTarget, "override">,
  };

  override async cleanup(): Promise<void> {
    if (this.data.type !== "weapon") return;
    const activities = this.data.system.activities as Record<string, I5eActivity> | undefined;
    for (const [id, activity] of Object.entries(activities ?? {})) {
      if (activity.type !== "attack") continue;
      if ((activity.name ?? "").startsWith("Restriction:")) delete activities![id];
      // dnd5e 6 reads the critical threshold from each attack activity, not the weapon
      else {
        foundry.utils.setProperty(activity, "attack.critical.threshold", 19);
        foundry.utils.setProperty(activity, "activation.condition", "If you have a feature that widens your melee critical range, this weapon scores a Critical Hit on a 17-20: lower this attack's critical threshold to 17");
        foundry.utils.setProperty(activity, "activation.override", true);
      }
    }
    setItemCastDetails(this.data, { "Cloudkill": MalleusMacabre.CLOUDKILL_DETAILS });
    foundry.utils.setProperty(this.data, "system.damage.base.bonus", "4");
  }

}
