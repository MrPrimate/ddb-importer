import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";

/**
 * The Whispering Reeds (Abomination Vaults): 7 charges, all at dusk, and Confusion, Fear, Phantasmal
 * Killer and Sleep (DDB's casts and charge costs, DC 15). DDB's three saves are fixed up: Hand of the
 * Empty Death (a Magic action, 2 charges, 7d4 force, half on a success, against an incorporeal Undead
 * within 60 feet), Mists of Despair (a Magic action once per dusk, a 20-foot Emanation of creatures
 * you choose, 4d6 psychic, half on a success, and on a failure Disadvantage on saves against Frightened
 * for 1 minute) and the Curse of Empty Death, your own DC 15 Wisdom save on exposure, whose failure
 * makes your Intelligence, Wisdom and Charisma 1 until a Long Rest. Research (Advantage on recalling
 * lore about Nhimbaloth) is described; when each use exposes you to the curse is by hand.
 */
export default class TheWhisperingReeds extends DDBEnricherData {

  static MISTS = "Mists of Despair";
  static CURSE = "Curse of Empty Death";

  // the parsed saves stay beside the added activities
  override get keepParsedActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Research", {
        condition: "While holding the book, an Intelligence (Arcana or Religion) check to recall knowledge of Nhimbaloth, will-o'-wisps, or her other servitors or items: roll with Advantage. Each use after the first before the next dusk exposes you to the curse",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "The Whispering Reeds: Despair",
        activityMatch: TheWhisperingReeds.MISTS,
        ac5eChanges: [helper.ac5eChange("riderStatuses.frightened", 20, "flags.automated-conditions-5e.save.disadvantage")],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Disadvantage on saving throws to avoid or end the Frightened condition.",
        },
      },
      {
        name: "The Whispering Reeds: Curse of Empty Death",
        activityMatch: TheWhisperingReeds.CURSE,
        changes: ["int", "wis", "cha"].map((ability) => helper.overrideChange("1", 30, `system.abilities.${ability}.value`)),
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: "longRest",
          description: "Paranoid that something watches from the other side of death: you can't cast spells, use the Magic action, understand language, or communicate intelligibly. Ends when you finish a Long Rest or with Greater Restoration, Heal, or Wish. If you die before it ends, you rise as a Ghost.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        const inst = { value: "", units: "inst", special: "", override: true } as I5eActivity["duration"];
        for (const activity of Object.values(activities)) {
          if (activity.type !== "save") continue;
          if ((/Hand of the Empty Death/).test(activity.name ?? "")) {
            activity.activation = {
              type: "action",
              value: 1,
              condition: "While holding the book: an Undead you can see with the Incorporeal Movement trait. Each use after the first before the next dusk exposes you to the curse",
              override: true,
            } as I5eActivity["activation"];
            foundry.utils.setProperty(activity, "consumption.targets", [
              { type: "itemUses", target: "", value: "2", scaling: { mode: "", formula: "" } },
            ]);
            foundry.utils.setProperty(activity, "damage.onSave", "half");
            activity.duration = inst;
          } else if ((/Mists of Despair/).test(activity.name ?? "")) {
            activity.name = TheWhisperingReeds.MISTS;
            activity.activation = {
              type: "action",
              value: 1,
              condition: "While holding the book: each creature you choose in the area (creatures immune to Frightened are immune). Using it exposes you to the curse",
              override: true,
            } as I5eActivity["activation"];
            activity.range = { value: null, units: "self", special: "", override: true } as I5eActivity["range"];
            foundry.utils.setProperty(activity, "target", {
              override: true,
              prompt: true,
              affects: { count: "", type: "creature", choice: true, special: "" },
              template: { count: "", contiguous: false, type: "radius", size: "20", width: "", height: "", units: "ft" },
            });
            foundry.utils.setProperty(activity, "damage.onSave", "half");
            activity.uses = { spent: 0, max: "1", recovery: [{ period: "dusk", type: "recoverAll" }] } as I5eActivity["uses"];
            foundry.utils.setProperty(activity, "consumption.targets", [
              { type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
            ]);
            activity.duration = { value: "1", units: "minute", special: "", override: true } as I5eActivity["duration"];
          } else if ((/Curse/).test(activity.name ?? "")) {
            activity.name = TheWhisperingReeds.CURSE;
            activity.activation = {
              type: "special",
              value: null,
              condition: "Each time you are exposed to the book's curse (a spell cast from it, Mists of Despair, a repeated use before dusk, copying or destroying it)",
              override: true,
            } as I5eActivity["activation"];
            activity.range = { value: null, units: "self", special: "", override: true } as I5eActivity["range"];
            foundry.utils.setProperty(activity, "target", {
              override: true,
              prompt: false,
              affects: { count: "", type: "self", choice: false, special: "" },
              template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
            });
            activity.duration = { value: "", units: "spec", special: "Until you finish a Long Rest", override: true } as I5eActivity["duration"];
          }
        }
      },
    };
  }

}
