import DDBEnricherData from "../data/DDBEnricherData";
import DoubleBladedScimitar from "./DoubleBladedScimitar";

/**
 * Revenant Double-Bladed Scimitar: a double-bladed scimitar (its bonus attack included) that, while
 * wielded with two hands, has finesse (DDB's weapon property modifier) and gives +1 AC. DDB's +1 AC
 * modifier is restricted to holding the weapon, which the generic AC parse does not take, so it is a
 * worn effect here (dnd5e suppresses it while the weapon is unequipped).
 */
export default class RevenantDoubleBladedScimitar extends DoubleBladedScimitar {

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Revenant Blade",
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: "+1 bonus to AC while you wield this weapon with two hands.",
      },
      changes: [DDBEnricherData.ChangeHelper.unsignedAddChange("1", 18, "system.attributes.ac.bonus")],
    }];
  }

}
