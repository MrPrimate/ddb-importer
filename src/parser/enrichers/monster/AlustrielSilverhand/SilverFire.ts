import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * Silver fire wreathes Alustriel for 1 hour: truesight within the text's range on the actor, from
 * which dnd5e's sense sync derives the token's vision. Argent Blaze being usable only while it
 * burns, ending it early, and the divination it blocks are by hand.
 */
export default class SilverFire extends _MonsterFeatureSupport {

  get truesight(): string | null {
    return (/\bgains truesight within (\d+) feet\b/i).exec(this.text)?.[1] ?? null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.truesight) return null;
    return { targetSelf: true, noTemplate: true, rangeSelf: true };
  }

  override get effects(): IDDBEffectHint[] {
    const truesight = this.truesight;
    if (!truesight) return [];
    return [
      {
        name: "Silver Fire",
        activityTypesMatch: ["utility"],
        changes: [_MonsterFeatureSupport.ChangeHelper.upgradeChange(truesight, 20, "system.attributes.senses.ranges.truesight")],
        options: {
          durationSeconds: 3600,
          description: `Truesight within ${truesight} feet, and Argent Blaze can be used, for 1 hour or until incapacitated or quenched as a bonus action.`,
        },
      },
    ];
  }

}
