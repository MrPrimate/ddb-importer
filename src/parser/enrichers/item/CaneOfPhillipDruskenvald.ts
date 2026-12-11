import SRDSummonItem from "./SRDSummonItem";
import { itemFeature, removeItemCasts, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { isRelicRoot, relicBonus, relicRootNote } from "./_CrookedMoonRelic";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Cane of Phillip Druskenvald (The Crooked Moon Part One), a relic rod: a Spellcasting Focus whose
 * spell attack and save DC bonus DDB's records carry.
 *
 * - Eldritch Glutton (all): a Reaction after succeeding on a save against a spell that targets
 *   only you, storing it (once per dusk), and a Magic action to absorb it for a
 *   spell slot or Temporary Hit Points of three times its level, entered by hand.
 * - Allure of Sin (Very Rare+): DDB's Dominate Person cast at DC 16 + the bonus, once per dusk.
 * - Sin-Binder's Call (Legendary): three Hell Hounds, an Incubus or a Succubus, the summon table's
 *   entry, once per dusk.
 */
export default class CaneOfPhillipDruskenvald extends SRDSummonItem {

  static CALL = "Sin-Binder's Call";

  get dc(): number {
    return 16 + relicBonus(this);
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Eldritch Glutton", {
        activationType: "reaction",
        condition: "You succeed on a saving throw against a spell that targets only you: the spell has no effect and its energy is stored in the cane (a new spell replaces stored energy)",
        period: "dusk",
      }),
      itemFeature("Absorb Stored Energy", {
        activationType: "action",
        condition: "Regain an expended spell slot at least one level lower than the stored spell, or gain Temporary Hit Points equal to three times its level",
      }),
      ...(super.additionalActivities ?? []),
    ];
  }

  override get override(): IDDBOverrideData {
    const descriptionSuffix = relicRootNote(this, "ddbCaneOfPhillipDruskenvald");
    return {
      retainActivityUseSpent: true,
      ...(descriptionSuffix ? { descriptionSuffix } : {}),
    };
  }

  override async cleanup(): Promise<void> {
    await super.cleanup();
    // DDB's one use a dusk is Eldritch Glutton's, which has its own; on the Rare record, with no
    // casts to move it onto, nothing would spend it
    foundry.utils.setProperty(this.data, "system.uses", { max: "", spent: 0, recovery: [] });
    // the root carries every rarity's casts but builds at Rare
    if (isRelicRoot(this)) removeItemCasts(this.data, ["Dominate Person"]);
    setItemCastUses(this.data, { limited: ["Dominate Person"], period: "dusk" });
    setItemCastDetails(this.data, {
      "Dominate Person": {
        dc: this.dc,
        activation: actionActivation("The use is spent once a creature is Charmed by the spell; restore it by hand if none was"),
      },
    });
    const call = Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})
      .find((activity) => activity.name === CaneOfPhillipDruskenvald.CALL);
    if (!call) return;
    call.uses = { spent: 0, max: "1", recovery: [{ period: "dusk", type: "recoverAll", formula: "" }] };
    foundry.utils.setProperty(call, "consumption.targets", [
      { type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
    ]);
    foundry.utils.setProperty(call, "activation.condition", "Three Hell Hounds, one Incubus or one Succubus appear within 30 feet and obey you for 10 minutes; afterwards they are Indifferent or Friendly if you treated them well");
  }

}
