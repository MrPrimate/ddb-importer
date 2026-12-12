import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, itemProperty } from "./_ItemActivities";
import { activityRoll, damagePatch, instantDuration, specialDuration, specialRange } from "../data/ActivityShapes";

/**
 * Gentleman's Saber (The Griffon's Saddlebag: Book Two; the Longsword and Scimitar variants share
 * it): a +1 sword (DDB's) whose opportunity attack hits deal an extra 1d6 slashing (its own damage
 * activity, in place of DDB's "Restriction:" attack), both without attunement (optional attunement,
 * with the barrier gated on it). Attuned, its 3 charges (1d3 back at dawn,
 * DDB's) power a reaction when you're hit by a ranged attack: roll a d6 and add the number to your
 * AC against ranged attacks until the start of your next turn, including the triggering attack. One
 * effect per result to apply after the roll: AC5e's modifyAC against ranged attacks, or without it
 * a flat AC bonus (which also counts against melee attacks, so remove it if one comes first).
 */
export default class GentlemansSaber extends WeaponProperties {

  static BARRIER = "Spectral Barrier";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Opportunity Attack Damage", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["slashing"] })],
        condition: "You hit with an opportunity attack made with the sword",
        range: specialRange("The creature hit"),
        noeffect: true,
        data: { damage: damagePatch({ critical: true }), duration: instantDuration() },
      }),
      itemFeature(GentlemansSaber.BARRIER, {
        activationType: "reaction",
        condition: "You're hit by a ranged attack while holding the sword: roll a d6 and apply the barrier effect matching the result",
        charges: "1",
        duration: specialDuration("Until the start of your next turn"),
        roll: activityRoll({ formula: "1d6", name: "Barrier AC Bonus" }),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const options: IDDBEffectOptions = { transfer: false, durationSeconds: 6, expiry: "sourceStart" };
    return [1, 2, 3, 4, 5, 6].flatMap((bonus) => {
      const name = `Spectral Barrier (+${bonus})`;
      const description = `A domed, spectral barrier grants a +${bonus} bonus to AC against ranged attacks until the start of your next turn, including against the triggering attack.`;
      return [
        {
          name,
          activityMatch: GentlemansSaber.BARRIER,
          ac5eOnly: true,
          ac5eChanges: [helper.ac5eChange(`bonus=${bonus}; actionType.rwak || actionType.rsak`, 20, "flags.automated-conditions-5e.modifyAC")],
          options: { ...options, description },
        },
        {
          name,
          activityMatch: GentlemansSaber.BARRIER,
          ac5eNever: true,
          changes: [helper.unsignedAddChange(`${bonus}`, 20, "system.attributes.ac.bonus")],
          options: { ...options, description: `${description} This bonus also counts against melee attacks: remove the effect before a melee attack against you.` },
        },
      ];
    });
  }

  override async cleanup(): Promise<void> {
    // the +1 and the opportunity damage work unattuned; only the charges need attunement
    if ("attunement" in this.data.system) foundry.utils.setProperty(this.data, "system.attunement", "optional");
    for (const activity of Object.values(this.data.system?.activities ?? {}) as I5eActivity[]) {
      if (activity.name === GentlemansSaber.BARRIER) foundry.utils.setProperty(activity, "visibility.requireAttunement", true);
    }
  }

}
