import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { activityDuration, instantDuration } from "../data/ActivityShapes";

type TMaskProperty = "lingeringShock" | "dragonFire" | "wintersFury";

// properties that are activities; Winter's Fury is a worn damage rule instead
type TMaskActivity = Exclude<TMaskProperty, "wintersFury">;

// the description's first duration is Dragon Sight's 5 minutes, which the other uses must not take
const INSTANT = { duration: instantDuration() } as Partial<I5eActivity>;

/**
 * The Tyranny of Dragons dragon masks (Black, Blue, Green, Red, White) and the Mask of the Dragon
 * Queen they combine into. DDB's modifiers give the worn effect (the color's resistance, darkvision,
 * Draconic, and the Charisma AC bonus, which the effect generator gates on wearing no armor); the
 * activities are the uses the text gives: Legendary Resistance (once per day, five times for the
 * Queen), Dragon Sight's blindsight (once per day for 5 minutes), and the color's own property
 * (Winter's Fury as a worn damage rule at half Hit Points or fewer). The Queen can use any one mask's
 * properties, so she has all of them. Damage Absorption's immunity
 * and healing tiers, Dragon Breath's recharge, the Charisma check Advantage and Water Breathing
 * stay text.
 */
export default abstract class _DragonMask extends DDBEnricherData {

  abstract legendaryResistances: number;

  abstract properties: TMaskProperty[];

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  // the daily uses survive a re-import, as DDB tracks none of them
  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  // dnd5e gates activities on attunement only, so every condition says the mask must be worn
  #property(property: TMaskActivity): IDDBAdditionalActivity {
    switch (property) {
      case "lingeringShock":
        return itemProperty("Lingering Shock", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
          condition: "While you wear the mask: when you deal lightning damage to a creature",
          noeffect: false,
          range: { value: null, units: "spec" },
          data: { ...INSTANT, range: { override: true, value: null, units: "spec", special: "The creature you damaged" } },
        });
      case "dragonFire":
        // applying Burning deals nothing yet: the 1d6 is the effect's own roll at the start of each
        // of the creature's turns
        return itemProperty("Dragon Fire", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
          noeffect: false,
          condition: "While you wear the mask: when you deal fire damage to a creature or flammable object, it starts burning until a creature that can reach it uses an action to put it out",
          range: { value: null, units: "spec" },
          data: { ...INSTANT, range: { override: true, value: null, units: "spec", special: "The creature you damaged" } },
        });
    }
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Legendary Resistance", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        condition: "While you wear the mask: when you fail a saving throw, you can choose to succeed instead",
        selfTarget: true,
        uses: { max: `${this.legendaryResistances}`, period: "day" },
        data: INSTANT,
      }),
      itemProperty("Dragon Sight", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        condition: "While you wear the mask: gain Blindsight out to 30 feet for 5 minutes",
        selfTarget: true,
        uses: { max: "1", period: "day" },
        noeffect: false,
        data: { duration: activityDuration({ units: "minute", value: "5" }) },
      }),
      ...this.properties
        .filter((property): property is TMaskActivity => property !== "wintersFury")
        .map((property) => this.#property(property)),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const effects: IDDBEffectHint[] = [
      {
        name: "Dragon Sight",
        activityMatch: "Dragon Sight",
        options: { transfer: false, durationSeconds: 300, description: "Blindsight out to 30 feet." },
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("30", 20, "system.attributes.senses.ranges.blindsight"),
        ],
      },
    ];
    if (this.properties.includes("wintersFury")) {
      // on the Queen it is one choice among the masks' properties, so it starts off there
      const oneOfMany = this.properties.length > 1;
      effects.push({
        name: "Winter's Fury",
        options: {
          transfer: true,
          disabled: oneOfMany,
          durationSeconds: null,
          expiry: null,
          description: `While you have half your Hit Points or fewer, your melee attacks deal an extra 1d8 Cold damage.${oneOfMany ? " Enable this while you use the White Dragon Mask's properties." : ""}`,
        },
        changes: [
          DDBEnricherData.ChangeHelper.ruleBonusChange("damage", "1d8[cold]", {
            conditions: [
              // "equal to or less than half your hit point maximum": the percentage, not the Bloodied
              // status, whose threshold is a world setting
              { k: "attributes.hp.pct", o: "lte", v: 50 },
              DDBEnricherData.ChangeHelper.MELEE_ATTACK_FILTER,
            ],
          }),
        ],
      });
    }
    if (this.properties.includes("dragonFire")) {
      effects.push({
        name: "Dragon Fire: Burning",
        activityMatch: "Dragon Fire",
        // no generic Burning status: AC5e's hazard rule would roll its own 1d4 fire as well
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Burning: takes [[/damage 1d6 fire]] at the start of each of its turns until a creature that can reach it uses an action to put the fire out.",
        },
        // no save: the fire burns until someone puts it out
        midiChanges: [
          DDBEnricherData.ChangeHelper.overrideChange(
            "turn=start,label=Dragon Fire (Start of Turn),damageRoll=1d6,damageType=fire,killAnim=true",
            20,
            "flags.midi-qol.OverTime",
          ),
        ],
      });
    }
    if (this.properties.includes("lingeringShock")) {
      effects.push({
        name: "Lingering Shock",
        activityMatch: "Lingering Shock",
        options: {
          transfer: false,
          expiry: "targetStart",
          description: "Can't take reactions until the start of its next turn.",
        },
        midiChanges: [DDBEnricherData.ChangeHelper.midiNoReactionsChange()],
        ac5eChanges: [DDBEnricherData.ChangeHelper.ac5eNoReactionsChange()],
      });
    }
    return effects;
  }

}
