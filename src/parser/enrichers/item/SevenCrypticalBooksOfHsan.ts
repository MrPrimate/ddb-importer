import DDBEnricherData from "../data/DDBEnricherData";
import { attunementCheck, dropAutoChanges, setItemCastDetails } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Seven Cryptical Books of Hsan (Cthulhu by Torchlight): attuned by a DC 20 Intelligence (Religion)
 * check. DDB's effect carries the Wisdom save Advantage. Its +1 DC covers only spells on the cleric
 * list, so it moves to a disabled effect to enable for one. Gate once per day without a slot, with
 * Wisdom as the casting ability, to the next of the books' seven locations. The extra prepared spells
 * and slot, and the exhaustion of a week without travel, are by hand.
 */
export default class SevenCrypticalBooksOfHsan extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      attunementCheck("int", "rel", "20", "To attune to the books"),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Seven Cryptical Books of Hsan: Cleric Spells",
        changes: [DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "system.bonuses.spell.dc")],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "A +1 bonus to the save DC of spells on the cleric spell list. Enable this effect while casting one.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        dropAutoChanges(enricher.data, ["system.bonuses.spell.dc"]);
      },
    };
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Gate": {
        activation: actionActivation("The gate opens to the next location the books describe: the second when cast again there, and from the seventh back to where you first used it"),
      },
    });
    for (const activity of Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})) {
      if (activity.type === "cast" && activity.name?.startsWith("Gate")) {
        foundry.utils.setProperty(activity, "spell.ability", "wis");
      }
    }
  }

}
