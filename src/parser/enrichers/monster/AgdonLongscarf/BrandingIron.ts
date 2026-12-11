import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/** The hit brands the target for 24 hours; Agdon is invisible to branded creatures. */
export default class BrandingIron extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Branding Iron: Branded",
        activityTypesMatch: ["attack"],
        options: {
          durationSeconds: 86400,
          description: "Magically branded: Agdon is invisible to this creature. Any spell that ends a curse removes the brand.",
        },
      },
    ];
  }

}
