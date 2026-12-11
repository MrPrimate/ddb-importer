import DDBEnricherData from "../data/DDBEnricherData";
import { attunementCheck, itemFeature, optinSkillAdvantage, setItemCastDetails, setItemCastManualUse } from "./_ItemActivities";
import { actionActivation, activityActivation, activityRoll } from "../data/ActivityShapes";

/**
 * The King in Yellow (Cthulhu by Torchlight): attuned by a DC 15 Charisma (Performance) check, which
 * inspecting the book compels. DDB's effect carries the Performance Advantage and the Perception,
 * Insight and Investigation Disadvantage; Deception Advantage applies only to lies drawn from the play
 * (an AC5e opt-in, or a disabled effect). Contact deity once per long rest (the item's use), always
 * reaching Hastur, with Charisma as the casting ability. Each long rest rolls a d20: on a 1 you can
 * cast call deity to summon Hastur before your next long rest, on a use of its own restored by hand.
 */
export default class TheKingInYellow extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Call of Hastur", {
        activationType: "longRest",
        condition: "When you finish a long rest: on a 1 restore the Call Deity cast's use, and you can cast it with the book to summon Hastur before your next long rest. Finishing a long rest without using it loses the benefit and gives you a level of exhaustion that can't be removed while you are attuned",
        roll: activityRoll({ formula: "1d20", name: "Call of Hastur" }),
      }),
      attunementCheck("cha", "prf", "15", "Inspecting the book compels the check; on a success you attune to it"),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return optinSkillAdvantage(
      "The King in Yellow: Lies of Carcosa",
      "dec",
      "Charisma (Deception) check for a lie drawn from The King in Yellow",
      "Advantage on Charisma (Deception) checks when your lie involves characters, scenes and locations drawn from The King in Yellow.",
    );
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    // call deity is not the long rest's contact deity use: it comes only from the d20's 1
    setItemCastManualUse(this.data, ["Call Deity"]);
    for (const activity of Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})) {
      // it starts unavailable until a long rest's 1, and stays out of the spellbook
      if (activity.type === "cast" && activity.name?.startsWith("Call Deity")) {
        foundry.utils.setProperty(activity, "uses.spent", 1);
        // a use restored on a 1 lasts only until the next long rest
        foundry.utils.setProperty(activity, "uses.recovery", [{ period: "lr", type: "loseAll", formula: "" }]);
        foundry.utils.setProperty(activity, "spell.spellbook", false);
      }
    }
    setItemCastDetails(this.data, {
      "Contact Deity": {
        activation: activityActivation({
          type: "minute",
          value: 1,
          condition: "Cast with the book, you always contact Hastur",
        }),
      },
      "Call Deity": {
        activation: actionActivation("Only after a long rest's d20 (Call of Hastur) rolls a 1, before your next long rest: you summon Hastur"),
      },
    });
    for (const activity of Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})) {
      if (activity.type === "cast") foundry.utils.setProperty(activity, "spell.ability", "cha");
    }
  }

}
