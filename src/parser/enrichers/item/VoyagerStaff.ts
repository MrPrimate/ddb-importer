import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastCharges, setItemCastDetails } from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Voyager Staff (Guildmasters' Guide to Ravnica): a +1 quarterstaff giving +1 to spell attacks
 * (DDB's modifiers), with 10 charges (1d6 + 4 back at dawn) to cast banishment (4), blink (3),
 * misty step (2), passwall (5) or teleport (7) as an action (Misty Step included) with your own
 * save DC. Spending the last charge calls for a d20, and a 1 makes the staff vanish. The casts are
 * DDB's item spells (its live record ships all five) or the ones read from the description.
 */
export default class VoyagerStaff extends DDBEnricherData {

  static CASTS = [
    { spell: "Banishment", charges: 4 },
    { spell: "Blink", charges: 3 },
    { spell: "Misty Step", charges: 2 },
    { spell: "Passwall", charges: 5 },
    { spell: "Teleport", charges: 7 },
  ];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const check = lastChargeCheck();
    foundry.utils.setProperty(check, "overrides.activationCondition", "After spending the last charge; on a 1, the staff vanishes forever (delete it manually)");
    return [check];
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastCharges(data, VoyagerStaff.CASTS);
    // "you can use an action to expend charges": Misty Step is a bonus action as a spell
    const action = { activation: actionActivation() };
    setItemCastDetails(data, Object.fromEntries(VoyagerStaff.CASTS.map(({ spell }) => [spell, action])));
  }

}
