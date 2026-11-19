import DDBEnricherData from "../data/DDBEnricherData";

/** Northlands Long Haft Strike: Reaching Defense is a disabled +1 AC toggle for while you wield a Reach weapon. Bypass Shield is description. */
export default class LongHaftStrike extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Reaching Defense",
        changes: [DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "system.attributes.ac.bonus")],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "+1 AC while wielding a weapon with the Reach property.",
        },
      },
    ];
  }

}
