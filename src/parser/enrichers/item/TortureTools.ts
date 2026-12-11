import DDBEnricherData from "../data/DDBEnricherData";
import { hasItemSource, itemProperty } from "./_ItemActivities";
import { checkPatch, instantDuration } from "../data/ActivityShapes";

/**
 * Torture Tools (Steinhardt's Guide to the Eldritch Hunt): an hour of use on a Restrained creature gives
 * it a level of Exhaustion, then a Dexterity (Torture Tools) check against 20 minus its Constitution
 * modifier; on a failure it takes 10 Bludgeoning, Piercing or Slashing damage of your choice. The tool
 * used Charisma. Intimidation checks against a creature you have used them on add twice your
 * Proficiency Bonus: an AC5e opt-in, or a disabled effect without AC5e. Source-gated, as the name is
 * generic.
 */
export default class TortureTools extends DDBEnricherData {

  static INTIMIDATE = "Torture Tools: Intimidation";

  get isSteinhardts(): boolean {
    return hasItemSource(this, 249);
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isSteinhardts) return null;
    return {
      name: "Use the Tools",
      activationType: "hour",
      activationValue: 1,
      activationCondition: "After an hour of use on a Restrained creature, it gains 1 Exhaustion level; then make this check against a DC of 20 minus the creature's Constitution modifier. On a failure the creature takes 10 damage (Torture Damage)",
      overrideActivation: true,
      data: {
        check: checkPatch({ ability: "dex" }),
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.isSteinhardts) return [];
    return [
      itemProperty("Torture Damage", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "When your check fails: 10 Bludgeoning, Piercing or Slashing damage of your choice",
        damageParts: [DDBEnricherData.basicDamagePart({ bonus: "10", types: ["bludgeoning", "piercing", "slashing"] })],
        noeffect: true,
        data: { duration: instantDuration() },
      }),
    ];
  }

  override get override(): IDDBOverrideData | null {
    return this.isSteinhardts ? { data: { "system.ability": "dex" } } : null;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isSteinhardts) return [];
    const helper = DDBEnricherData.ChangeHelper;
    const name = TortureTools.INTIMIDATE;
    const description = "With proficiency in the torture tools, Charisma (Intimidation) checks against a creature you have used them on add twice your Proficiency Bonus.";
    return [
      {
        name,
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange(`bonus=2 * @prof; optin; skill.itm; ability.cha; name=${name}; description=Against a creature you have used the torture tools on, if you are proficient with them`, 20, "flags.automated-conditions-5e.check.bonus"),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      {
        name,
        ac5eNever: true,
        changes: [helper.unsignedAddChange("2 * @prof", 20, "system.skills.itm.roll.bonus")],
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect for a qualifying check.` },
      },
    ];
  }

}
