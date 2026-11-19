import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Northlands Spear Expert: Deflecting Haft is a disabled +1 AC toggle for while you hold a Spear;
 * Spear Ready is an AC5e attack opt-in for a readied Spear attack. Expert Thrower's 30/90 range is
 * description.
 */
export default class SpearExpert extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Deflecting Haft",
        changes: [DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "system.attributes.ac.bonus")],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "+1 AC while holding a Spear.",
        },
      },
      {
        name: "Spear Ready",
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "optin; name=Spear Ready; description=The attack triggered by your Ready action; item.type.baseItem === 'spear'",
            20,
            "flags.automated-conditions-5e.attack.advantage",
          ),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Advantage on the attack you make with a Spear when you take the Ready action.",
        },
      },
    ];
  }

}
