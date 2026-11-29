import DDBEnricherData from "../data/DDBEnricherData";
import { DICTIONARY } from "../../../config/_module";
import DDBModifiers from "../../lib/DDBModifiers";
import type DDBItem from "../../item/DDBItem";

/**
 * The Ioun stones of Historical, Natural and Religious Knowledge (Lost Laboratory of Kwalish): while
 * the stone orbits your head you gain proficiency in its skill, or a +1 bonus to checks with it if
 * already proficient. DDB's modifier gives the proficiency.
 *
 * On a character import the stored skill already includes the stone's proficiency (the skills
 * parse reads every attuned item's modifiers), so the character's own proficiency is worked out
 * here from DDB's class, species, background and feat modifiers and any custom override, and the
 * +1 is added outright or not at all. A munched stone cannot know its wearer: its +1 is conditioned
 * on the skill being proficient before effects apply, which on an actor given the item is the
 * character's own proficiency (one another item's effect grants does not count).
 */
export default class IounKnowledge extends DDBEnricherData {

  static SKILLS: Record<string, string> = {
    "Ioun Stone of Historical Knowledge": "his",
    "Ioun Stone of Natural Knowledge": "nat",
    "Ioun Stone of Religious Knowledge": "rel",
  };

  get skill(): string | null {
    return IounKnowledge.SKILLS[this.ddbParser?.originalName ?? this.data.name ?? ""] ?? null;
  }

  /** Whether the importing character is proficient in the skill without its items; null when munched. */
  get ownProficiency(): boolean | null {
    const parser = this.ddbParser as DDBItem;
    const ddb = parser?.ddbData;
    const character = parser?.ddbCharacter;
    if (parser?.isMuncher || !ddb?.character || !character) return null;
    const lookup = DICTIONARY.actor.skills.find((skill) => skill.name === this.skill);
    if (!lookup) return null;
    const modifiers = [
      DDBModifiers.getChosenClassModifiers(ddb, { includeExcludedEffects: true }),
      DDBModifiers.getModifiers(ddb, "race", true),
      DDBModifiers.getModifiers(ddb, "background", true),
      DDBModifiers.getModifiers(ddb, "feat", true),
    ].flat();
    const proficiency = character.getCustomSkillProficiency(lookup) ?? character.getSkillProficiency(lookup, modifiers);
    return proficiency >= 1;
  }

  override get effects(): IDDBEffectHint[] {
    const skill = this.skill;
    if (!skill) return [];
    const own = this.ownProficiency;
    if (own === false) return [];
    const change = DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, `system.skills.${skill}.bonuses.check`);
    if (own === null) change.conditions = DDBEnricherData.ChangeHelper.conditions({ k: `skills.${skill}.value`, o: "gte", v: 1 });
    return [{
      name: `${this.data.name}: Already Proficient`,
      changes: [change],
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: "+1 to checks with the skill when you are already proficient in it.",
      },
    }];
  }

}
