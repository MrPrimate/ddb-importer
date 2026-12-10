import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Ogramau's Graveyard (The Griffon's Saddlebag: Book Two, attunement by a cleric or wizard): while it
 * is on your person, undead have Disadvantage on attack rolls against you (an AC5e effect). Holding
 * it, an action shunts a Medium or Small humanoid corpse within 5 feet into its demiplane, where it
 * doesn't age; a second corpse swaps the first out (Shunt Corpse). Another command word casts animate
 * dead on a stored corpse, at will (DDB's cast): the skeleton or zombie appears within 15 feet and
 * turns to dust after 24 hours, at 0 hit points, or when the next one is made. DDB's utility, an
 * action with a 5-foot area, is replaced.
 */
export default class OgramausGraveyard extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shunt = itemFeature("Shunt Corpse", {
      activationType: "action",
      condition: "Holding the orb, speak its first command word: a Medium or Small humanoid corpse you can see moves into the orb's demiplane, where it doesn't age. A corpse already there reappears in the space the new one left",
      range: { value: "5", units: "ft" },
    });
    foundry.utils.setProperty(shunt, "build.targetOverride", {
      override: true,
      affects: { count: "1", type: "object", choice: false, special: "A Medium or Small humanoid corpse" },
      template: {},
    });
    return [shunt];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Ogramau's Graveyard: Ward Against Undead",
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("rollingActor.creatureType.includes('undead')", 20, "flags.automated-conditions-5e.grants.attack.disadvantage"),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "While the orb is on your person, undead have Disadvantage on attack rolls against you.",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { unlimited: ["Animate Dead"] });
    setItemCastDetails(this.data, {
      "Animate Dead": {
        activation: { type: "action", value: 1, condition: "Holding the orb, speak its second command word: targeting a corpse stored in the orb, which appears in an unoccupied space within 15 feet. The undead turns to dust after 24 hours, at 0 hit points, or when you make another" },
        duration: durationPatch({ units: "hour", value: "24", special: "", concentration: false }),
      },
    });
  }

}
