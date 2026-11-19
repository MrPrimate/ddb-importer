import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Dr Dhrolin's Miner. DDB's tremorsense modifiers (a 10 ft base plus 20) are always on, but
 * Familiar Rumble only works underground, so they become a toggle: 30 ft, or 20 ft more than an
 * existing Tremorsense. The belt lamp is a light toggle. DDB's Cave-in! advantage is restricted
 * and emits nothing; with AC5e it is an opt-in on skill checks and saving throws.
 */
export default class Miner extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const toggle = (description: string) => ({
      transfer: true,
      disabled: true,
      durationSeconds: null,
      expiry: null,
      description,
    });
    const caveIn = "optin; name=Cave-in!; description=To escape falling natural rocks, not traps or buildings";
    return [
      {
        name: "Familiar Rumble: Underground",
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("10", 10, "system.attributes.senses.ranges.tremorsense"),
          DDBEnricherData.ChangeHelper.unsignedAddChange("20", 20, "system.attributes.senses.ranges.tremorsense"),
        ],
        options: toggle("While underground, Tremorsense 30 feet, or 20 feet more if you already have Tremorsense."),
      },
      {
        name: "Portable Lamp",
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("20", 20, "token.light.bright"),
          DDBEnricherData.ChangeHelper.upgradeChange("40", 20, "token.light.dim"),
        ],
        options: toggle("Your belt lamp sheds Bright Light in a 20-foot radius and Dim Light for a further 20 feet."),
      },
      {
        name: "Cave-in!",
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(caveIn, 20, "flags.automated-conditions-5e.skill.advantage"),
          DDBEnricherData.ChangeHelper.ac5eChange(caveIn, 20, "flags.automated-conditions-5e.save.advantage"),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Advantage on skill checks and saving throws to escape falling natural rocks.",
        },
      },
    ];
  }

}
