import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemFeature, itemProperty, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";
import { activityDuration, activityRange, activityRoll, activityTemplate, selfRange, specialActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Pyxis of Pandemonium (Mythic Odysseys of Theros). Touching it for a minute grants a short rest's
 * benefits and Bless until the creature's next rest, once per long rest (Rest with the Vessel). The
 * curse: that creature makes a DC 17 Wisdom save or is charmed by the vessel for an hour (Cloying
 * Whispers). Opening it rolls a d8 calamity (Open the Vessel): Androphagia is a DC 17 Wisdom save
 * within 60 feet against going berserk for a minute (repeated at the end of each turn), and the
 * spell calamities are casts at save DC 17. The shadow demons (6) are placed by hand. The parser
 * built one charming save over a 60-foot radius from the curse and the first calamity.
 */
export default class PyxisOfPandemonium extends DDBEnricherData {

  static REST = "Rest with the Vessel";

  static WHISPERS = "Cloying Whispers";

  static BERSERK = "Androphagia";

  static CALAMITIES: Record<string, string> = {
    "Harm": "2 Bile Blight: on each creature within 30 feet of the vessel",
    "Tsunami": "3 Flood: at a point of the DM's choice within 120 feet of the vessel",
    "Flesh to Stone": "4 Medusa's Gaze: on each creature within 30 feet of the vessel",
    "Maze": "5 Labyrinth: on each creature within 30 feet of the vessel",
    "Insect Plague": "7 Swarming Insects: centered on the vessel, with a radius of 30 feet",
    "Otto's Irresistible Dance": "8 Unbridled Revel: on each creature within 30 feet of the vessel",
  };

  /** The instantaneous calamities on every creature within 30 feet of the vessel. */
  static AROUND_VESSEL = ["Harm", "Flesh to Stone", "Maze", "Otto's Irresistible Dance"];

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      itemFeature(PyxisOfPandemonium.REST, {
        activationType: "minute",
        condition: "A creature touching the vessel for 1 minute gains the benefits of a short rest; not again until it finishes a long rest. Take the short rest's benefits before applying Bless, which ends at a rest",
        range: activityRange({ units: "touch", value: "" }),
        targetCreature: true,
        effects: true,
      }),
      itemProperty(PyxisOfPandemonium.WHISPERS, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["wis"], dc: "17" },
        condition: "A creature that gained a short rest from the vessel; on a success it is immune to the whispers for 24 hours",
        range: activityRange({ units: "touch", value: "" }),
        data: { duration: activityDuration({ units: "hour", value: "1" }) },
      }),
      itemFeature("Open the Vessel", {
        condition: "Roll on the Pyxis of Pandemonium table; the vessel disappears 1 minute later and reappears sealed 24 hours after that",
        roll: activityRoll({ formula: "1d8", name: "Calamity" }),
      }),
      itemProperty(PyxisOfPandemonium.BERSERK, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["wis"], dc: "17" },
        condition: "1 Androphagia: each creature within 60 feet of the vessel; a berserk creature repeats the save at the end of each of its turns",
        template: activityTemplate({ type: "radius", size: "60" }),
        range: selfRange(),
        data: { duration: activityDuration({ units: "minute", value: "1" }) },
      }),
      ...Object.keys(PyxisOfPandemonium.CALAMITIES)
        .filter((spell) => !shipped.includes(spell))
        .map((spell) => itemCast(spell, { dc: 17 })),
    ];
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    const around = {
      template: { count: "", contiguous: false, type: "radius", size: "30", width: "", height: "", units: "ft" },
      affects: { count: "", type: "creature", choice: false, special: "Each creature within 30 feet of the vessel" },
      prompt: false,
    } as Omit<I5eActivityTarget, "override">;
    // the swarm is a sphere placed on the vessel, which does not follow the user's token, and the
    // vessel rather than the user holds it
    const swarm = {
      range: { value: "", units: "spec" as TDistanceUnit },
      target: targetPatch({
        type: "creature",
        count: "",
        choice: false,
        special: "",
        template: templatePatch({ count: "", contiguous: false, type: "sphere", size: "30", width: "", height: "", units: "ft" }),
        prompt: true,
      }) as Omit<I5eActivityTarget, "override">,
      ignoreProperties: ["concentration"],
    };
    setItemCastDetails(data, Object.fromEntries(Object.entries(PyxisOfPandemonium.CALAMITIES).map(([spell, condition]) => [
      spell,
      {
        dc: 17,
        activation: specialActivation(`The vessel casts it, calamity ${condition}`),
        ...(PyxisOfPandemonium.AROUND_VESSEL.includes(spell)
          ? { range: { value: "", units: "self" as TDistanceUnit }, target: around }
          : spell === "Insect Plague" ? swarm : { range: { value: "120", units: "ft" as TDistanceUnit } }),
      },
    ])));
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Pyxis of Pandemonium: Blessed",
        activityMatch: PyxisOfPandemonium.REST,
        changes: [
          helper.unsignedAddChange("1d4", 20, "system.rolls.ability.save.bonus"),
          helper.unsignedAddChange("1d4", 20, "system.rolls.attack.mwak.bonus"),
          helper.unsignedAddChange("1d4", 20, "system.rolls.attack.msak.bonus"),
          helper.unsignedAddChange("1d4", 20, "system.rolls.attack.rwak.bonus"),
          helper.unsignedAddChange("1d4", 20, "system.rolls.attack.rsak.bonus"),
        ],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: "shortRest",
          description: "The effects of the bless spell until you finish a short or long rest.",
        },
      },
      {
        name: "Pyxis of Pandemonium: Charmed",
        activityMatch: PyxisOfPandemonium.WHISPERS,
        statuses: ["Charmed"],
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "Charmed by the vessel: you do everything you can to open it as soon as possible.",
        },
      },
      {
        name: "Pyxis of Pandemonium: Berserk",
        activityMatch: PyxisOfPandemonium.BERSERK,
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Berserk: you must begin your turn using the Attack action to make one melee or ranged attack against the creature nearest to you. Repeat the save at the end of your turn, ending the effect on a success.",
        },
      },
    ];
  }

}
