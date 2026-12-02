import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemCast, itemProperty, itemUses, setItemCastCharges, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Heretic (Quests from the Infinite Staircase): a +3 longsword (DDB's) with 6 charges, 1d4 + 1 at dawn
 * (DDB's, kept spent across a re-import). Destroy Devotion: once per turn on a hit, 1 charge forces a
 * DC 17 Constitution save or Paralyzed until the start of your next turn; Celestials save with
 * Disadvantage (AC5e; rebuilt: additional activities replace a weapon's parsed save). Faith Hunter:
 * detect evil and good (1 charge), fly (2) or true seeing (3) as an action, each with a Cast utility
 * on the same charges when the spell is not in the compendium.
 */
export default class Heretic extends DDBEnricherData {

  static DEVOTION = "Destroy Devotion";

  static CASTS = [
    { spell: "Detect Evil and Good", charges: 1 },
    { spell: "Fly", charges: 2 },
    { spell: "True Seeing", charges: 3 },
  ];

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      itemProperty(Heretic.DEVOTION, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], formula: "17" },
        condition: "Once per turn, you hit a creature with the sword; Celestials have Disadvantage on the save",
        range: { value: "5", units: "ft" },
        charges: "1",
        data: { duration: { value: "", units: "spec", special: "Until the start of your next turn", override: true } as I5eActivity["duration"] },
      }),
      ...castFallbacks(Heretic.CASTS.map((cast) => ({ ...cast, condition: "While holding the sword" }))),
      ...Heretic.CASTS.filter((cast) => !shipped.includes(cast.spell)).map((cast) => itemCast(cast.spell, { charges: cast.charges })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        // with AC5e, a Celestial saves against Destroy Devotion with Disadvantage
        name: "Heretic: Celestials",
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange(
            `${helper.ac5eSelfItemCondition()} && activity.name === '${Heretic.DEVOTION}' && rollingActor.creatureType.includes('celestial')`,
            20,
            "flags.automated-conditions-5e.grants.save.disadvantage",
          ),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description: "Celestials have Disadvantage on the saving throw against Destroy Devotion." },
      },
      {
        name: "Heretic: Paralyzed",
        activityMatch: Heretic.DEVOTION,
        statuses: ["Paralyzed"],
        options: { transfer: false, expiry: "sourceStart" },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, Heretic.CASTS);
    dropCastFallbacks(this, Heretic.CASTS.map((cast) => cast.spell));
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "6", [{ period: "dawn", type: "formula", formula: "1d4 + 1" }]),
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        // the attack's parsed duration is the paralysis's turn
        for (const activity of Object.values(activities)) {
          if (activity.type === "attack") foundry.utils.setProperty(activity, "duration", { value: "", units: "inst", special: "", override: true });
        }
      },
    };
  }

}
