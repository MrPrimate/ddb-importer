import DamageAura from "../Generic/DamageAura";

/**
 * The Ice Elemental's turn-start aura. Its Aversion to Fire trait switches the aura off for the
 * elemental's next turn after it takes Fire damage, which the GM handles by skipping that trigger.
 */
export default class PiercingForm extends DamageAura {

  override get activity(): IDDBActivityData | null {
    const activity = super.activity;
    if (!activity) return null;
    return {
      ...activity,
      activationCondition: `${activity.activationCondition} Skip it on the elemental's next turn after it takes Fire damage (Aversion to Fire).`,
    };
  }

}
