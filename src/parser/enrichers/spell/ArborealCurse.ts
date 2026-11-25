import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Flesh to Stone's shape, as the official dnd5e 2014 copy builds it: the cast's save Restrains,
 * and a slot-free end-of-turn save offers failure and success trackers and the Petrified effect for
 * the third failure (midi offers the three as a choice). The 2024 text adds Speed 0 until the start
 * of the caster's next turn on a successful first save. DDB's data links both conditions to the
 * cast, which would Petrify on the first failure.
 */
export default class ArborealCurse extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Petrification Save",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateSave: true,
          generateDamage: false,
          noSpellslot: true,
          generateConsumption: false,
          generateDuration: true,
          durationOverride: { units: "inst", concentration: false },
          activationOverride: {
            type: "special",
            value: 1,
            condition: "At the end of each of the target's turns while it is Restrained by this spell",
          },
        },
        overrides: {
          noConsumeTargets: true,
          noSpellslot: true,
          data: {
            midiProperties: { chooseEffects: true },
          },
        },
      },
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  /**
   * The 2024 text's "until the start of your next turn" belongs to the Speed 0 alone; without an
   * explicit duration the prose parser stamps it onto every effect.
   */
  get lastingOptions(): IDDBEffectHint["options"] {
    return this.is2014 ? {} : { durationSeconds: null, expiry: null };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Arboreal Curse: Restrained",
        activityMatch: "Cast",
        statuses: ["Restrained"],
        options: this.lastingOptions,
      },
      ...(this.is2014
        ? []
        : [{
          name: "Arboreal Curse: Unable to Move",
          activityMatch: "Cast",
          onSave: true,
          changes: [
            DDBEnricherData.ChangeHelper.movementMultiplierChange("0", 20),
          ],
          options: { expiry: "sourceStart" },
        } as IDDBEffectHint]),
      {
        name: "Arboreal Curse: Failed Save",
        activityMatch: "Petrification Save",
        options: {
          ...this.lastingOptions,
          description: "A failed save against Arboreal Curse. Three failures turn the creature into a tree.",
        },
      },
      {
        name: "Arboreal Curse: Successful Save",
        activityMatch: "Petrification Save",
        onSave: true,
        options: {
          ...this.lastingOptions,
          description: "A successful save against Arboreal Curse. Three successes end the spell's effect.",
        },
      },
      {
        name: "Arboreal Curse: Petrified",
        activityMatch: "Petrification Save",
        statuses: ["Petrified"],
        options: {
          // the creature stays a tree until the effect is reversed, past the spell's end
          durationSeconds: null,
          expiry: null,
          description: "Turned into a tree on the third failed save.",
        },
      },
    ];
  }

}
