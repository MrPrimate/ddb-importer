import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Ring of the Arcane Berserker (The Griffon's Saddlebag: Book Two), for a barbarian: chill touch at
 * will (DDB's cast, +5 to hit) as an action. 3 charges, 1d3 back at dawn (DDB's): a charge as part of
 * casting lets you cast a spell while raging, and your rage doesn't end for not attacking that turn
 * (Rage Casting). You can concentrate on spells while raging, with Disadvantage on Constitution saves
 * to keep that concentration when you take damage (an effect gated on the Rage effect's raging
 * status). DDB's touch utility is replaced.
 */
export default class RingOfTheArcaneBerserker extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Rage Casting", {
        activationType: "special",
        condition: "As part of casting a spell while raging: you can cast it, and your rage doesn't end at the end of your turn for not attacking a hostile creature. While raging you can concentrate on spells, with Disadvantage on Constitution saves to maintain it when you take damage",
        charges: "1",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Ring of the Arcane Berserker: Raging Concentration",
        changes: [
          { ...helper.concentrationRollModeChange(helper.DISADVANTAGE), conditions: helper.conditions(helper.statusFilter("raging")) },
        ],
        options: {
          transfer: true,
          description: "While raging, Disadvantage on Constitution saving throws to maintain concentration.",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    // a cantrip from an item is cast at will
    setItemCastUses(this.data, { unlimited: ["Chill Touch"] });
    setItemCastDetails(this.data, {
      "Chill Touch": { activation: actionActivation("While wearing the ring"), attack: 5 },
    });
  }

}
