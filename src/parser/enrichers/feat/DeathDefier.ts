import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Crooked Moon Death Defier. Cling to Life adds the Constitution modifier (minimum 1) to death
 * saving throws through dnd5e's death save bonus; DDB emits no modifier for it. Cling to Life and
 * Enduring Vitality are DDB's actions.
 */
export default class DeathDefier extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Cling to Life",
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("max(1, @abilities.con.mod)", 20, "system.attributes.death.roll.bonus"),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Add your Constitution modifier (minimum of 1) to Death Saving Throws.",
        },
      },
    ];
  }

}
