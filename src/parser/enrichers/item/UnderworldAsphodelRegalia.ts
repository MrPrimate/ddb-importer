import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { activityDuration, activitySave, damagePatch, limitedUses, specialActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Underworld Asphodel Regalia: the wearer casts animate dead from it a number of times equal to
 * their spellcasting ability modifier, regaining them at dusk. The wearer is always under a
 * sanctuary that wards only against undead, the at-will cast on themselves. Chthonic Command forces
 * an undead within 60 feet to make a Wisdom save against the wearer's spell save DC, as often as
 * their spellcasting ability modifier per dusk; on a failure it is dismissed (fleeing) or obeys
 * (charmed) for 1 minute.
 */
export default class UnderworldAsphodelRegalia extends DDBEnricherData {

  static COMMAND = "Chthonic Command";

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  // the parse's description utility is Chthonic Command
  override get activity(): IDDBActivityData {
    return {
      name: UnderworldAsphodelRegalia.COMMAND,
      primaryOnly: true,
      activationType: "action",
      activationCondition: "An undead creature; one immune to turn undead features automatically succeeds",
      addActivityConsume: true,
      noTemplate: true,
      overrideTarget: true,
      targetType: "creature",
      targetCount: 1,
      overrideRange: true,
      rangeType: "ft",
      rangeValue: 60,
      data: {
        save: activitySave({ ability: ["wis"], calculation: "spellcasting" }),
        damage: damagePatch({ onSave: "none", parts: [] }),
        uses: limitedUses({ max: "@attributes.spell.mod", period: "dusk" }),
        duration: activityDuration({ units: "minute", value: "1" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: `${UnderworldAsphodelRegalia.COMMAND}: Dismissal`,
        activityMatch: UnderworldAsphodelRegalia.COMMAND,
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "The creature spends its turns moving as far away from the regalia's wearer as it can and can't willingly move within 30 feet of them. It can't take reactions, and for its action it can only Dash or try to escape an effect that prevents it from moving (Dodge if it has nowhere to move). Ends early if the creature takes any damage.",
        },
      },
      {
        name: `${UnderworldAsphodelRegalia.COMMAND}: Obedience`,
        activityMatch: UnderworldAsphodelRegalia.COMMAND,
        statuses: ["Charmed"],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "The creature is charmed by the regalia's wearer, who can issue it telepathic commands it does its best to obey. Each time it takes damage it repeats the Wisdom save, ending the effect on a success.",
        },
      },
    ];
  }

  // the cast's and the command's own uses keep their spent count across a re-import
  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { limited: ["Animate Dead"], unlimited: ["Sanctuary"], max: "@attributes.spell.mod", period: "dusk" });
    setItemCastDetails(this.data, {
      Sanctuary: {
        activation: specialActivation("Always on while worn: on yourself, against undead only"),
        range: { value: "", units: "self" },
        target: targetPatch({
          type: "self",
          count: "1",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, stationary: false, type: "", size: "", width: "", height: "", units: "ft" }),
        }),
      },
    });
  }

}
