import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemProperty, itemUses } from "./_ItemActivities";

/**
 * Dwarven Boozehound's Backpack (The Griffon's Saddlebag: Book Two): an 8-gallon tank of magical ale
 * (the item's uses, refilled at dawn). An action blasts 1 gallon at a target within 30 feet: an
 * object of 300 pounds or less is knocked over or pushed 15 feet, and a creature takes a ranged spell
 * attack at +7, 1d8 bludgeoning and a 5-foot push on a hit, and a DC 15 Constitution save against
 * being Poisoned until the start of your next turn. Over 10 minutes (1 minute for a dwarf or a
 * creature proficient with brewer's supplies) you can make up to four elixirs, 1 gallon each; drunk
 * with an action, one grants Advantage on saves against poison and poison resistance for 8 hours,
 * or 10 temporary hit points to a dwarf. Elixirs spoil at dawn. DDB's +7 to every ranged spell
 * attack is only the blast's bonus, so it is dropped.
 */
export default class DwarvenBoozehoundsBackpack extends DDBEnricherData {

  static BLAST = "Ale Blast";
  static DOUSE = "Ale Blast: Poisoned";
  static DRINK = "Drink an Elixir";
  static DWARF = "Drink an Elixir (Dwarf)";

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: DwarvenBoozehoundsBackpack.BLAST,
      activationType: "action",
      activationCondition: "With a free hand, point the hose at a creature you can see: it expels 1 gallon of ale. A creature hit is pushed 5 feet and makes the Constitution save",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      noeffect: true,
      allowCritical: true,
      data: {
        attack: { ability: "", bonus: "7", flat: true, type: { value: "ranged", classification: "spell" } },
        damage: {
          includeBase: false,
          parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["bludgeoning"] })],
        },
        range: { value: "30", units: "ft", special: "", override: true },
        target: { override: true, affects: { type: "creature", count: "1", choice: false, special: "" }, template: { type: "", size: "", units: "ft", count: "", contiguous: false } },
        duration: { value: "", units: "inst", special: "", override: true },
        // the factory leaves attacks visible unattuned, as weapon swings; this is the tank's magic
        visibility: { requireMagic: true },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(DwarvenBoozehoundsBackpack.DOUSE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], formula: "15" },
        condition: "A creature hit by the ale blast",
        range: { value: "30", units: "ft" },
        data: { duration: { value: "", units: "spec", special: "Until the start of your next turn", override: true } },
      }),
      itemActivity("Ale Blast: Object", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "1",
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }, {
        activationOverride: {
          type: "action",
          value: 1,
          condition: "With a free hand, point the hose at an object you can see that isn't worn or carried and weighs no more than 300 pounds: 1 gallon of ale knocks it over or pushes it up to 15 feet away from you",
        },
        rangeOverride: { override: true, value: "30", units: "ft", special: "" },
        targetOverride: { override: true, affects: { type: "object", count: "1", choice: false }, template: {} } as IDDBActivityBuild["targetOverride"],
      }),
      itemActivity("Brew Elixirs", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "1",
        // one gallon per elixir, up to four
        addScalingMode: "amount",
        addScalingFormula: "1",
        addConsumptionScalingMax: "4",
        data: { duration: { value: "", units: "spec", special: "Until the next dawn", override: true } },
      }, {
        activationOverride: {
          type: "minute",
          value: 10,
          condition: "Adjust the tank's knobs to make up to four elixirs, 1 gallon of ale each; 1 minute if you are a dwarf or proficient with brewer's supplies. An elixir not drunk by the next dawn becomes a nonmagical, strongly alcoholic drink",
        },
      }),
      itemActivity(DwarvenBoozehoundsBackpack.DRINK, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        noeffect: false,
        data: { duration: { value: "8", units: "hour", special: "", override: true } },
      }, {
        activationOverride: { type: "action", value: 1, condition: "A creature that isn't a dwarf drinks one of the elixirs" },
        rangeOverride: { override: true, value: null, units: "touch", special: "" },
        targetOverride: { override: true, affects: { type: "creature", count: "1", choice: false }, template: {} } as IDDBActivityBuild["targetOverride"],
      }),
      itemActivity(DwarvenBoozehoundsBackpack.DWARF, DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        data: {
          healing: DDBEnricherData.basicDamagePart({ customFormula: "10", types: ["temphp"] }),
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }, {
        activationOverride: { type: "action", value: 1, condition: "A dwarf drinks one of the elixirs: 10 temporary hit points instead" },
        rangeOverride: { override: true, value: null, units: "touch", special: "" },
        targetOverride: { override: true, affects: { type: "creature", count: "1", choice: false }, template: {} } as IDDBActivityBuild["targetOverride"],
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Dwarven Boozehound's Backpack: Poisoned",
        activityMatch: DwarvenBoozehoundsBackpack.DOUSE,
        statuses: ["Poisoned"],
        options: { transfer: false, durationSeconds: 6, expiry: "sourceStart", description: "Poisoned until the start of the ale blaster's next turn." },
      },
      {
        name: "Dwarven Boozehound's Backpack: Elixir",
        activityMatch: DwarvenBoozehoundsBackpack.DRINK,
        changes: [helper.damageResistanceChange("poison")],
        options: { transfer: false, durationSeconds: 28800, description: "Resistance to poison damage and Advantage on saving throws against poison." },
      },
      {
        name: "Dwarven Boozehound's Backpack: Elixir (Poison Saves)",
        activityMatch: DwarvenBoozehoundsBackpack.DRINK,
        ac5eOnly: true,
        ac5eChanges: [helper.ac5eChange("optin; name=Boozehound Elixir; description=Saving throw against poison", 20, "flags.automated-conditions-5e.save.advantage")],
        options: { transfer: false, durationSeconds: 28800, description: "Advantage on saving throws against poison." },
      },
      {
        name: "Dwarven Boozehound's Backpack: Elixir (Poison Saves)",
        activityMatch: DwarvenBoozehoundsBackpack.DRINK,
        ac5eNever: true,
        changes: DICTIONARY.actor.abilities.map((ability) => helper.abilitySaveRollModeChange(ability.value, helper.ADVANTAGE)),
        options: {
          transfer: false,
          durationSeconds: 28800,
          // dnd5e enables every effect it applies, so this is applied for the save rather than toggled
          description: "Advantage on saving throws against poison: apply it from the Drink an Elixir card before a save against poison, and delete it after that save.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "8", [{ period: "dawn", type: "recoverAll" }]);
  }

}
