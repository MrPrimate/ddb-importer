import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";

/**
 * Voyager Staff (Guildmasters' Guide to Ravnica): a +1 quarterstaff giving +1 to spell attacks
 * (DDB's modifiers), with 10 charges (1d6 + 4 back at dawn) to cast banishment (4), blink (3),
 * misty step (2), passwall (5) or teleport (7) as an action (Misty Step included) with your own
 * save DC. Spending the last charge calls for a d20, and a 1 makes the staff vanish. DDB's live
 * record ships the five item spells; the casts built here cover a record that has none.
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
    const shipped = shippedItemSpellNames(this);
    const casts = VoyagerStaff.CASTS
      .filter((cast) => !shipped.includes(cast.spell))
      .map(({ spell, charges }) => itemCast(spell, { charges }));
    const check = lastChargeCheck();
    foundry.utils.setProperty(check, "overrides.activationCondition", "After spending the last charge; on a 1, the staff vanishes forever (delete it manually)");
    return [...casts, check];
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastCharges(data, VoyagerStaff.CASTS);
    // "you can use an action to expend charges": Misty Step is a bonus action as a spell
    const action = { activation: { type: "action" as const, value: 1, condition: "" } };
    setItemCastDetails(data, Object.fromEntries(VoyagerStaff.CASTS.map(({ spell }) => [spell, action])));
  }

}
