import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { feetRange } from "../data/ActivityShapes";

/**
 * Sword Between Worlds (Monsters of Drakkenheim), every sword: +2 (DDB's). Once per turn a Critical
 * Hit or a kill with it lets you teleport up to 120 feet. Separately, once per turn, teleporting next to a creature
 * while wielding it (by any means, Dimension Door included) allows one attack against it as part of
 * the same action or Bonus Action: a description-only activity, the attack is the weapon's own. A Magic action casts
 * Dimension Door (DDB's cast) once per Short or Long Rest. Curse: Disadvantage on saves against
 * being forcibly teleported or sent to another plane, an AC5e opt-in, or a disabled effect to
 * enable for such a save without it.
 */
export default class SwordBetweenWorlds extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.data.type !== "weapon") return [];
    return [
      itemFeature("Step Between Worlds", {
        condition: "Once per turn, immediately after you score a Critical Hit or reduce a creature to 0 Hit Points with this weapon: teleport to an unoccupied space you can see",
        range: feetRange("120"),
      }),
      itemFeature("Strike Between Worlds", {
        condition: "Once per turn, when you teleport to an unoccupied space within 5 feet of another creature while wielding this weapon: make one weapon attack against it with this weapon as part of the same action or Bonus Action used to teleport",
        targetCreature: true,
        rangeSpecial: "A creature within 5 feet of where you arrive",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const name = "Curse: Unmoored";
    const description = "Curse. You have Disadvantage on saving throws against any spell or other effect which would forcibly teleport you or send you to another plane of existence.";
    return [
      {
        name,
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange(`optin; name=${name}; description=A save against being forcibly teleported or sent to another plane`, 20, "flags.automated-conditions-5e.save.disadvantage"),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      {
        name,
        ac5eNever: true,
        changes: DICTIONARY.actor.abilities.map((ability) => helper.abilitySaveRollModeChange(ability.value, helper.DISADVANTAGE)),
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect for such a save.` },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    for (const activity of Object.values(activities)) {
      if (activity.type !== "cast" || !(activity.name ?? "").startsWith("Dimension Door")) continue;
      activity.activation = { type: "action", value: 1, condition: "A Magic action while holding the sword", override: true };
      activity.uses = { spent: 0, max: "1", recovery: [{ period: "sr", type: "recoverAll", formula: "" }] };
      foundry.utils.setProperty(activity, "consumption.targets", [
        { type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
      ]);
    }
  }

}
