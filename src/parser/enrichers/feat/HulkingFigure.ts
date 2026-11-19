import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Grim Hollow Hulking Figure. Brutal is DDB's action (see BrutalExtraDamage). Powerful's carrying
 * capacity modifier emits nothing, so it is dnd5e's Powerful Build flag, as the Powerful Build
 * trait uses. dnd5e steps the size up without the feat's Large cap, so a creature already Large
 * (Enlarge on a Medium character) counts as Huge; only a size-dependent encumbrance multiplier
 * could avoid that, which the edge case does not justify. Intimidating lets you add your Strength
 * modifier to Charisma (Intimidation, Performance and Persuasion) checks: an AC5e opt-in, or a
 * disabled toggle without it.
 */
export default class HulkingFigure extends DDBEnricherData {

  static SKILLS = ["itm", "prf", "per"];

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const description = "You can add your Strength modifier to Charisma (Intimidation, Performance, or Persuasion) checks.";
    // a skill rolled with another ability (Strength (Intimidation)) would add Strength twice
    const skillCondition = `(${HulkingFigure.SKILLS.map((skill) => `skill.${skill}`).join(" || ")}) && ability.cha`;
    return [
      {
        name: "Powerful",
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("true", 20, "flags.dnd5e.powerfulBuild"),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "You count as one size larger when determining your carrying capacity.",
        },
      },
      {
        name: "Intimidating",
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            `bonus=@abilities.str.mod; optin; name=Intimidating; description=Add your Strength modifier; ${skillCondition}`,
            20,
            "flags.automated-conditions-5e.skill.bonus",
          ),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description,
        },
      },
      {
        name: "Intimidating",
        ac5eNever: true,
        changes: HulkingFigure.SKILLS.map((skill) =>
          DDBEnricherData.ChangeHelper.unsignedAddChange("@abilities.str.mod", 20, `system.skills.${skill}.roll.bonus`),
        ),
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: `${description} Enable this effect for those checks.`,
        },
      },
    ];
  }

}
