import DDBEnricherData from "../data/DDBEnricherData";
import { itemText, itemUses } from "./_ItemActivities";
import { selfRange } from "../data/ActivityShapes";

/**
 * Coat of Lies (Lairs of Etharis, Grim Hollow Campaign Guide): DDB's +1 AC and Deception Advantage
 * stay (narrowed to Deception on the 2024 record). Three times a day (2014) or on 3 charges regained
 * at dawn (2024), a Bonus Action lets the next spell cast before the start of your next turn skip its
 * Verbal and Somatic components; dnd5e has no field for that, so the effect is a reminder.
 */
export default class CoatOfLies extends DDBEnricherData {

  static ENHANCE = "Enhance Spell";

  override get activity(): IDDBActivityData {
    return {
      name: CoatOfLies.ENHANCE,
      activationType: "bonus",
      activationCondition: "While wearing the coat",
      targetType: "self",
      noTemplate: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        range: selfRange(),
        duration: { value: "", units: "spec", special: "Until you cast a spell or the start of your next turn", override: true },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Coat of Lies: Enhanced Spell",
      activityMatch: CoatOfLies.ENHANCE,
      options: {
        transfer: false,
        durationSeconds: 6,
        expiry: "turnStart",
        description: "The next spell you cast before the start of your next turn needs no Verbal or Somatic components.",
      },
      // with DAE the reminder also ends on the spell it enhances
      daeSpecialDurations: ["1Spell"],
    }];
  }

  override get override(): IDDBOverrideData {
    const dawn = (/\bat dawn\b/i).test(itemText(this));
    return {
      ...itemUses(this, "3", [{ period: dawn ? "dawn" : "day", type: "recoverAll" }]),
      func: ({ enricher }) => CoatOfLies.deceptionOnly(enricher.data),
    };
  }

  /**
   * The 2024 record's modifier gives Advantage on every Charisma check where the text gives it on
   * Deception only; the change is narrowed to the skill.
   */
  static deceptionOnly(data: { name?: string; effects?: I5eEffectData[] }): void {
    for (const effect of data.effects ?? []) {
      if (effect.name !== data.name) continue;
      const changes = foundry.utils.getProperty(effect, "system.changes") as IActiveEffectChangeData[] | undefined;
      for (const change of changes ?? []) {
        if (change.key === "system.abilities.cha.check.roll.mode") change.key = "system.skills.dec.roll.mode";
      }
    }
  }

}
