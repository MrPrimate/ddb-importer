import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * Viln's scimitar of speed comes as two weapons: the action's attack, and a trait ("can make one
 * attack with it as a bonus action on her turn") that the parser reads as a bare damage roll with
 * no to-hit or ability it can place. The action's attack gets a bonus action copy; the trait keeps
 * a bonus action note with no damage.
 */
export default class ScimitarOfSpeed extends _MonsterFeatureSupport {

  get isTrait(): boolean {
    return this.parser.type === "special";
  }

  override get type(): IDDBActivityType | null {
    return this.isTrait ? _MonsterFeatureSupport.ACTIVITY_TYPES.UTILITY : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isTrait) return null;
    return {
      activationType: "bonus",
      activationCondition: "Make the bonus action attack from the Scimitar of Speed action",
      removeDamageParts: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isTrait) return [];
    return [
      {
        duplicate: true,
        overrides: {
          name: "Bonus Action Attack",
          activationType: "bonus",
          activationCondition: "One attack on her turn",
        },
      },
    ];
  }

}
