import DDBEnricherData from "../data/DDBEnricherData";
import SRDSummonItem from "./SRDSummonItem";
import { itemUses } from "./_ItemActivities";

/**
 * Figurine of Wondrous Power, Byeshk Worg Pack (Frontiers of Eberron: Quickstone): four figurines,
 * thrown one or several at a time as a Magic action to points within 60 feet to become SRD Worgs
 * for up to 1 hour (the summon table's entry, one figurine a charge). A figurine can't be used
 * again for 7 days after it reverts, which dnd5e cannot time, so the four uses are restored by
 * hand. The worgs' byeshk traits are an effect dnd5e's summon applies to each worg: Immunity to
 * Psychic damage, can't be Charmed or Frightened, and the Bite's 2d6 more against Aberrations, an
 * AC5e damage bonus on the worg (dnd5e alone has no creature-type condition, so it is described).
 */
export default class FigurineOfWondrousPowerByeshkWorgPack extends SRDSummonItem {

  override get override(): IDDBOverrideData {
    return itemUses(this, "4");
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Byeshk Worg",
        activityMatch: "Throw Figurines",
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "The worg is Immune to Psychic damage and can't be Charmed or Frightened. Its Bite deals an extra 2d6 damage against Aberrations.",
        },
        changes: [
          helper.damageImmunityChange("psychic"),
          helper.conditionImmunityChange("charmed"),
          helper.conditionImmunityChange("frightened"),
        ],
        ac5eChanges: [
          helper.ac5eChange("bonus=2d6[piercing]; item.name === 'Bite' && opponentActor.creatureType.includes('aberration')", 20, "flags.automated-conditions-5e.damage.bonus"),
        ],
      },
    ];
  }

}
