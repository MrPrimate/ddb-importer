import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemCast, itemUses, setItemCastCharges, shippedItemSpellNames } from "./_ItemActivities";
import { actionActivation, activityDuration, feetRange, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * The Ring of Winter (Tomb of Annihilation), a sentient artifact: 12 charges, all back at dawn.
 * 1 charge lowers the temperature in a 120-foot-radius sphere within 300 feet (permanent until an
 * action ends it); the spells (DC 17) cost 1 to 3 charges each; an ice object costs 2 and an ice
 * creature (a beast of challenge 2 or less, as a construct) 4, both melting after 24 hours. DDB's
 * modifier's cold immunity is an effect here. Flesh to stone is built when DDB ships no item spell;
 * the other casts are DDB's item spells or those read from the description, and in cleanup every
 * cast spends its charges at DC 17. The ring's changes to Bigby's hand (ice, bludgeoning) and flesh
 * to stone (ice) are the spells' own text.
 */
export default class RingOfWinter extends DDBEnricherData {

  static FLESH_TO_STONE = "Flesh to Stone";

  static CASTS = [
    { spell: "Bigby's Hand", charges: 2, dc: 17 },
    { spell: "Cone of Cold", charges: 2, dc: 17 },
    { spell: "Flesh to Stone", charges: 3, dc: 17 },
    { spell: "Ice Storm", charges: 2, dc: 17 },
    { spell: "Otiluke's Freezing Sphere", charges: 3, dc: 17 },
    { spell: "Sleet Storm", charges: 1, dc: 17 },
    { spell: "Spike Growth", charges: 1, dc: 17 },
    { spell: "Wall of Ice", charges: 2, dc: 17 },
  ];

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Lower the Temperature",
      activationType: "action",
      activationCondition: "Centered on a point you can see: 20 degrees colder per minute, to a minimum of -30 degrees Fahrenheit",
      overrideActivation: true,
      addItemConsume: true,
      data: {
        duration: activityDuration({ units: "perm", special: "Until you use the ring to end it" }),
        range: feetRange("300"),
        target: targetPatch({
          type: "",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "1", contiguous: false, type: "sphere", size: "120", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  #create(name: string, charges: number, condition: string): IDDBAdditionalActivity {
    return itemActivity(name, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
      activationCondition: condition,
      noConsumeTargets: false,
      addItemConsume: true,
      itemConsumeValue: `${charges}`,
      data: {
        duration: activityDuration({ units: "hour", value: "24", special: "Or until it drops to 0 hit points" }),
        range: feetRange("60"),
        target: targetPatch({
          type: "space",
          count: "1",
          choice: false,
          special: "An unoccupied space",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    }, {
      activationOverride: actionActivation(),
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    const casts = RingOfWinter.CASTS
      .filter((cast) => cast.spell === RingOfWinter.FLESH_TO_STONE && !shipped.includes(cast.spell))
      .map(({ spell, ...options }) => itemCast(spell, options));
    return [
      itemActivity("End the Cold", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "The temperature in the area returns to normal at 10 degrees per minute",
        data: { duration: instantDuration() },
      }, {
        activationOverride: actionActivation(),
      }),
      ...casts,
      this.#create("Create Ice Object", 2, "An inanimate object with no moving parts that fits in a 10-foot cube, as dense and durable as metal or stone, in an unoccupied space"),
      this.#create("Create Ice Creature", 4, "A beast of challenge 2 or less as a construct (vulnerable to fire, immune to cold and poison, and to charmed, exhaustion, frightened, paralyzed, petrified and poisoned) that obeys only you"),
    ];
  }

  // DDB's cold immunity modifier carries the extreme cold sentence as its restriction, which the
  // generic immunity parse rejects; dnd5e suppresses the effect while the ring is unattuned
  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Ring of Winter: Cold Immunity",
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: "While attuned to and wearing the ring, you have immunity to cold damage and don't suffer any ill effects from extreme cold.",
      },
      changes: [DDBEnricherData.ChangeHelper.damageImmunityChange("cold")],
    }];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "12", [{ period: "dawn", type: "recoverAll" }]);
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data as { system?: { activities?: Record<string, I5eActivity> } }, RingOfWinter.CASTS);
  }

}
