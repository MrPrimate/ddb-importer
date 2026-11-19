import DDBEnricherData from "../data/DDBEnricherData";

/** Northlands Shield Wall: Shoulder to Shoulder is a disabled +1 AC toggle for you (and a shielded adjacent ally). Shield Ally is the `ShieldAlly` reaction. */
export default class ShieldWall extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Shoulder to Shoulder",
        changes: [DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "system.attributes.ac.bonus")],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "+1 AC while you and an adjacent ally both wield a Shield; the ally gains it too.",
        },
      },
    ];
  }

}
